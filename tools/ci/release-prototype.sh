#!/usr/bin/env bash
# Skúška prototypu vydaní, iba na jednorazovom stroji GitHub Actions. Kľúče vznikajú za behu.
#   images — skutočné obrazy ako OCI archívy so SBOM, brána, načítanie do Dockera podľa digestu
#   access — skutočné ssh: čo dokáže nasadzovací kľúč s jediným povoleným príkazom
set -euo pipefail
[ "${GITHUB_ACTIONS:-}" = true ] || { echo 'Iba pre CI.' >&2; exit 1; }
cd "$(dirname "$0")/../.."
TOOL="$PWD/deploy/release/vorkei_release.py"
W="$RUNNER_TEMP/release"; mkdir -p "$W"
report() { echo "$*" | tee -a "$W/report.txt"; }
fail() { report "ZLYHANIE: $*"; exit 1; }

setup_gate() { # vymyslený vlastník s testovacím kľúčom a brána, ktorá patrí rootovi
  sudo mkdir -p /etc/vorkei-test && sudo install -m 755 "$TOOL" /usr/local/sbin/vorkei-release
  cat > "$W/sign.mjs" <<JS
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';
import { SkKey } from '$PWD/deploy/release/test/sk-signer.mjs';
const dir = process.argv[2], key = new SkKey(), release = readFileSync(dir + '/release.json');
const iso = (s) => new Date(Date.now() + s * 1000).toISOString().replace(/\.\d+Z/, 'Z');
const text = JSON.stringify({ schema: 1, purpose: 'vorkei-release', action: 'deploy', environment: 'staging', server_id: 'ci-runner',
  commit: JSON.parse(release).commit, release_sha256: createHash('sha256').update(release).digest('hex'), previous_release_sha256: null,
  issued_at: iso(-60), expires_at: iso(1800), nonce: randomBytes(32).toString('hex') });
writeFileSync(dir + '/approval.json', text);
writeFileSync(dir + '/approval.json.sig', key.sign(text, 'vorkei-release-v1'));
writeFileSync(dir + '/../allowed', 'owner namespaces="vorkei-release-v1" ' + key.publicKey + '\n');
JS
  node "$W/sign.mjs" "$1"
  sudo install -m 644 "$W/allowed" /etc/vorkei-test/allowed_signers
  sudo install -m 644 /dev/null /etc/vorkei-test/revoked_keys
  echo '{"environment":"staging","server_id":"ci-runner","principal":"owner","allowed_signers":"/etc/vorkei-test/allowed_signers","revoked_keys":"/etc/vorkei-test/revoked_keys","state_dir":"/var/lib/vorkei-release","max_ttl_seconds":86400,"required_checks":["prototype"],"ssh_keygen":"/usr/bin/ssh-keygen"}' | sudo tee /etc/vorkei-test/policy.json >/dev/null
  sudo python3 -I /usr/local/sbin/vorkei-release init --policy /etc/vorkei-test/policy.json
}
gate() { sudo python3 -I /usr/local/sbin/vorkei-release "$@" --policy /etc/vorkei-test/policy.json; }

images() {
  local commit role file dir="$W/r" pids=()
  commit=$(git rev-parse HEAD); mkdir -p "$dir"
  docker buildx create --name proto --driver docker-container --use >/dev/null
  docker buildx inspect --bootstrap >/dev/null
  for role in api runner worker; do
    case $role in api) file=deploy/Dockerfile ;; runner) file=deploy/Dockerfile.sandbox-runner ;; worker) file=deploy/Dockerfile.sandbox ;; esac
    docker buildx build --progress plain --platform linux/amd64 --label "org.opencontainers.image.revision=$commit" --sbom=true --provenance=mode=max \
      --output "type=oci,dest=$dir/$role.tar" -f "$file" . > "$W/build-$role.log" 2>&1 & pids+=($!)
  done
  for pid in "${pids[@]}"; do wait "$pid" || { tail -30 "$W"/build-*.log; fail 'build obrazu'; }; done
  # Kontroly sú tu iba ukážka; skutočný manifest má čítať výsledky jobov.
  echo '{"prototype":"success"}' > "$W/checks.json"
  python3 -I "$TOOL" manifest --dir "$dir" --commit "$commit" --run-id "$GITHUB_RUN_ID" --run-attempt "$GITHUB_RUN_ATTEMPT" --checks "$W/checks.json" --required prototype
  report "manifest z troch skutočných obrazov: PASS"; ls -l "$dir"/*.tar | awk '{print $5, $9}' | sed "s|$dir/||" | tee -a "$W/report.txt"
  setup_gate "$dir"
  gate begin --dir "$dir" > "$W/plan.json" || fail 'brána odmietla platné vydanie'
  report "brána so skutočným ssh-keygen ($(ssh -V 2>&1 | cut -d, -f1)): PASS"
  report "Docker $(docker version -f '{{.Server.Version}}')"
  store 'pôvodné nastavenie'
  local other=true; docker info -f '{{.DriverStatus}}' | grep -q containerd && other=false
  sudo python3 - "$other" <<'PY'
import json, os, sys
path = '/etc/docker/daemon.json'
data = json.load(open(path)) if os.path.exists(path) else {}
data.setdefault('features', {})['containerd-snapshotter'] = sys.argv[1] == 'true'
json.dump(data, open(path, 'w'))
PY
  sudo systemctl restart docker
  store 'opačné nastavenie'
  gate finish --result ok; gate audit | tee -a "$W/report.txt"
}

# Načíta overené archívy a zistí, ktorým digestom sa dajú spustiť. Bez sťahovania a bez značky.
store() {
  local role kind digest works archive kindname
  kindname=$(docker info -f '{{.DriverStatus}}' | grep -q containerd && echo containerd || echo klasické)
  report "== úložisko: $kindname ($1)"
  for role in api runner worker; do
    archive=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["images"][sys.argv[2]]["archive"])' "$W/plan.json" $role)
    sudo docker load -i "$archive" > "$W/load.log" 2>&1 || { cat "$W/load.log"; fail "$role: docker load v úložisku $kindname"; }
    works=''
    for kind in config manifest index; do
      digest=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["images"][sys.argv[2]][sys.argv[3]+"_digest"])' "$W/plan.json" $role $kind)
      [ "$(docker run --rm --pull never --network none --entrypoint node "$digest" -p 1+1 2>/dev/null)" = 2 ] && works="$works $kind"
    done
    report "$role: spustiteľné podľa:${works:- NIČOHO}"
    # Každé úložisko pozná obraz pod iným z podpísaných digestov.
    [ "$works" = "$([ "$kindname" = containerd ] && echo ' index' || echo ' config')" ] || fail "$role: nečakaný digest v úložisku $kindname"
  done
}

access() {
  local spool=/var/spool/vorkei-release key="$W/deploy" n=0
  sudo install -m 755 deploy/release/vorkei-intake.sh /usr/local/sbin/vorkei-intake
  sudo useradd -m -s /bin/sh -p '*' vorkei-deploy # bez hesla, ale nie uzamknutý; uzamknutý účet sshd odmietne
  sudo install -d -o root -g vorkei-deploy -m 770 "$spool"
  ssh-keygen -q -t ed25519 -N '' -f "$key"; ssh-keygen -q -t ed25519 -N '' -f "$W/host"
  sudo install -d -o root -m 755 /etc/vorkei-test
  # Kľúče používateľa patria rootovi mimo jeho domova, sám si ich nezmení.
  echo "restrict,command=\"/usr/local/sbin/vorkei-intake\" $(cat "$key.pub")" | sudo tee /etc/vorkei-test/deploy_keys >/dev/null
  sudo install -d -m 755 /run/sshd
  sudo install -m 600 "$W/host" /etc/vorkei-test/host_key
  printf '%s\n' 'Port 2222' 'ListenAddress 127.0.0.1' 'HostKey /etc/vorkei-test/host_key' 'AuthorizedKeysFile /etc/vorkei-test/deploy_keys' \
    'AllowUsers vorkei-deploy' 'PasswordAuthentication no' 'KbdInteractiveAuthentication no' 'PidFile /run/vorkei-sshd.pid' 'Subsystem sftp internal-sftp' | sudo tee /etc/vorkei-test/sshd_config >/dev/null
  sudo /usr/sbin/sshd -f /etc/vorkei-test/sshd_config -E "$W/sshd.log"
  echo "[127.0.0.1]:2222 $(cat "$W/host.pub")" > "$W/known"
  local opts=(-i "$key" -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=5 -o "UserKnownHostsFile=$W/known" -o StrictHostKeyChecking=yes)
  go() { timeout 20 ssh -p 2222 "${opts[@]}" vorkei-deploy@127.0.0.1 "$@"; }
  echo '{}' | go put release.json | grep -q 'prijaté release.json' || fail 'povolený príkaz neprešiel'
  report 'nasadzovací kľúč: nahranie súboru vydania PASS'

  refuse() { # názov, potom príkaz; musí zlyhať a nesmie nič spustiť
    local name=$1; shift; n=$((n + 1))
    if "$@" < /dev/null > "$W/out" 2>&1; then cat "$W/out"; fail "prešlo, čo nemalo: $name"; fi
    grep -qE 'uid=|root:x:' "$W/out" && fail "únik výstupu: $name"
    report "odmietnuté: $name ($(grep -v '^$' "$W/out" | tail -1 | tr -d '\r' | cut -c1-90))"
  }
  refuse 'iný príkaz' go id
  refuse 'shell bez príkazu' go
  refuse 'reťazenie príkazov' go 'put release.json; id'
  refuse 'vnorený príkaz' go 'put $(id)'
  refuse 'cesta mimo priečinka' go 'put ../../../etc/cron.d/x'
  refuse 'docker' go 'docker ps'
  refuse 'spustenie brány cez sudo' go 'sudo /usr/local/sbin/vorkei-release begin'
  refuse 'terminál' go -tt
  refuse 'scp' timeout 20 scp -O -P 2222 "${opts[@]}" vorkei-deploy@127.0.0.1:/etc/passwd "$W/stolen"
  refuse 'sftp' timeout 20 scp -s -P 2222 "${opts[@]}" vorkei-deploy@127.0.0.1:/etc/passwd "$W/stolen"
  refuse 'presmerovanie portu' go -W 127.0.0.1:22
  # Bez tejto kontroly by odmietnutím vyzeral aj server, ktorý prestal odpovedať.
  echo '{}' | go put release.json | grep -q 'prijaté release.json' || fail 'po pokusoch už neprešiel ani povolený príkaz'
  refuse 'prihlásenie ako root rovnakým kľúčom' timeout 20 ssh -p 2222 "${opts[@]}" root@127.0.0.1 id
  sudo -u vorkei-deploy test -w /etc/vorkei-test/deploy_keys && fail 'používateľ si vie zmeniť kľúče'
  sudo -u vorkei-deploy sudo -n true 2>/dev/null && fail 'používateľ má sudo'
  sudo -u vorkei-deploy docker ps >/dev/null 2>&1 && fail 'používateľ má prístup k Dockeru'
  report "nasadzovací kľúč: $n pokusov o obídenie odmietnutých, bez sudo a Dockera: PASS"
}

case "${1:-}" in images | access) "$1" ;; *) echo 'použitie: images | access' >&2; exit 2 ;; esac
[ -n "${GITHUB_STEP_SUMMARY:-}" ] && cat "$W/report.txt" >> "$GITHUB_STEP_SUMMARY"

#!/usr/bin/env bash
# LOV-DEVIL VPS redeploy — build frontendu + rsync kódu + docker build + záloha DB + migrácie + výmena kontajnera + Nginx + health check.
# Použitie: ./deploy/vps-redeploy.sh [ssh-host]   (default: root@2.29.52.59)
# Poradie je zámerné: migrácie bežia z nového obrazu ešte pred výmenou, takže ich zlyhanie
# nechá starú verziu bežať. Pred migráciami sa vytvorí overená záloha; bez nej sa nepokračuje.
# Ak nová verzia neprejde health checkom, predošlá sa spustí z pôvodného obrazu a prostredia,
# s odtlačkom schémy vypočítaným starým kódom ešte pred odstávkou. Migrácie sa nevracajú.
set -euo pipefail

SSH_HOST="${1:-${SSH_HOST:-root@2.29.52.59}}"
REMOTE_DIR="/opt/lov-devil"
HOST_PORT="8788"          # Nginx proxy_pass smeruje na 127.0.0.1:8788
CONTAINER_PORT="8787"     # API počúva na internom porte 8787
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd -P)"
# Premenné gitu (napr. GIT_DIR) by podstrčili iný commit, než je v tomto checkoute.
unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_COMMON_DIR GIT_OBJECT_DIRECTORY GIT_ALTERNATE_OBJECT_DIRECTORIES GIT_NAMESPACE GIT_CEILING_DIRECTORIES
export GIT_NO_REPLACE_OBJECTS=1   # git replace by pod to isté číslo commitu podstrčil iný obsah
if [ "$(git -C "$REPO_ROOT" rev-parse --show-toplevel)" != "$REPO_ROOT" ]; then
  echo "STOP: $REPO_ROOT nie je koreň git repozitára." >&2
  exit 1
fi
# accept-new: prvý kľúč sa uloží, zmenený kľúč (možný MITM) spojenie odmietne.
SSH_OPTS=(-o StrictHostKeyChecking=accept-new)
remote() { ssh "${SSH_OPTS[@]}" "$SSH_HOST" "$@"; }

echo "🚀 Začínam deploy LOV-DEVIL na ${SSH_HOST}:${REMOTE_DIR}"

# Zhoda commitu: API, runner a sandbox worker musia byť z rovnakého commitu. Pri nezhode sa nič nemení.
EXPECTED_REV="$(git -C "$REPO_ROOT" rev-parse HEAD)"
RUNNER_CONTAINER="lov-sandbox-runner-013-d9b279b56f37"
RUNNER_REV="$(remote "docker inspect -f '{{index .Config.Labels \"org.opencontainers.image.revision\"}}' $RUNNER_CONTAINER 2>/dev/null || true")"
WORKER_IMG="$(remote "docker exec $RUNNER_CONTAINER sh -c 'printf %s \"\$SANDBOX_WORKER_IMAGE\"' 2>/dev/null || true")"
WORKER_REV="$(remote "DOCKER_HOST=unix:///run/user/987/docker.sock docker image inspect -f '{{index .Config.Labels \"org.opencontainers.image.revision\"}}' '$WORKER_IMG' 2>/dev/null || true")"
echo "==> 0/7 Zhoda commitu: API=$EXPECTED_REV runner=${RUNNER_REV:-?} worker=${WORKER_REV:-?}"
if [ "$RUNNER_REV" != "$EXPECTED_REV" ] || [ "$WORKER_REV" != "$EXPECTED_REV" ]; then
  echo "STOP: runner alebo worker nie je z tohto commitu. Najprv nasaď runner a worker z rovnakého commitu (docs/DEPLOY-RUNBOOK.md, časť Sandbox)." >&2
  exit 1
fi
[ "${PARITY_ONLY:-0}" = 1 ] && { echo "Iba kontrola zhody (PARITY_ONLY=1), nasadenie sa nespúšťa."; exit 0; }

# Nasadzuje sa presný obsah overeného commitu. Neuložené zmeny ani prepnutie vetvy počas behu sa na server nedostanú.
EXPORT_DIR="$(mktemp -d)"
trap 'rm -rf "$EXPORT_DIR"' EXIT
RELEASE_DIR="$EXPORT_DIR/release"
mkdir -m 755 "$RELEASE_DIR"
git -C "$REPO_ROOT" archive --format=tar "$EXPECTED_REV" | tar -xf - -C "$RELEASE_DIR"

echo "==> 1/7 Lokálny build produkčného frontendu (Vite) z commitu ${EXPECTED_REV:0:12}"
(cd "$RELEASE_DIR" && npm ci --include=dev --no-audit --no-fund && VITE_AGENT_JOBS_CLIENT="${VITE_AGENT_JOBS_CLIENT:-1}" npm run build)

echo "==> 2/7 Rsync commitu ${EXPECTED_REV:0:12} → ${SSH_HOST}:${REMOTE_DIR}"
# Tajomstvá a lokálne session súbory sa nikdy nekopírujú (vylúčené súbory --delete na VPS nemaže).
rsync -az --delete -e "ssh ${SSH_OPTS[*]}" \
  --exclude node_modules --exclude .git --exclude '/apps' \
  --include '.env.example' --exclude '.env' --exclude '.env.*' \
  --exclude '.sessions' --exclude '.github-sessions' \
  "$RELEASE_DIR/" "$SSH_HOST:$REMOTE_DIR/"

echo "==> 3/7 Nastavenie práv a ochrana .env na VPS"
remote "[ -f $REMOTE_DIR/.env ] || { echo 'CHYBA: $REMOTE_DIR/.env neexistuje na VPS!'; exit 1; }
chown -R root:root $REMOTE_DIR
find $REMOTE_DIR -name .sessions -prune -o -type d -exec chmod 755 {} +
find $REMOTE_DIR -name .sessions -prune -o -type f ! -name .env ! -name '.env.*' -exec chmod 644 {} +
chmod +x $REMOTE_DIR/deploy/*.sh 2>/dev/null || true
chmod 600 $REMOTE_DIR/.env"

echo "==> 4/7 Docker build API obrazu (lov-devil-api)"
# Build prevezme meno lov-devil-api a Docker môže nepomenovaný obraz bežiacej verzie zmazať.
# Vlastné meno ho zachová pre návrat.
remote "bash -s" <<'REMOTE'
set -eu
for name in lov-devil-api lov-devil-api-previous; do
  docker container inspect "$name" >/dev/null 2>&1 || continue
  docker tag "$(docker inspect -f '{{.Image}}' "$name")" lov-devil-api:previous || {
    echo 'STOP: obraz bežiacej verzie v Dockeri chýba, návrat by nebol možný. Nič sa nezmenilo; bežiaci kontajner nereštartuj ani nemaž.'
    exit 1
  }
  break
done
REMOTE
remote "docker build --label org.opencontainers.image.revision=$EXPECTED_REV -t lov-devil-api -f $REMOTE_DIR/deploy/Dockerfile $REMOTE_DIR/"

echo "==> 5/7 Záloha databázy a migrácie z nového obrazu (starý kontajner stále beží)"
remote "python3 $REMOTE_DIR/deploy/ops/backup-database.py" || {
  echo "STOP: záloha databázy zlyhala, migrácie sa nespustili a stará verzia beží ďalej." >&2
  exit 1
}
remote "docker run --rm --network lov-net --env-file $REMOTE_DIR/.env lov-devil-api node_modules/.bin/tsx server/db/migrate.ts"
# Server s pripnutou schémou pri nezhode nenaštartuje. Radšej skončíme tu, kým stará verzia beží.
remote "bash -s" <<REMOTE
set -eu
pin=\$(sed -n 's/^DATABASE_SCHEMA_SHA256=//p' $REMOTE_DIR/.env | tail -n 1)
[ -n "\$pin" ] || exit 0
actual=\$(docker run --rm --network lov-net --env-file $REMOTE_DIR/.env lov-devil-api node_modules/.bin/tsx server/db/migrate.ts --schema-fingerprint | grep -Eo '^[0-9a-f]{64}\$' | tail -n 1)
if [ -z "\$actual" ]; then
  echo 'STOP: odtlačok schémy sa nepodarilo zistiť. Stará verzia beží ďalej; nereštartuj ju.'
  exit 1
fi
if [ "\$pin" != "\$actual" ]; then
  echo "STOP: schéma sa zmenila. Skontroluj migrácie, nastav DATABASE_SCHEMA_SHA256=\$actual v $REMOTE_DIR/.env a spusti deploy znova."
  echo "Stará verzia beží ďalej, ale do dokončenia deployu ju nereštartuj."
  exit 1
fi
REMOTE

echo "==> 6/7 Výmena kontajnera lov-devil-api (port ${HOST_PORT}:${CONTAINER_PORT})"
remote "bash -s" <<REMOTE
# Funkcia zaručí, že sa skript načíta celý skôr, než sa čokoľvek zastaví.
swap() {
set -eu
umask 077
sandbox_network=''
if grep -qx 'SANDBOX_MODE=isolated' $REMOTE_DIR/.env; then
  test "\$(docker network inspect -f '{{.Internal}}' lov-sandbox-control)" = true
  sandbox_network='--network lov-sandbox-control'
fi
hardening='--cap-drop ALL --security-opt no-new-privileges:true'
healthy() {
  for _ in \$(seq 1 30); do
    if curl -sf http://127.0.0.1:${HOST_PORT}/api/health >/dev/null; then return 0; fi
    sleep 2
  done
  return 1
}
# start_api <obraz> <env súbor> <ďalšie prepínače…>
start_api() {
  image=\$1; env_file=\$2; shift 2
  docker run -d --name lov-devil-api --restart unless-stopped --network lov-net \$sandbox_network \\
    --env-file "\$env_file" \\
    -e AGENT_JOBS_WORKER=1 \\
    -v lov-devil-sessions:/data/sessions \\
    -p 127.0.0.1:${HOST_PORT}:${CONTAINER_PORT} \\
    --memory 700m --pids-limit 256 "\$@" \\
    "\$image" >/dev/null
}
# Prerušený deploy mohol nechať predošlý kontajner iba pod záložným menom.
if ! docker container inspect lov-devil-api >/dev/null 2>&1 && docker container inspect lov-devil-api-previous >/dev/null 2>&1; then
  docker rename lov-devil-api-previous lov-devil-api
fi
had_previous=0
previous_env=''
trap '[ -z "\$previous_env" ] || rm -f "\$previous_env"' EXIT
if docker container inspect lov-devil-api >/dev/null 2>&1; then
  had_previous=1
  previous_image=\$(docker inspect -f '{{.Image}}' lov-devil-api)
  previous_caps=\$(docker inspect -f '{{.HostConfig.CapDrop}}' lov-devil-api)
  # Staršie obrazy bežia ako root a bez capabilities by neprečítali volume používateľa node.
  previous_hardening=''
  case "\$previous_caps" in *ALL*) previous_hardening=\$hardening ;; esac
  previous_env=\$(mktemp)
  docker inspect -f '{{range .Config.Env}}{{println .}}{{end}}' lov-devil-api | sed '/^\$/d' > "\$previous_env"
  if grep -q '^DATABASE_SCHEMA_SHA256=' "\$previous_env"; then
    # Odtlačok závisí od schémy aj od zoznamu migrácií v obraze, preto ho počíta starý obraz.
    previous_pin=\$(docker run --rm --network lov-net --env-file "\$previous_env" "\$previous_image" \\
      node_modules/.bin/tsx server/db/migrate.ts --schema-fingerprint | grep -Eo '^[0-9a-f]{64}\$' | tail -n 1) || previous_pin=''
    if [ -z "\$previous_pin" ]; then
      echo 'STOP: návrat na predošlú verziu sa nedá pripraviť, výmena sa nezačala. Predošlá verzia beží ďalej; nereštartuj ju.'
      exit 1
    fi
    sed -i.bak "s/^DATABASE_SCHEMA_SHA256=.*/DATABASE_SCHEMA_SHA256=\$previous_pin/" "\$previous_env"
    rm -f "\$previous_env.bak"
  fi
fi
rollback() {
  echo 'CHYBA: nová verzia nenabehla, obnovujem predošlú.'
  docker logs --tail 40 lov-devil-api 2>&1 || true
  docker rm -f lov-devil-api >/dev/null 2>&1 || true
  if [ "\$had_previous" = 1 ]; then
    if start_api "\$previous_image" "\$previous_env" \$previous_hardening && healthy; then
      docker rm -f lov-devil-api-previous >/dev/null 2>&1 || true
      echo 'Predošlá verzia opäť beží.'
    else
      echo 'KRITICKÉ: predošlá verzia nenabehla, služba je mimo prevádzky. Pozri: docker logs lov-devil-api'
    fi
  fi
  exit 1
}
docker rm -f lov-devil-api-previous >/dev/null 2>&1 || true
if [ "\$had_previous" = 1 ]; then
  docker rename lov-devil-api lov-devil-api-previous
  docker stop lov-devil-api-previous >/dev/null || rollback
fi
# API beží ako používateľ node; volume zo starších verzií patrí rootovi. Starý kontajner (root) ho prečíta aj po zmene.
docker run --rm --user 0 --entrypoint chown -v lov-devil-sessions:/data/sessions lov-devil-api -R node:node /data/sessions || rollback
start_api lov-devil-api $REMOTE_DIR/.env \$hardening || rollback
healthy || rollback
docker rm lov-devil-api-previous >/dev/null 2>&1 || true
}
swap
REMOTE

echo "==> 7/7 Nginx (verejné /p/, IP klienta, ochrana proti vloženiu do iframe) a kontrola"
remote "python3 $REMOTE_DIR/deploy/ops/patch-nginx-site.py /etc/nginx/sites-available/lov-devil"
remote "curl -sf http://127.0.0.1:${HOST_PORT}/api/health && echo '' && docker ps --filter name=lov-devil-api --format '{{.Names}}: {{.Status}} ({{.Ports}})'"

echo "✅ Redeploy úspešne dokončený!"
echo "   Verejná URL: https://lov.vorkei.com"

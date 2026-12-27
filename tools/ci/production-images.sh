#!/usr/bin/env bash
# Tri obrazy z JEDNÉHO commitu: API, runner a sandbox worker. Iba v GitHub Actions.
#   build    — zostaví obrazy, otaguje ich commitom a pridá label org.opencontainers.image.revision; uloží tar + SHA256SUMS
#   rehearse — spustí ich spolu s produkčnými limitmi, overí build (hooks prejde, chýbajúci modul zlyhá), 3 generovania (mock AI) a zmeria pamäť
# Tajomstvá sa generujú za behu a nevypisujú sa. Žiadna AI sa nevolá (MOCK_AI=1).
set -uo pipefail
[ "${GITHUB_ACTIONS:-}" = true ] || { echo 'Iba pre CI.' >&2; exit 1; }
cd "$(dirname "$0")/../.."
MODE="${1:-}"
FULL=$(git rev-parse HEAD); SHORT=$(git rev-parse --short=12 HEAD)
OUT="${RUNNER_TEMP:-/tmp}/prod-images"; mkdir -p "$OUT"
API_IMG="lov-devil-api:$SHORT"; RUN_IMG="lov-devil-sandbox-runner:$SHORT"; WRK_IMG="lov-devil-sandbox:$SHORT"
LBL=(--label "org.opencontainers.image.revision=$FULL" --label "lov.commit=$SHORT")
REPORT="$OUT/report.txt"; : > "$REPORT"
report() { echo "$*" | tee -a "$REPORT"; }
fail=0

build_all() {
  docker build -q "${LBL[@]}" -t "$API_IMG" -f deploy/Dockerfile . || return 1
  docker build -q "${LBL[@]}" -t "$RUN_IMG" -f deploy/Dockerfile.sandbox-runner . || return 1
  docker build -q "${LBL[@]}" -t "$WRK_IMG" -f deploy/Dockerfile.sandbox . || return 1
  for img in "$API_IMG" "$RUN_IMG" "$WRK_IMG"; do
    name=$(echo "$img" | tr ':' '_')
    docker save "$img" | gzip -1 > "$OUT/$name.tar.gz"
  done
  (cd "$OUT" && sha256sum ./*.tar.gz > SHA256SUMS)
  report "commit $FULL"
  for img in "$API_IMG" "$RUN_IMG" "$WRK_IMG"; do
    rev=$(docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$img")
    report "$img id=$(docker image inspect -f '{{.Id}}' "$img" | cut -c8-19) revision=$rev"
  done
  cat "$OUT/SHA256SUMS" >> "$REPORT"
}

if [ "$MODE" = build ]; then build_all || { report 'BUILD ZLYHAL'; exit 1; }; exit 0; fi
[ "$MODE" = rehearse ] || { echo 'použitie: build | rehearse' >&2; exit 2; }

# --- rehearse ---
umask 077
NET=lov-prod-rehearsal; PG=lov-prod-pg; RUN=lov-prod-runner; API=lov-prod-api
pw=$(openssl rand -hex 16); jwt=$(openssl rand -hex 32); gsec=$(openssl rand -hex 32); tok=$(openssl rand -hex 32); apw=$(openssl rand -hex 12)
cleanup() { kill "${SAMPLER:-}" 2>/dev/null; docker rm -f "$API" "$RUN" "$PG" >/dev/null 2>&1; docker ps -aq --filter label=lov-devil.sandbox=ws4 | xargs -r docker rm -f >/dev/null 2>&1; docker network rm "$NET" >/dev/null 2>&1; }
trap cleanup EXIT
docker network create "$NET" >/dev/null
docker run -d --name "$PG" --network "$NET" -e POSTGRES_PASSWORD="$pw" -e POSTGRES_DB=lov postgres:16-alpine >/dev/null
for _ in $(seq 1 30); do docker exec "$PG" pg_isready -h 127.0.0.1 -U postgres -q && break; sleep 1; done

# Testovacie tajomstvá a cookie žijú mimo $OUT (ten sa nahráva ako artefakt) a zmažú sa aj pri zlyhaní.
PRIV="$(mktemp -d)"
trap 'cleanup; rm -rf "$PRIV"' EXIT
cat > "$PRIV/env" <<EOF
AUTH_ENABLED=1
DATABASE_URL=postgres://postgres:$pw@$PG:5432/lov
JWT_SECRET=$jwt
BIND=0.0.0.0
PORT=8787
GITHUB_SESSION_DIR=/data/sessions
GITHUB_SESSION_SECRET=$gsec
GITHUB_ALLOWED_ORIGINS=https://app.example.test
LOV_APP_URL=https://app.example.test/
AI_GENERATION_ENABLED=1
MOCK_AI=1
SANDBOX_MODE=isolated
SANDBOX_RUNNER_URL=http://$RUN:8790
SANDBOX_RUNNER_TOKEN=$tok
EOF
docker run --rm --network "$NET" --env-file "$PRIV/env" "$API_IMG" node_modules/.bin/tsx server/db/migrate.ts > "$OUT/migrate.log" 2>&1 \
  || { report 'MIGRÁCIE ZLYHALI'; exit 1; }

# Runner s rovnakými obmedzeniami ako v deploy/compose.sandbox.yaml (sieť, read-only, bez capabilities).
docker run -d --name "$RUN" --network "$NET" --read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges:true \
  --memory 128m --pids-limit 64 -p 127.0.0.1:18790:8790 -v /var/run/docker.sock:/var/run/docker.sock \
  -e SANDBOX_RUNNER_TOKEN="$tok" -e SANDBOX_WORKER_IMAGE="$WRK_IMG" -e SANDBOX_RUNNER_BIND=0.0.0.0 -e SANDBOX_RUNNER_PORT=8790 \
  "$RUN_IMG" >/dev/null || { report 'RUNNER NEBEŽAL'; exit 1; }
ready=0
for _ in $(seq 1 30); do curl -sf -H "Authorization: Bearer $tok" http://127.0.0.1:18790/ready >/dev/null && { ready=1; break; }; sleep 2; done
report "runner /ready: $([ $ready = 1 ] && echo 200 || echo ZLYHAL)"
[ $ready = 1 ] || exit 1

# Štart po reštarte servera (#37): skutočná služba v systemd spustí zastavený runner. Rootless Docker a samotný reštart tu nie sú.
UNIT=lov-sandbox-runner-boot
sudo install -m 755 deploy/ops/$UNIT.sh /usr/local/sbin/$UNIT
sudo install -m 644 deploy/ops/$UNIT.service /etc/systemd/system/$UNIT.service
sudo mkdir -p "/etc/systemd/system/$UNIT.service.d"
printf '[Service]\nEnvironment=LOV_SANDBOX_RUNNER=%s\n' "$RUN" | sudo tee "/etc/systemd/system/$UNIT.service.d/rehearsal.conf" >/dev/null
sudo systemctl daemon-reload
boot() { sudo systemctl start "$UNIT.service" && [ "$(docker inspect -f '{{.State.Running}}' "$RUN")" = true ]; }
# Bez naozaj zastaveného runnera by skúška nič nedokázala, služba by iba ohlásila „bez zmeny“.
docker stop "$RUN" >/dev/null && [ "$(docker inspect -f '{{.State.Running}}' "$RUN")" = false ] \
  || { report "služba $UNIT: runner sa pred skúškou nepodarilo zastaviť"; exit 1; }
boot && first=ok || first=ZLYHAL
before=$(docker inspect -f '{{.State.StartedAt}}' "$RUN")
boot && [ "$before" = "$(docker inspect -f '{{.State.StartedAt}}' "$RUN")" ] && second=ok || second=ZLYHAL
sudo journalctl -u "$UNIT.service" --no-pager -o cat > "$PRIV/boot.log"
leak=$(grep -cF "$tok" "$PRIV/boot.log")
report "služba $UNIT: zastavený runner $first, opakovanie bez zmeny $second, tajomstvo vo výpise: $leak"
[ "$leak" = 0 ] && grep '^runner-boot:' "$PRIV/boot.log" | tee -a "$REPORT"
[ "$first$second$leak" = okok0 ] || exit 1

docker run -d --name "$API" --network "$NET" --env-file "$PRIV/env" -e AGENT_JOBS_WORKER=1 -p 127.0.0.1:18787:8787 \
  --memory 700m --pids-limit 256 --cap-drop ALL --security-opt no-new-privileges:true "$API_IMG" >/dev/null || { report 'API NEBEŽALO'; exit 1; }
healthy=0
for _ in $(seq 1 60); do curl -sf http://127.0.0.1:18787/api/health >/dev/null && { healthy=1; break; }; sleep 2; done
report "API /api/health: $([ $healthy = 1 ] && echo 200 || echo ZLYHAL)"
[ $healthy = 1 ] || { docker logs --tail 80 "$API" > "$OUT/api.log" 2>&1; exit 1; }
rm -f "$PRIV/env"

# Vzorkovanie pamäte: API, runner a všetky workery (kontajnery s labelom).
( while true; do docker stats --no-stream --format '{{.Name}} {{.MemUsage}}' "$API" "$RUN" $(docker ps -q --filter label=lov-devil.sandbox=ws4) 2>/dev/null >> "$OUT/mem.log"; sleep 1; done ) &
SAMPLER=$!

API_URL=http://127.0.0.1:18787
JAR="$PRIV/jar"
creds=$(printf '{"email":"rehearsal@example.test","password":"%s"}' "$apw")
curl -s -o /dev/null -c "$JAR" -X POST -H 'Content-Type: application/json' -d "$creds" "$API_URL/api/auth/register"
curl -s -o /dev/null -c "$JAR" -b "$JAR" -X POST -H 'Content-Type: application/json' -d "$creds" "$API_URL/api/auth/login"
csrf=$(awk '$6=="lov_csrf"{print $7}' "$JAR")
[ -n "$csrf" ] || { report 'PRIHLÁSENIE ZLYHALO'; exit 1; }
AUTH=(-b "$JAR" -H "X-CSRF-Token: $csrf")

# Projekt A: hooks/index.ts musí prejsť build. Projekt B: chýbajúci modul musí zlyhať.
node > "$OUT/projects.json" <<'JS'
const hooks = { path: 'src/hooks/index.ts', content: "export const useTheme = () => 'light';\n" };
const shell = { path: 'src/components/AppShell.tsx', content: "import { useTheme } from '../hooks';\nexport default function AppShell() {\n  return <div>{useTheme()}</div>;\n}\n" };
const main = { path: 'src/main.tsx', content: "import AppShell from './components/AppShell';\nexport const root = AppShell;\n" };
const html = { path: 'index.html', content: '<!doctype html><html><body><div id="root"></div></body></html>' };
const ok = [html, main, shell, hooks];
const broken = [html, main, { path: 'src/components/AppShell.tsx', content: "import { useTheme } from '../nope';\nexport default function AppShell() {\n  return <div>{useTheme()}</div>;\n}\n" }];
process.stdout.write(JSON.stringify({ ok, broken }));
JS
node -e 'const p=require(process.argv[1]); require("fs").writeFileSync(process.argv[2], JSON.stringify({files:p.ok}))' "$OUT/projects.json" "$OUT/build-ok.json"
node -e 'const p=require(process.argv[1]); require("fs").writeFileSync(process.argv[2], JSON.stringify({files:p.broken}))' "$OUT/projects.json" "$OUT/build-broken.json"

b_ok=$(curl -s -o "$OUT/b_ok.txt" -w '%{http_code}' -X POST -H 'Content-Type: application/json' "${AUTH[@]}" --data-binary @"$OUT/build-ok.json" "$API_URL/api/sandbox/build")
b_ok_ok=$(grep -o '"ok":[a-z]*' "$OUT/b_ok.txt" | head -1)
report "build projektu s hooks/index.ts: HTTP $b_ok_ok ($b_ok)"
b_bad=$(curl -s -o "$OUT/b_bad.txt" -w '%{http_code}' -X POST -H 'Content-Type: application/json' "${AUTH[@]}" --data-binary @"$OUT/build-broken.json" "$API_URL/api/sandbox/build")
report "build projektu s chýbajúcim modulom: $(grep -o '"ok":[a-z]*' "$OUT/b_bad.txt" | head -1) ($b_bad), správa modul nenájdený: $(grep -c 'modul nenájdený' "$OUT/b_bad.txt")"
[ "$b_ok_ok" = '"ok":true' ] || fail=1
grep -q 'modul nenájdený' "$OUT/b_bad.txt" || fail=1

# Tri generovania (mock AI, režim create) — každé musí skončiť done.
for i in 1 2 3; do
  body='{"projectId":"prod-rehearsal","prompt":"Pridaj tlačidlo","mode":"create"}'
  start=$(date +%s)
  code=$(curl -s -o "$OUT/gen-$i.txt" -w '%{http_code}' -m 300 -X POST -H 'Content-Type: application/json' "${AUTH[@]}" -d "$body" "$API_URL/api/agent/generate")
  secs=$(( $(date +%s) - start ))
  done_n=$(grep -c '"type":"done"' "$OUT/gen-$i.txt" || true)
  report "generovanie $i: HTTP $code, ${secs} s, done=$done_n, verification_failed=$(grep -c verification_failed "$OUT/gen-$i.txt" || true)"
  [ "$code" = 200 ] && [ "$done_n" -ge 1 ] || fail=1
done

# Tri úpravy projektu so 14 modulmi: typová kontrola beží v samostatnom procese v API kontajneri, tu vzniká špička pamäte.
node > "$OUT/iterate.json" <<'JS'
const files = [{ path: 'index.html', content: '<!doctype html><html><body><div id="root"></div></body></html>' }];
for (let i = 1; i <= 12; i++) {
  files.push({ path: `src/mod${i}.ts`, content: `export interface Item${i} { id: number; name: string }\nexport function make${i}(n: number): Item${i} {\n  return { id: n + ${i}, name: 'item-${i}' };\n}\n` });
}
files.push({ path: 'src/App.tsx', content: "import { make1 } from './mod1';\nexport default function App() {\n  return make1(2).name;\n}\n" });
files.push({ path: 'src/main.tsx', content: "import App from './App';\nexport const root = App;\n" });
process.stdout.write(JSON.stringify({ projectId: 'prod-rehearsal-iterate', prompt: 'Pridaj jednoduchú funkciu na súčet dvoch čísel.', mode: 'iterate', context: { projectTitle: 'Skúška pamäte', files } }));
JS
for i in 1 2 3; do
  code=$(curl -s -o "$OUT/iter-$i.txt" -w '%{http_code}' -m 300 -X POST -H 'Content-Type: application/json' "${AUTH[@]}" --data-binary @"$OUT/iterate.json" "$API_URL/api/agent/generate")
  done_n=$(grep -c '"type":"done"' "$OUT/iter-$i.txt" || true)
  report "úprava $i (14 modulov): HTTP $code, done=$done_n, verification_failed=$(grep -c verification_failed "$OUT/iter-$i.txt" || true)"
  [ "$code" = 200 ] && [ "$done_n" -ge 1 ] || fail=1
done

kill "$SAMPLER" 2>/dev/null; SAMPLER=''
peak=$(python3 - "$OUT/mem.log" <<'PY2'
import sys, re
units = {'GiB': 1024.0, 'MiB': 1.0, 'kB': 1 / 1024.0}
best = {}
for line in open(sys.argv[1], encoding='utf-8', errors='replace'):
    parts = line.split()
    if len(parts) < 2:
        continue
    m = re.match(r'([0-9.]+)(GiB|MiB|kB)$', parts[1])
    if not m:
        continue
    mib = float(m.group(1)) * units[m.group(2)]
    best[parts[0]] = max(best.get(parts[0], 0.0), mib)
print(' '.join(f'{k}={v:.0f}MiB' for k, v in best.items()))
PY2
2>/dev/null)
report "špička pamäte (MiB) podľa kontajnera: ${peak:-nedostupné}"
# Pamäťová brána: rozhoduje jadro (memory.peak), nie vzorky po sekunde. Nedostupné meranie je zlyhanie, nie úspech.
API_PEAK_LIMIT_MB=500
kpeak=$(docker exec "$API" cat /sys/fs/cgroup/memory.peak 2>/dev/null || true)
if [[ "$kpeak" =~ ^[0-9]+$ ]]; then
  kpeak_mb=$(( kpeak / 1000000 ))
  report "API memory.peak: $kpeak_mb MB (prah $API_PEAK_LIMIT_MB MB, limit kontajnera 700 MiB)"
  [ "$kpeak_mb" -le "$API_PEAK_LIMIT_MB" ] || fail=1
else
  report 'API memory.peak: NEDOSTUPNÉ'; fail=1
fi
for c in "$API" "$RUN"; do
  state=$(docker inspect -f '{{.State.OOMKilled}} {{.RestartCount}} {{.State.Running}}' "$c")
  report "$c OOMKilled/reštarty/beží: $state"
  [ "$state" = 'false 0 true' ] || fail=1
done
report "VÝSLEDOK: $([ $fail = 0 ] && echo PRIEŠLO || echo NEPRIEŠLO)"
[ -n "${GITHUB_STEP_SUMMARY:-}" ] && cat "$REPORT" >> "$GITHUB_STEP_SUMMARY"
[ $fail = 0 ]

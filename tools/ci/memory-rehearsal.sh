#!/usr/bin/env bash
# Skúška pamäte pred nasadením: API kontajner s limitom 700 MB (ako deploy/vps-redeploy.sh)
# spustí 3 generovania po sebe. Každé generovanie posiela 14 súborov v kontexte, takže brána
# overenia (server/agent/verifyGate.ts) spustí skutočnú typovú kontrolu v samostatnom
# verify-worker procese v tom istom kontajneri. AI je skúšobná (MOCK_AI=1); NODE_ENV nie je
# production, lebo server/production.ts MOCK_AI v produkcii zakazuje.
# Beží iba v GitHub Actions. Tajomstvá sa generujú za behu a nevypisujú sa.
set -uo pipefail
[ "${GITHUB_ACTIONS:-}" = true ] || { echo 'Iba pre CI.' >&2; exit 1; }
cd "$(dirname "$0")/../.."

OUT="${RUNNER_TEMP:-/tmp}/memory-rehearsal"
mkdir -p "$OUT"
: > "$OUT/report.txt"
NAME=lov-devil-api-rehearsal
PG=lov-postgres-rehearsal
NET=lov-net-rehearsal
IMAGE=lov-devil-api:rehearsal
API=http://127.0.0.1:8790
RUNS=3
LIMIT_MB=500
SAMPLER=''

report() { echo "$*" | tee -a "$OUT/report.txt"; }
cleanup() {
  [ -n "$SAMPLER" ] && kill "$SAMPLER" 2>/dev/null
  docker logs --tail 200 "$NAME" > "$OUT/api.log" 2>&1 || true
  docker rm -f "$NAME" "$PG" >/dev/null 2>&1 || true
  docker network rm "$NET" >/dev/null 2>&1 || true
  rm -f "$OUT/env"
}
trap cleanup EXIT

umask 077
pw=$(openssl rand -hex 16); jwt=$(openssl rand -hex 32); gsec=$(openssl rand -hex 32); apw=$(openssl rand -hex 12)

report "Obraz: lov-devil-api z deploy/Dockerfile (commit $(git rev-parse --short HEAD))"
docker build -q -t "$IMAGE" -f deploy/Dockerfile . > "$OUT/build.log" 2>&1 || { report 'BUILD ZLYHAL'; exit 1; }
docker network create "$NET" >/dev/null
docker run -d --name "$PG" --network "$NET" -e POSTGRES_PASSWORD="$pw" -e POSTGRES_DB=lov postgres:16-alpine >/dev/null
for _ in $(seq 1 30); do docker exec "$PG" pg_isready -h 127.0.0.1 -U postgres -q && break; sleep 1; done

cat > "$OUT/env" <<EOF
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
SANDBOX_MODE=host
EOF

docker run --rm --network "$NET" --env-file "$OUT/env" "$IMAGE" node_modules/.bin/tsx server/db/migrate.ts > "$OUT/migrate.log" 2>&1 \
  || { report 'MIGRACIE ZLYHALI'; exit 1; }

docker run -d --name "$NAME" --network "$NET" --env-file "$OUT/env" -e AGENT_JOBS_WORKER=1 \
  -p 127.0.0.1:8790:8787 --memory 700m --pids-limit 256 --cap-drop ALL --security-opt no-new-privileges:true \
  "$IMAGE" >/dev/null || { report 'KONTAJNER NEBEŽAL'; exit 1; }

healthy=0
for _ in $(seq 1 60); do curl -sf "$API/api/health" >/dev/null && { healthy=1; break; }; sleep 2; done
[ "$healthy" = 1 ] || { report 'API nenabehla'; exit 1; }
rm -f "$OUT/env"   # náhodné tajomstvá nesmú skončiť v nahranom artefakte
report "API healthy, limit pamäte: $(docker inspect -f '{{.HostConfig.Memory}}' "$NAME") bajtov"

creds=$(printf '{"email":"rehearsal@example.test","password":"%s"}' "$apw")
reg=$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' -d "$creds" "$API/api/auth/register")
cookie=$(curl -si -X POST -H 'Content-Type: application/json' -d "$creds" "$API/api/auth/login" | tr -d '\r' | sed -n 's/^[Ss]et-[Cc]ookie: \([^;]*\).*/\1/p' | paste -sd ';' -)
# Zápisy vyžadujú dvojité odoslanie CSRF: cookie lov_csrf a rovnaká hodnota v hlavičke X-CSRF-Token.
csrf=$(printf '%s' "$cookie" | tr ';' '\n' | sed -n 's/^ *lov_csrf=//p')
report "registrácia HTTP $reg, prihlásenie: $([ -n "$cookie" ] && echo ano || echo nie), csrf: $([ -n "$csrf" ] && echo ano || echo nie)"

# Vzorkovanie pamäte každú sekundu počas celého behu (krátke špičky kratšie než 1 s sa môžu minúť).
( while true; do docker stats --no-stream --format '{{.MemUsage}}' "$NAME" >> "$OUT/mem.log" 2>/dev/null; sleep 1; done ) &
SAMPLER=$!

# Projekt so 14 súbormi: 13 modulov s typmi a App.tsx, ktorý ich používa.
node > "$OUT/body.json" <<'JS'
const files = [];
for (let i = 1; i <= 13; i++) {
  const n = String(i).padStart(2, '0');
  files.push({ path: `src/mod${n}.ts`, content: `export interface Item${i} { id: number; name: string }\nexport function make${i}(n: number): Item${i} {\n  return { id: n + ${i}, name: 'item-${i}' };\n}\n` });
}
files.push({ path: 'src/App.tsx', content: "import { make1 } from './mod01';\nexport default function App() {\n  const item = make1(2);\n  return item.name;\n}\n" });
process.stdout.write(JSON.stringify({ projectId: 'rehearsal-project', prompt: 'Pridaj jednoduchú funkciu na súčet dvoch čísel.', mode: 'iterate', context: { projectTitle: 'Skúška pamäte', files } }));
JS

for i in $(seq 1 "$RUNS"); do
  start=$(date +%s)
  code=$(curl -s -o "$OUT/gen-$i.txt" -w '%{http_code}' -m 300 -X POST -H 'Content-Type: application/json' \
    -H "Cookie: $cookie" -H "X-CSRF-Token: $csrf" --data-binary @"$OUT/body.json" "$API/api/agent/generate")
  secs=$(( $(date +%s) - start ))
  echo "$code" >> "$OUT/codes.txt"
  events=$(grep -o '"type":"[a-z_]*"' "$OUT/gen-$i.txt" 2>/dev/null | sort | uniq -c | tr -s ' ' | paste -sd ' ' -)
  report "generovanie $i: HTTP $code, ${secs} s, typy udalostí: ${events:-žiadne}"
  report "  OOMKilled po generovaní $i: $(docker inspect -f '{{.State.OOMKilled}}' "$NAME")"
done

kill "$SAMPLER" 2>/dev/null; SAMPLER=''

peak_mb=$(awk 'function mb(x){
    if (x ~ /GiB$/) { sub(/GiB$/, "", x); return x * 1073.741824 }
    if (x ~ /MiB$/) { sub(/MiB$/, "", x); return x * 1.048576 }
    if (x ~ /KiB$/) { sub(/KiB$/, "", x); return x * 0.001024 }
    if (x ~ /kB$/)  { sub(/kB$/, "", x);  return x * 0.001 }
    if (x ~ /GB$/)  { sub(/GB$/, "", x);  return x * 1000 }
    if (x ~ /MB$/)  { sub(/MB$/, "", x);  return x }
    return 0 }
  { v = mb($1); if (v > max) max = v } END { printf "%.1f", max + 0 }' "$OUT/mem.log")
oom=$(docker inspect -f '{{.State.OOMKilled}}' "$NAME")
restarts=$(docker inspect -f '{{.RestartCount}}' "$NAME")
# Presnejšie: jadro vedie najvyššiu pamäť cgroupu kontajnera (memory.peak) a počet OOM zásahov (memory.events).
kpeak=$(docker exec "$NAME" cat /sys/fs/cgroup/memory.peak 2>/dev/null || true)
kevents=$(docker exec "$NAME" cat /sys/fs/cgroup/memory.events 2>/dev/null | tr '\n' ' ' || true)
kpeak_mb=''
[ -n "$kpeak" ] && kpeak_mb=$(awk -v b="$kpeak" 'BEGIN { printf "%.1f", b / 1000000 }')
report "ŠPIČKA PAMÄTE (vzorky docker stats, $(wc -l < "$OUT/mem.log" | tr -d ' ') vzoriek): ${peak_mb} MB"
report "ŠPIČKA PAMÄTE (jadro, memory.peak): ${kpeak_mb:-nedostupné} MB; limit 700 MB; prah $LIMIT_MB MB"
report "OOMKilled: $oom, reštarty: $restarts, memory.events: ${kevents:-nedostupné}"

ok=1
awk "BEGIN { exit !($peak_mb <= $LIMIT_MB) }" || ok=0
if [ -n "$kpeak_mb" ]; then awk "BEGIN { exit !($kpeak_mb <= $LIMIT_MB) }" || ok=0; else ok=0; fi
[ "$oom" = false ] || ok=0
[ "$(wc -l < "$OUT/codes.txt" 2>/dev/null | tr -d ' ')" = "$RUNS" ] || ok=0
[ "$(sort -u "$OUT/codes.txt" 2>/dev/null)" = 200 ] || ok=0
report "VÝSLEDOK: $([ "$ok" = 1 ] && echo PRIEŠLO || echo NEPRIEŠLO)"
[ -n "${GITHUB_STEP_SUMMARY:-}" ] && cat "$OUT/report.txt" >> "$GITHUB_STEP_SUMMARY"
[ "$ok" = 1 ]

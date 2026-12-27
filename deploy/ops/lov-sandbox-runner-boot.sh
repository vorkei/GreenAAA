#!/usr/bin/env bash
# Spustí existujúci sandbox runner po reštarte servera, keď je rootless Docker pripravený (#37).
# Volá ho lov-sandbox-runner-boot.service. Nič nevytvára, nesťahuje, nepremenúva, nezastavuje ani nemaže.
# Token runnera sa nečíta ani nevypisuje: /ready sa overuje vnútri kontajnera.
set -uo pipefail

RUNNER="${LOV_SANDBOX_RUNNER:-lov-sandbox-runner-013-d9b279b56f37}"   # rovnaké meno ako vo vps-redeploy.sh
SOCKET_WAIT="${LOV_RUNNER_SOCKET_WAIT:-120}"
READY_WAIT="${LOV_RUNNER_READY_WAIT:-60}"
POLL="${LOV_RUNNER_POLL:-2}"
REVISION='{{index .Config.Labels "org.opencontainers.image.revision"}}'
PROBE="fetch('http://127.0.0.1:'+(process.env.SANDBOX_RUNNER_PORT||8790)+'/ready',{headers:{Authorization:'Bearer '+process.env.SANDBOX_RUNNER_TOKEN},signal:AbortSignal.timeout(7000)}).then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

say() { echo "runner-boot: $*"; }
stop() { say "CHYBA: $*" >&2; exit 1; }
field() { timeout 10 docker inspect --type container -f "$1" "$RUNNER" 2>/dev/null; }
rootless() { timeout 10 docker -H "unix://$SOCKET" "$@" 2>/dev/null; }
ready() { timeout 10 docker exec "$RUNNER" node -e "$PROBE" >/dev/null 2>&1; }

RUNNING="$(field '{{.State.Running}}')" || stop "kontajner $RUNNER neexistuje alebo hlavný Docker neodpovedá."

# Nad jedným rootless Dockerom smie bežať iba jeden runner.
NAMES="$(timeout 10 docker ps --format '{{.Names}}')" || stop "hlavný Docker neodpovedá."
OTHERS="$(grep '^lov-sandbox-runner-' <<<"$NAMES" | grep -Fxv -- "$RUNNER" | tr '\n' ' ')"
[ -z "$OTHERS" ] || stop "beží iný runner: ${OTHERS% }. Naraz smie bežať iba jeden, nič nespúšťam."

if [ "$RUNNING" = true ] && ready; then
  say "$RUNNER beží, /ready 200, bez zmeny."
  exit 0
fi

# Presne ten socket, ktorý má runner pripojený.
SOCKET="$(field '{{range .Mounts}}{{if eq .Destination "/var/run/docker.sock"}}{{.Source}}{{end}}{{end}}')"
[ -n "$SOCKET" ] || stop "runner nemá pripojený Docker socket."

# Bez čakania by docker mohol na mieste chýbajúceho socketu vytvoriť priečinok.
deadline=$((SECONDS + SOCKET_WAIT))
until rootless version --format '{{.Server.Version}}' >/dev/null; do
  [ "$SECONDS" -lt "$deadline" ] || stop "rootless Docker ($SOCKET) neodpovedá ani po ${SOCKET_WAIT} s."
  sleep "$POLL"
done

# Z prostredia sa vyberie jediná hodnota priamo v dockeri, ostatné sa sem nedostanú.
WORKER="$(field '{{range .Config.Env}}{{if eq (index (split . "=") 0) "SANDBOX_WORKER_IMAGE"}}{{println .}}{{end}}{{end}}')"
WORKER="${WORKER#SANDBOX_WORKER_IMAGE=}"
[ -n "$WORKER" ] || stop "runner nemá nastavený SANDBOX_WORKER_IMAGE."
WORKER_REV="$(rootless image inspect -f "$REVISION" "$WORKER")" || stop "worker obraz $WORKER v rootless Dockeri chýba."
RUNNER_REV="$(field "$REVISION")"
if ! [[ "$RUNNER_REV" =~ ^[0-9a-f]{40}$ ]] || [ "$RUNNER_REV" != "$WORKER_REV" ]; then
  stop "revízie nesedia: runner '${RUNNER_REV:-chýba}', worker '${WORKER_REV:-chýba}'."
fi

if [ "$RUNNING" != true ]; then
  say "spúšťam $RUNNER (revízia ${RUNNER_REV:0:12})."
  timeout 30 docker start "$RUNNER" >/dev/null || stop "$RUNNER sa nepodarilo spustiť."
fi

deadline=$((SECONDS + READY_WAIT))
until ready; do
  if [ "$SECONDS" -ge "$deadline" ]; then
    # Rootless Docker mohol medzitým vypadnúť. Neoverený počet sa nesmie tváriť ako nula.
    if IDS="$(rootless ps -aq --filter label=lov-devil.sandbox=ws4)"; then LEFT="$(grep -c . <<<"$IDS")"
    else LEFT="neznámy, rootless Docker neodpovedá"; fi
    stop "/ready nie je 200 ani po ${READY_WAIT} s. Počet zvyšných workerov: ${LEFT}. Nič som nezmazal, postup je v DEPLOY-RUNBOOK.md."
  fi
  sleep "$POLL"
done
say "$RUNNER beží, /ready 200."

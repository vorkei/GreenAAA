#!/usr/bin/env bash
# LOV-DEVIL VPS redeploy — build frontendu + rsync kódu + docker build + migrácie + výmena kontajnera + Nginx + health check.
# Použitie: ./deploy/vps-redeploy.sh [ssh-host]   (default: root@2.29.52.59)
# Poradie je zámerné: migrácie bežia z nového obrazu ešte pred výmenou, takže ich zlyhanie
# nechá starú verziu bežať. Ak nová verzia neprejde health checkom, obnoví sa predošlý kontajner.
set -euo pipefail

SSH_HOST="${1:-${SSH_HOST:-root@2.29.52.59}}"
REMOTE_DIR="/opt/lov-devil"
HOST_PORT="8788"          # Nginx proxy_pass smeruje na 127.0.0.1:8788
CONTAINER_PORT="8787"     # API počúva na internom porte 8787
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
# accept-new: prvý kľúč sa uloží, zmenený kľúč (možný MITM) spojenie odmietne.
SSH_OPTS=(-o StrictHostKeyChecking=accept-new)
remote() { ssh "${SSH_OPTS[@]}" "$SSH_HOST" "$@"; }

echo "🚀 Začínam deploy LOV-DEVIL na ${SSH_HOST}:${REMOTE_DIR}"

echo "==> 1/7 Lokálny build produkčného frontendu (Vite)"
(cd "$REPO_ROOT" && VITE_AGENT_JOBS_CLIENT="${VITE_AGENT_JOBS_CLIENT:-1}" npm run build)

echo "==> 2/7 Rsync kódu ${REPO_ROOT} → ${SSH_HOST}:${REMOTE_DIR}"
# Tajomstvá a lokálne session súbory sa nikdy nekopírujú (vylúčené súbory --delete na VPS nemaže).
rsync -az --delete -e "ssh ${SSH_OPTS[*]}" \
  --exclude node_modules --exclude .git \
  --include '.env.example' --exclude '.env' --exclude '.env.*' \
  --exclude '.sessions' --exclude '.github-sessions' \
  "$REPO_ROOT/" "$SSH_HOST:$REMOTE_DIR/"

echo "==> 3/7 Nastavenie práv a ochrana .env na VPS"
remote "[ -f $REMOTE_DIR/.env ] || { echo 'CHYBA: $REMOTE_DIR/.env neexistuje na VPS!'; exit 1; }
chown -R root:root $REMOTE_DIR
find $REMOTE_DIR -name .sessions -prune -o -type d -exec chmod 755 {} +
find $REMOTE_DIR -name .sessions -prune -o -type f ! -name .env ! -name '.env.*' -exec chmod 644 {} +
chmod +x $REMOTE_DIR/deploy/*.sh 2>/dev/null || true
chmod 600 $REMOTE_DIR/.env"

echo "==> 4/7 Docker build API obrazu (lov-devil-api)"
remote "docker build -t lov-devil-api -f $REMOTE_DIR/deploy/Dockerfile $REMOTE_DIR/"

echo "==> 5/7 Databázové migrácie z nového obrazu (starý kontajner stále beží)"
remote "docker run --rm --network lov-net --env-file $REMOTE_DIR/.env lov-devil-api node_modules/.bin/tsx server/db/migrate.ts"
# Server s pripnutou schémou pri nezhode nenaštartuje. Radšej skončíme tu, kým stará verzia beží.
remote "bash -s" <<REMOTE
set -eu
pin=\$(sed -n 's/^DATABASE_SCHEMA_SHA256=//p' $REMOTE_DIR/.env | tail -n 1)
[ -n "\$pin" ] || exit 0
actual=\$(docker run --rm --network lov-net --env-file $REMOTE_DIR/.env lov-devil-api node_modules/.bin/tsx server/db/migrate.ts --schema-fingerprint | grep -Eo '^[0-9a-f]{64}\$' | tail -n 1)
if [ "\$pin" != "\$actual" ]; then
  echo "STOP: schéma sa zmenila. Skontroluj migrácie, nastav DATABASE_SCHEMA_SHA256=\$actual v $REMOTE_DIR/.env a spusti deploy znova."
  echo "Stará verzia beží ďalej, ale do dokončenia deployu ju nereštartuj."
  exit 1
fi
REMOTE

echo "==> 6/7 Výmena kontajnera lov-devil-api (port ${HOST_PORT}:${CONTAINER_PORT})"
remote "bash -s" <<REMOTE
set -eu
sandbox_network=''
if grep -qx 'SANDBOX_MODE=isolated' $REMOTE_DIR/.env; then
  test "\$(docker network inspect -f '{{.Internal}}' lov-sandbox-control)" = true
  sandbox_network='--network lov-sandbox-control'
fi
docker rm -f lov-devil-api-previous >/dev/null 2>&1 || true
had_previous=0
if docker container inspect lov-devil-api >/dev/null 2>&1; then
  docker stop lov-devil-api >/dev/null
  docker rename lov-devil-api lov-devil-api-previous
  had_previous=1
fi
rollback() {
  echo 'CHYBA: nová verzia nenabehla, obnovujem predošlú.'
  docker logs --tail 40 lov-devil-api 2>&1 || true
  docker rm -f lov-devil-api >/dev/null 2>&1 || true
  if [ "\$had_previous" = 1 ]; then
    docker rename lov-devil-api-previous lov-devil-api
    docker start lov-devil-api >/dev/null
  fi
  exit 1
}
# API beží ako používateľ node; volume zo starších verzií patrí rootovi. Starý kontajner (root) ho prečíta aj po zmene.
docker run --rm --user 0 --entrypoint chown -v lov-devil-sessions:/data/sessions lov-devil-api -R node:node /data/sessions || rollback
docker run -d --name lov-devil-api --restart unless-stopped --network lov-net \$sandbox_network \\
  --env-file $REMOTE_DIR/.env \\
  -e AGENT_JOBS_WORKER=1 \\
  -v lov-devil-sessions:/data/sessions \\
  -p 127.0.0.1:${HOST_PORT}:${CONTAINER_PORT} \\
  --memory 700m --pids-limit 256 --cap-drop ALL --security-opt no-new-privileges:true \\
  lov-devil-api >/dev/null || rollback
healthy=0
for _ in \$(seq 1 30); do
  if curl -sf http://127.0.0.1:${HOST_PORT}/api/health >/dev/null; then healthy=1; break; fi
  sleep 2
done
[ "\$healthy" = 1 ] || rollback
docker rm lov-devil-api-previous >/dev/null 2>&1 || true
REMOTE

echo "==> 7/7 Nginx (verejné /p/, IP klienta, ochrana proti vloženiu do iframe) a kontrola"
remote "python3 $REMOTE_DIR/deploy/ops/patch-nginx-site.py /etc/nginx/sites-available/lov-devil"
remote "curl -sf http://127.0.0.1:${HOST_PORT}/api/health && echo '' && docker ps --filter name=lov-devil-api --format '{{.Names}}: {{.Status}} ({{.Ports}})'"

echo "✅ Redeploy úspešne dokončený!"
echo "   Verejná URL: https://lov.vorkei.com"

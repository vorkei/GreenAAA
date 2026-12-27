#!/usr/bin/env bash
# Skúška skutočného deploy/vps-redeploy.sh na jednorazovom CI stroji so skutočným Dockerom,
# PostgreSQL 16, nginx a Caddy: upgrade zo starej verzie, zlyhaný deploy s návratom, úspešný deploy.
# Mení /opt/lov-devil, nginx a Docker, preto beží iba v GitHub Actions. Hodnoty vznikajú za behu.
set -euo pipefail
[ "${GITHUB_ACTIONS:-}" = true ] || { echo 'Iba pre jednorazový CI stroj.' >&2; exit 1; }
cd "$(dirname "$0")/../.."
OLD_REF="${OLD_REF:-b7a81dc070e5c82ef43d9122bc298c3fea6b5cd8}"   # posledná verzia pred migráciami 029–031
API=http://127.0.0.1:8788
ENV_FILE=/opt/lov-devil/.env
WORK=$(mktemp -d)
step() { echo; echo "=== $*"; }
die() { echo "ZLYHANIE: $*" >&2; docker logs --tail 60 lov-devil-api >&2 2>&1 || true; exit 1; }
wait_ok() { for _ in $(seq 1 30); do curl -sf "$1" >/dev/null && return 0; sleep 2; done; return 1; }
status() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
image_of() { docker inspect -f '{{.Image}}' lov-devil-api; }
set_env() { sudo sed -i "/^$1=/d" "$ENV_FILE"; echo "$1=$2" | sudo tee -a "$ENV_FILE" >/dev/null; }
fingerprint() { docker run --rm --network lov-net --env-file "$WORK/env" "$1" node_modules/.bin/tsx server/db/migrate.ts --schema-fingerprint | grep -Eo '^[0-9a-f]{64}$'; }
deploy() { PATH="$WORK/bin:$PATH" "$REPO/deploy/vps-redeploy.sh" --env production --host root@deploy.invalid > "$WORK/deploy.log" 2>&1; local code=$?; cat "$WORK/deploy.log"; return $code; }

# Kópia repa, v ktorej je iba iný cieľ: vymyslený server a jednorazový kľúč. Skutočná adresa sa v skúške nepoužije.
step 'Cieľ: skutočné ssh sa so serverom s iným kľúčom nespojí'
REPO="$WORK/repo"
git clone -q --no-hardlinks . "$REPO"
ssh-keygen -q -t ed25519 -N '' -f "$WORK/server"; ssh-keygen -q -t ed25519 -N '' -f "$WORK/other"
target() {
  printf 'DEPLOY_ENV=production\nDEPLOY_HOST=root@deploy.invalid\nPUBLIC_URL=https://app.example.test\n' > "$REPO/deploy/env/production.conf"
  echo "vorkei-production $(cut -d' ' -f1,2 "$1.pub")" > "$REPO/deploy/env/production.known_hosts"
}
real_ssh() { "$REPO/deploy/vps-redeploy.sh" --env production --host root@deploy.invalid > "$WORK/ssh.log" 2>&1; local code=$?; cat "$WORK/ssh.log"; return $code; }
sudo mkdir -p /run/sshd
sudo /usr/sbin/sshd -f /dev/null -h "$WORK/server" -o ListenAddress=127.0.0.1 -o Port=2222 -o PidFile="$WORK/sshd.pid"
mkdir -p -m 700 ~/.ssh
printf 'Host deploy.invalid\n  HostName 127.0.0.1\n  Port 2222\n  BatchMode yes\n' >> ~/.ssh/config
target "$WORK/other"
real_ssh && die 'server s iným kľúčom mal byť odmietnutý'
grep -q 'Host key verification failed' "$WORK/ssh.log" && grep -q 'STOP: identita servera' "$WORK/ssh.log" || die 'chýba dôvod odmietnutia'
target "$WORK/server"
real_ssh && die 'bez prihlásenia nemal deploy pokračovať'
grep -q 'Permission denied' "$WORK/ssh.log" && grep -q 'STOP: identita servera' "$WORK/ssh.log" || die 'správny kľúč servera mal prejsť až po prihlásenie'
sudo kill "$(sudo cat "$WORK/sshd.pid")"
git -C "$REPO" -c user.name=ci -c user.email=ci@example.test commit -qam 'skúšobný cieľ'

step 'Príprava: falošné ssh spúšťa príkazy lokálne cez sudo'
mkdir -p "$WORK/bin"
export SMOKE_REV="$(git -C "$REPO" rev-parse HEAD)"
cat > "$WORK/bin/ssh" <<'S'
#!/usr/bin/env bash
while [[ "$1" == -* ]]; do shift 2; done
shift
# Na CI stroji nie je runner ani worker: na otázky kroku 0/7 odpovie revízia checkoutu, samotná kontrola beží celá.
case "$*" in *inspect*image.revision*|*'docker exec lov-sandbox-runner-'*SANDBOX_WORKER_IMAGE*) echo "${SMOKE_REV_OVERRIDE:-$SMOKE_REV}"; exit 0 ;; esac
exec sudo bash -c "$*"
S
chmod +x "$WORK/bin/ssh"
sudo mkdir -p /opt/lov-devil
password=$(openssl rand -hex 16)
docker network create lov-net >/dev/null
docker run -d --name lov-postgres --network lov-net -e POSTGRES_PASSWORD="$password" -e POSTGRES_DB=lov postgres:16-alpine >/dev/null
for _ in $(seq 1 30); do docker exec lov-postgres pg_isready -h 127.0.0.1 -U postgres -q && break; sleep 1; done
cat > "$WORK/env" <<S
NODE_ENV=production
AUTH_ENABLED=1
DATABASE_URL=postgres://postgres:$password@lov-postgres:5432/lov
JWT_SECRET=$(openssl rand -hex 32)
BIND=0.0.0.0
PORT=8787
GITHUB_SESSION_DIR=/data/sessions
GITHUB_SESSION_SECRET=$(openssl rand -hex 32)
GITHUB_ALLOWED_ORIGINS=https://app.example.test
LOV_APP_URL=https://app.example.test/
SANDBOX_RUNNER_URL=https://runner.example.test
SANDBOX_RUNNER_TOKEN=$(openssl rand -hex 32)
AI_GENERATION_ENABLED=0
S

step "Stará verzia $OLD_REF s pripnutou schémou"
mkdir "$WORK/old"; git archive "$OLD_REF" | tar -x -C "$WORK/old"
docker build -q -t lov-devil-api -f "$WORK/old/deploy/Dockerfile" "$WORK/old"
docker run --rm --network lov-net --env-file "$WORK/env" lov-devil-api node_modules/.bin/tsx server/db/migrate.ts
echo "DATABASE_SCHEMA_SHA256=$(fingerprint lov-devil-api)" >> "$WORK/env"
# Server odmietne priečinok relácií čitateľný pre iných; nový volume má 755, na VPS je súkromný a patrí rootovi.
docker run --rm -v lov-devil-sessions:/data/sessions lov-devil-api chmod 700 /data/sessions
docker run -d --name lov-devil-api --restart unless-stopped --network lov-net --env-file "$WORK/env" \
  -e AGENT_JOBS_WORKER=1 -v lov-devil-sessions:/data/sessions -p 127.0.0.1:8788:8787 lov-devil-api >/dev/null
wait_ok "$API/api/health" || die 'stará verzia nenabehla'
old_image=$(image_of)
sudo install -m 600 "$WORK/env" "$ENV_FILE"
credentials='{"email":"smoke@example.test","password":"smoke-password-123"}'
[ "$(status -X POST -H 'Content-Type: application/json' -d "$credentials" "$API/api/auth/register")" = 200 ] || die 'registrácia'
cookie=$(curl -si -X POST -H 'Content-Type: application/json' -d "$credentials" "$API/api/auth/login" | tr -d '\r' | sed -n 's/^[Ss]et-[Cc]ookie: \([^;]*\).*/\1/p' | paste -sd ';' -)
[ "$(status -H "Cookie: $cookie" "$API/api/auth/me")" = 200 ] || die 'prihlásenie na starej verzii'

step 'Nginx ako na VPS'
sudo tee /etc/nginx/sites-available/lov-devil >/dev/null <<'S'
server {
    listen 8081;
    location /api/ {
        proxy_pass http://127.0.0.1:8788;
        proxy_set_header Host $host;
    }
    root /opt/lov-devil/dist;
    location / {
        try_files $uri /index.html;
    }
}
S
sudo ln -sf /etc/nginx/sites-available/lov-devil /etc/nginx/sites-enabled/lov-devil
sudo rm -f /etc/nginx/sites-enabled/default
sudo systemctl restart nginx

step 'Deploy 0: runner a worker z iného commitu → zastaví sa pred zmenou'
SMOKE_REV_OVERRIDE=0000000000000000000000000000000000000000 deploy && die 'deploy mal skončiť na nezhode commitu'
grep -q 'STOP: runner alebo worker' "$WORK/deploy.log" || die 'chýba dôvod zastavenia'
[ "$(image_of)" = "$old_image" ] && wait_ok "$API/api/health" || die 'stará verzia nebeží'

step 'Deploy 1: starý odtlačok → zastaví sa, stará verzia beží'
deploy && die 'deploy mal skončiť na nezhode odtlačku'
new_pin=$(sed -n 's/.*DATABASE_SCHEMA_SHA256=\([0-9a-f]\{64\}\) .*/\1/p' "$WORK/deploy.log" | tail -n 1)
[ -n "$new_pin" ] || die 'deploy nevypísal nový odtlačok'
[ "$(image_of)" = "$old_image" ] && wait_ok "$API/api/health" || die 'stará verzia nebeží'
sudo test -s /root/lov-devil-backups/latest.json || die 'chýba overená záloha'

step 'Deploy 2: nová verzia odmietne štart → návrat na starú aj po migrácii'
set_env DATABASE_SCHEMA_SHA256 "$new_pin"
set_env SHARE_ENABLED 1   # produkčná kontrola novej verzie túto hodnotu odmieta
deploy && die 'deploy mal zlyhať'
grep -q 'Predošlá verzia opäť beží' "$WORK/deploy.log" || die 'návrat neprebehol'
[ "$(image_of)" = "$old_image" ] || die 'nebeží starý obraz'
[ "$(status -H "Cookie: $cookie" "$API/api/auth/me")" = 200 ] || die 'stará verzia nad novou schémou nefunguje'
docker restart lov-devil-api >/dev/null; sleep 2
wait_ok "$API/api/health" || die 'obnovená verzia neprežila reštart'

step 'Deploy 3: opravená konfigurácia → nová verzia'
sudo sed -i '/^SHARE_ENABLED=/d' "$ENV_FILE"
deploy || die 'deploy zlyhal'
[ "$(image_of)" != "$old_image" ] || die 'stále beží starý obraz'
docker container inspect lov-devil-api-previous >/dev/null 2>&1 && die 'zostal záložný kontajner'
[ "$(docker exec lov-devil-api id -u)" = 1000 ] || die 'kontajner nebeží ako node'
docker exec lov-devil-api sh -c 'touch /data/sessions/.smoke && rm /data/sessions/.smoke' || die 'volume nie je zapisovateľný'
[ "$(status -H "Cookie: $cookie" "$API/api/auth/me")" = 200 ] || die 'pôvodné prihlásenie prestalo platiť'
docker exec lov-devil-api node_modules/.bin/tsx scripts/account-erasure.ts || die 'skúšobný výmaz účtov'
[ "$(status http://127.0.0.1:8081/api/health)" = 200 ] || die 'nginx proxy'
sudo grep -q 'X-Forwarded-For' /etc/nginx/sites-available/lov-devil || die 'nginx bez X-Forwarded-For'
for path in / /api/health; do
  headers=$(curl -sD - -o /dev/null "http://127.0.0.1:8081$path")
  for name in X-Frame-Options Strict-Transport-Security X-Content-Type-Options; do
    grep -qi "^$name:" <<<"$headers" || die "nginx: $path bez $name"
  done
done

step 'Výpadok databázy: proces prežije, odpovie 503 a zotaví sa'
docker stop lov-postgres >/dev/null
[ "$(status -H "Cookie: $cookie" "$API/api/auth/me")" = 503 ] || die 'pri výpadku DB sa čaká 503'
[ "$(status "$API/api/health")" = 200 ] || die 'API spadlo spolu s databázou'
docker start lov-postgres >/dev/null
recovered=0
for _ in $(seq 1 30); do [ "$(status -H "Cookie: $cookie" "$API/api/auth/me")" = 200 ] && { recovered=1; break; }; sleep 2; done
[ "$recovered" = 1 ] || die 'API sa po návrate databázy nezotavilo'

step 'Web obraz: Caddy hlavičky a proxy'
docker build -q -t lov-devil-web -f deploy/Dockerfile.web .
docker run --rm -e SITE_ADDRESS=app.example.test -v "$PWD/deploy/Caddyfile:/etc/caddy/Caddyfile:ro" lov-devil-web caddy validate --config /etc/caddy/Caddyfile
docker run -d --name lov-devil-web --network lov-net -e PORT=8080 -e APP_UPSTREAM=http://lov-devil-api:8787 -p 127.0.0.1:8082:8080 lov-devil-web >/dev/null
wait_ok http://127.0.0.1:8082/api/health || die 'Caddy neproxuje API'
headers=$(curl -sI http://127.0.0.1:8082/ | tr -d '\r')
for expected in "content-security-policy: frame-ancestors 'self'" 'x-frame-options: sameorigin' 'x-content-type-options: nosniff'; do
  grep -qi "^$expected" <<<"$headers" || die "chýba hlavička $expected"
done
[ "$(status http://127.0.0.1:8082/p/sh_missing)" = 404 ] || die '/p/ má pri vypnutom zdieľaní vrátiť 404'

echo; echo "HOTOVO. Odtlačok schémy na PostgreSQL 16: $new_pin"

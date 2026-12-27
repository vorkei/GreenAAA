# Runbook: nasadenie na produkčný VPS

Stav k 26. 12. 2026. Postup pre `deploy/vps-redeploy.sh`. Hodnoty tajomstiev sem nepatria. Nasadenie sa nespúšťa bez výslovného ÁNO vlastníka.

## 1. Pred nasadením

Pokračuj, iba ak platí všetko:

- CI na nasadzovanom commite je zelené (`test`, `postgres`, `sandbox-docker`, `deploy-rehearsal`). Na `main` ich spúšťa ručný `workflow_dispatch`.
- Na disku servera sú voľné aspoň 3 GB: `df -h /`. Nasadenie 26. 12. večer zobralo približne 0,8 GB (z 3,2 na 2,4 GB), nočné nasadenie `97c43c4` tiež (z 3,9 na 3,1 GB). Skript po spustení ide od zostavenia až po výmenu bez zastavenia, miesto preto over pred ním.
- Posledná záloha nie je staršia než 12 hodín a `latest.json` obsahuje `"restore_verified": true`. Overené 26. 12.: snapshot `20261226T030040Z`.
- Kópia zálohy je aj mimo servera: `deploy/ops/fetch-backup.py`. Skript volá SSH alias `hetzner-vps`, ktorý na Macu nie je nastavený. Pred spustením ho doplň do `~/.ssh/config` na `root@2.29.52.59`, alebo spusti kópiu skriptu s priamou adresou. Overené 26. 12. cez kópiu: snapshot `20261226T030040Z`, SHA-256 sedí.
- `lov-devil-api` je `healthy`.

Nasadzuj z nového checkoutu aktuálneho `main`. Skript `vps-redeploy.sh` posiela na server presný obsah commitu `HEAD` (dočasný export), nie pracovný priečinok, takže neuložené zmeny sa nenasadia. Staršie checkouty nepoužívaj: majú starší skript, ktorý kontrolu zhody nemá alebo sa dá vypnúť.

```bash
cd /Users/vorkei/GreenAAA/GreenAAA
git fetch origin
git worktree add --detach ../lov-release <commit-na-nasadenie>   # napr. bd0bd3d alebo novší main
cd ../lov-release
```

## 2. Zmeny `.env` na serveri

Najprv kópia: `cp -p /opt/lov-devil/.env /root/lov-env-pred-<commit>`. Hodnoty sa nevypisujú, iba názvy a to, či sú nastavené.

| Premenná | Hodnota | Prečo |
|---|---|---|
| `MISTRAL_MODEL` | `mistral-large-latest` | nastavené, overené 26. 12. večer |
| `MISTRAL_REASONING_EFFORT` | `low` | nastavené, overené 26. 12. večer |
| `TRUSTED_PROXIES` | brána siete `lov-net` (zisti príkazom nižšie) | bez nej majú všetci návštevníci spoločný limit prihlásení |
| `RESEND_API_KEY`, `EMAIL_FROM` | dodá vlastník; adresa musí byť na doméne overenej v Resende (`noreply@lov.vorkei.com`) | bez nej sa neposiela overenie e-mailu ani obnova hesla |
| `SHARE_ENABLED` | nenastavovať | zdieľanie zostáva vypnuté |

```bash
docker network inspect lov-net -f '{{range .IPAM.Config}}{{.Gateway}}{{end}}'
```

Časové limity: `REQUEST_TIMEOUT_MS=600000` a `PROVIDER_TIMEOUT_MS=120000` (overené 26. 12.). `REQUEST_TIMEOUT_MS` je viac než 300000, preto sa nemení. Pozor na Nginx: `proxy_read_timeout 300s` je kratší než 600 s. Dlhší beh preruší Nginx, pokiaľ SSE keep-alive pingy (každých 15 s) nevynulujú čítací časovač. Ide o známe riziko, nie o chybu nasadenia.

`NODE_ENV=production` nateraz nepridávaj. Produkčná kontrola vyžaduje vypnutý `BILLING_ENABLED` a nastavený `DATABASE_SCHEMA_SHA256`, inak server nenaštartuje. Je to samostatný krok.

Ak sa API používa z frontendu na Lovable, jeho presná adresa musí byť v `GITHUB_ALLOWED_ORIGINS`. Domény `*.lovable.app` už nie sú povolené automaticky.

Zmena modelu na serveri: `sed -i "s/^MISTRAL_MODEL=.*/MISTRAL_MODEL=mistral-large-latest/" /opt/lov-devil/.env` a pre `MISTRAL_REASONING_EFFORT=low` pridaj riadok alebo uprav existujúci. Vykonať až po ÁNO.

## 3. Nasadenie

Skript mení frontend skôr než API a pri návrate ho neobnoví. Najprv ho preto odlož spolu s konfiguráciou nginx:

```bash
NOVY=<prvých 7 znakov nasadzovaného commitu>
ssh root@2.29.52.59 "
  set -e
  test ! -e /root/lov-dist-pred-$NOVY
  test ! -e /root/lov-nginx-pred-$NOVY
  cp -a /opt/lov-devil/dist /root/lov-dist-pred-$NOVY
  cp -p /etc/nginx/sites-available/lov-devil /root/lov-nginx-pred-$NOVY
  diff -r /opt/lov-devil/dist /root/lov-dist-pred-$NOVY"
cd ../lov-release && ./deploy/vps-redeploy.sh --env production --host root@2.29.52.59
```

Skript nemá predvolený cieľ. Prostredie aj server treba uviesť a musia sedieť s `deploy/env/production.conf`, inak skončí s kódom 2 a nič nezmení. Kľúč servera je pripnutý v `deploy/env/production.known_hosts`. Ak ssh ohlási iný kľúč, zastav a over odtlačok v konzole poskytovateľa (`ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`). Pripnutý kľúč sa mení iba cez PR.

**Staging zatiaľ neexistuje.** `--env staging` sa preto odmietne. Služba `lov-devil-staging` je historické meno na produkčnom serveri, nie izolovaný staging. Budúci staging potrebuje vlastný server, `deploy/env/staging.conf`, `deploy/env/staging.known_hosts` a na serveri súbor `/etc/vorkei/environment` s textom `staging`.

Názov zálohy obsahuje commit, ktorý sa **práve nasadzuje**. V priečinku je teda predošlá verzia. Pevný názov nepoužívaj: ak priečinok už existuje, `cp -a` vloží novú zálohu dovnútra a návrat by obnovil starý frontend. Ak kontrola `test ! -e` zlyhá, zastav a over, čo v priečinku je.

Skript odloží starý obraz ako `lov-devil-api:previous`, zostaví nový obraz na serveri, urobí zálohu DB s overením obnovy, spustí migrácie a až potom vymení API s limitom `--memory 700m`. **Odhad výpadku API je 10 až 60 sekúnd.** Bežiace generácie (až 600 s) sa pri výmene prerušia. Pri neúspešnej kontrole sa predošlá verzia spustí sama.

Pamäť: limit 700 MB je v skripte nastavený. Meranie pamäte API s kontrolou typov v kontajneri nie je vykonané, lokálne nie je Docker. Lokálne sme namerali worker kontroly typov cca 192 MiB RSS a API v kľude 79 MiB. Pred nasadením sa treba pozrieť na `docker stats` počas prvého reálneho zostavenia.

## 4. Kontrola

1. `https://lov.vorkei.com/api/health` vráti 200 a `ok: true`.
2. Registrácia, prihlásenie, odhlásenie a obnova hesla s testovacím účtom.
3. Uloženie projektu, jedno vygenerovanie cez AI a jedna úprava, zostavenie náhľadu.
4. Hlavičky `X-Frame-Options`, `Strict-Transport-Security`, `X-Content-Type-Options` a `Referrer-Policy` na hlavnej stránke.
5. Pätnásť minút sleduj `docker logs -f lov-devil-api` a `docker stats lov-devil-api`.

## 5. Návrat späť

**Skript zlyhá počas výmeny:** predošlé API spustí sám. Frontend vráť ručne:

```bash
rsync -a --delete /root/lov-dist-pred-<commit>/ /opt/lov-devil/dist/
```

**Chyba sa ukáže až neskôr:** API, runner a worker sa vracajú spolu, aby zostali z rovnakého commitu. Najprv runner: nový zastav a premenuj, starému zastavenému vráť meno `lov-sandbox-runner-013-d9b279b56f37`, spusti ho a over `/ready` 200. Naraz beží iba jeden. Potom API z odloženého obrazu:

```bash
ssh root@2.29.52.59 '
  set -e
  docker image inspect lov-devil-api:previous >/dev/null
  docker rename lov-devil-api lov-devil-api-failed
  docker stop lov-devil-api-failed
  docker run -d --name lov-devil-api --restart unless-stopped \
    --network lov-net --network lov-sandbox-control \
    --env-file /opt/lov-devil/.env -e AGENT_JOBS_WORKER=1 \
    -v lov-devil-sessions:/data/sessions -p 127.0.0.1:8788:8787 \
    --memory 700m --pids-limit 256 --cap-drop ALL --security-opt no-new-privileges:true \
    lov-devil-api:previous
  rsync -a --delete /root/lov-dist-pred-<commit>/ /opt/lov-devil/dist/
  sleep 10
  curl -sf http://127.0.0.1:8788/api/health'
```

- Prepínače musia zodpovedať funkcii `start_api` v `deploy/vps-redeploy.sh`. Bez siete `lov-sandbox-control` API nedosiahne na runner a zostavenia zlyhajú.
- Vo všetkých príkazoch návratu je `<commit>` zlyhané nasadenie, od ktorého sa vraciaš. Pred `rsync` over, že priečinok existuje a obsahuje `index.html`, inak by `--delete` zmazal web.
- `previous` ukazuje na verziu, ktorá bežala tesne pred posledným spustením skriptu. Pred nasadením ju označ aj vlastným menom, napr. `lov-devil-api:rollback-<commit>`, a pri návrate použi to.
- Platí pre `1cb0dd8` a novšie, ktoré bežia ako používateľ `node`. Obrazy, ktoré ešte bežali ako root, spúšťaj bez `--cap-drop` a `--security-opt`.
- `.env` a nginx vracaj zo zálohy iba vtedy, ak sa pri nasadení zmenili. Pred načítaním nginx vždy `nginx -t`, je spoločný aj pre ostatné weby.
- Ak je v `.env` nastavený `DATABASE_SCHEMA_SHA256` a medzi verziami pribudli migrácie, použi odtlačok vypočítaný starým obrazom (`migrate.ts --schema-fingerprint`).

**Nevracia sa automaticky:** migrácie 029–031. Iba pridávajú stĺpce, tabuľku a väzbu, stará verzia s nimi funguje. Obnova databázy zo zálohy by zahodila všetko zapísané po zálohe, preto je až poslednou možnosťou.

**Codestral:** `codestral-latest` sa vypne 31. 12. 2026. Návrat na staršiu verziu s týmto modelom po tomto dátume nebude fungovať. Platným cieľom návratu zostáva `mistral-large-latest`.

## 6. Štart runnera po reštarte servera

Runner má restart politiku `no`, sám po reštarte nenabehne. Stará sa o to jednorazová služba `lov-sandbox-runner-boot` (`deploy/ops/`): počká na rootless Docker, overí worker obraz a zhodu revízií, spustí existujúci runner a skontroluje `/ready`. Nič nevytvára ani nemaže. Kontajner ostáva na `no`: `unless-stopped` by na rootless Docker nečakal.

**Stav: na serveri nezavedené.** Zavedenie aj skúšobný reštart servera potrebujú výslovné ÁNO vlastníka. Kým služba nie je zavedená, po každom reštarte servera treba runner spustiť ručne podľa časti „Keď služba zlyhá“.

### Zavedenie

Skript `vps-redeploy.sh` prenesie súbory do `/opt/lov-devil/deploy/ops/`, službu ale neinštaluje.

```bash
ssh root@2.29.52.59 '
  set -e
  cd /opt/lov-devil/deploy/ops
  id -u lov-sandbox        # musí byť 987, inak uprav user@987.service
  install -m 755 lov-sandbox-runner-boot.sh /usr/local/sbin/lov-sandbox-runner-boot
  install -m 644 lov-sandbox-runner-boot.service /etc/systemd/system/
  systemd-analyze verify /etc/systemd/system/lov-sandbox-runner-boot.service
  systemctl daemon-reload
  systemctl start lov-sandbox-runner-boot.service    # pri bežiacom runneri nič nemení
  journalctl -u lov-sandbox-runner-boot.service -n 5 --no-pager
  systemctl enable lov-sandbox-runner-boot.service'
```

V žurnáli musí byť `/ready 200, bez zmeny`. Ak nie je, `enable` nespúšťaj. Po každom nasadení over `systemctl is-enabled lov-sandbox-runner-boot.service`. Ak sa skript v novej verzii zmenil, zopakuj oba príkazy `install` a `daemon-reload`.

### Keď služba zlyhá

`systemctl --failed` ju ukáže a `journalctl -u lov-sandbox-runner-boot.service` povie dôvod. Web a API bežia ďalej, nejdú iba zostavenia.

| Správa | Čo spraviť |
|---|---|
| rootless Docker neodpovedá | over `systemctl status user@987.service`, potom službu spusti znova |
| worker obraz chýba, revízie nesedia | nasaď runner a worker z rovnakého commitu (časť „Zhoda commitu“) |
| beží iný runner | zisti, ktorý je správny. Naraz smie bežať iba jeden |
| `/ready` nie je 200, zvyšné workery > 0 | zostal kontajner po prerušenom zostavení. Vypíš ho príkazom nižšie, zmaž až po kontrole a po ÁNO |

```bash
docker -H unix:///run/user/987/docker.sock ps -a --filter label=lov-devil.sandbox=ws4
systemctl reset-failed lov-sandbox-runner-boot.service
systemctl start lov-sandbox-runner-boot.service
```

Ručný štart bez služby: over, že rootless Docker odpovedá, a až potom `docker start lov-sandbox-runner-013-d9b279b56f37`.

**Reštart samotného rootless Dockera** táto služba nerieši. Vznikne nový socket a bežiaci runner má pripojený starý, preto ho treba reštartovať: `docker restart lov-sandbox-runner-013-d9b279b56f37`.

### Návrat

```bash
ssh root@2.29.52.59 '
  systemctl disable lov-sandbox-runner-boot.service
  rm /etc/systemd/system/lov-sandbox-runner-boot.service /usr/local/sbin/lov-sandbox-runner-boot
  systemctl daemon-reload'
```

Runner, `.env`, siete ani obrazy sa tým nemenia.

## Zhoda commitu API, runnera a workera

API, sandbox runner a sandbox worker musia byť z **rovnakého commitu**. `deploy/vps-redeploy.sh` to overí ako krok 0/7 ešte pred akoukoľvek zmenou: porovná revíziu (label `org.opencontainers.image.revision`) runnera `lov-sandbox-runner-013-d9b279b56f37` a workera, ktorého názov je v jeho `SANDBOX_WORKER_IMAGE`, s `HEAD` nasadzovaného checkoutu. Pri nezhode skript skončí s `STOP` a nič nezmení. Samotný runner a worker sa týmto skriptom nenasadzujú; najprv sa nasadia z CI artefaktu rovnakého commitu:

1. Ručný beh `ci.yml` na `main` vytvorí job `production-images`, ktorý uloží tri obrazy s revíziou commitu a `SHA256SUMS`.
2. Artefakt sa stiahne do prázdneho adresára, overí sa `shasum -a 256 -c SHA256SUMS`.
3. Worker sa nahrá do rootless daemonu (`DOCKER_HOST=unix:///run/user/<uid>/docker.sock`), ktorý runner používa; runner do hlavného daemonu.
4. Runner sa vymení za zastavený kontajner so sieťou, socketom, tokenom a limitmi ako pred ním; starý ponechaj zastavený pre návrat. Naraz beží iba jeden runner. Potom over `/ready` 200.
5. Až potom `deploy/vps-redeploy.sh --env production --host root@2.29.52.59`.

Kontrolu zhody bez nasadenia spustíš s `PARITY_ONLY=1 ./deploy/vps-redeploy.sh --env production --host root@2.29.52.59`.

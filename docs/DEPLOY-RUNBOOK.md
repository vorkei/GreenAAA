# Runbook: nasadenie na produkčný VPS

Stav k 25. 12. 2026. Postup pre `deploy/vps-redeploy.sh`. Hodnoty tajomstiev sem nepatria.

## 1. Pred nasadením

Pokračuj, iba ak platí všetko:

- CI na nasadzovanom commite je zelené (`test`, `postgres`, `sandbox-docker`, `deploy-rehearsal`).
- Na disku servera sú voľné aspoň 3 GB: `df -h /`.
- Posledná záloha je z dnešného dňa a `latest.json` obsahuje `"restore_verified": true`.
- Kópia zálohy je aj mimo servera: `deploy/ops/fetch-backup.py`.
- `lov-devil-api` je `healthy`.

Nasadzuj z čistého checkoutu, nie z pracovného priečinka. Rsync kopíruje aj necommitnuté súbory.

```bash
git worktree add --detach ../lov-release <commit>
cd ../lov-release && npm ci
```

## 2. Zmeny `.env` na serveri

Najprv kópia: `cp -p /opt/lov-devil/.env /root/lov-env-pred-deployom`.

| Premenná | Hodnota | Prečo |
|---|---|---|
| `TRUSTED_PROXIES` | brána siete `lov-net` (zisti príkazom nižšie) | bez nej majú všetci návštevníci spoločný limit prihlásení |
| `RESEND_API_KEY`, `EMAIL_FROM` | dodá vlastník; adresa musí byť na doméne overenej v Resende (`noreply@lov.vorkei.com`) | bez nej sa neposiela overenie e-mailu ani obnova hesla |
| `SHARE_ENABLED` | nenastavovať | zdieľanie zostáva vypnuté |

```bash
docker network inspect lov-net -f '{{range .IPAM.Config}}{{.Gateway}}{{end}}'
```

`NODE_ENV=production` nateraz nepridávaj. Produkčná kontrola vyžaduje vypnutý `BILLING_ENABLED` a nastavený `DATABASE_SCHEMA_SHA256`, inak server nenaštartuje. Je to samostatný krok.

Ak sa API používa z frontendu na Lovable, jeho presná adresa musí byť v `GITHUB_ALLOWED_ORIGINS`. Domény `*.lovable.app` už nie sú povolené automaticky.

## 3. Nasadenie

Skript mení frontend skôr než API a pri návrate ho neobnoví. Najprv ho preto odlož spolu s konfiguráciou nginx:

```bash
ssh root@2.29.52.59 'cp -a /opt/lov-devil/dist /root/lov-dist-pred-deployom && cp -p /etc/nginx/sites-available/lov-devil /root/lov-nginx-pred-deployom'
./deploy/vps-redeploy.sh root@2.29.52.59
```

Skript odloží starý obraz, zostaví nový, urobí zálohu s overením obnovy, spustí migrácie a až potom vymení API. **Odhad výpadku API je 10 až 60 sekúnd.** Pri neúspešnej kontrole čaká nová verzia najmenej minútu, potom sa vráti predošlá.

## 4. Kontrola

1. `https://lov.vorkei.com/api/health` vráti 200 a `ok: true`.
2. Registrácia, prihlásenie, odhlásenie a obnova hesla s testovacím účtom.
3. Uloženie projektu, jedno vygenerovanie cez AI a zostavenie náhľadu.
4. Hlavičky `X-Frame-Options`, `Strict-Transport-Security`, `X-Content-Type-Options` a `Referrer-Policy` na hlavnej stránke.
5. Pätnásť minút sleduj `docker logs -f lov-devil-api`.

## 5. Návrat späť

**Skript zlyhá počas výmeny:** predošlé API spustí sám. Frontend vráť ručne:

```bash
rsync -a --delete /root/lov-dist-pred-deployom/ /opt/lov-devil/dist/
```

**Chyba sa ukáže až neskôr:** starý obraz zostáva ako `lov-devil-api:previous`. Zastav a premenuj nový kontajner a spusti starý obraz s parametrami `start_api` zo skriptu, ale **bez** prepínačov `--cap-drop` a `--security-opt`, ak starý obraz beží ako root. Použi pôvodné `.env`. Vráť aj frontend a prípadne nginx (`nginx -t` pred reloadom).

**Nevracia sa automaticky:** migrácie 029–031. Iba pridávajú stĺpce, tabuľku a väzbu, stará verzia s nimi funguje. Obnova databázy zo zálohy by zahodila všetko zapísané po zálohe, preto je až poslednou možnosťou.

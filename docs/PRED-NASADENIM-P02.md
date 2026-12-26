# Príprava nasadenia P02 (26. 12. 2026)

Termín: nasadiť do **29. 12. 2026**, Codestral sa vypína 31. 12. Nič sa nenasadilo, na server sa nepripájalo, `.env*` sa nečítali, platené AI sa nevolalo.

## Čo je overené lokálne

| Kontrola | Stav | Dôkaz |
|---|---|---|
| Docker obraz sa zostaví | **PASS** | `docker build -f deploy/Dockerfile .` → obraz 523 MB |
| Štart s poistkou | **PASS** | s `BIND=0.0.0.0` bez `AUTH_ENABLED` server odmietol štart (`server/production.ts:93`), poistka funguje |
| Health pri limite 700 MB | **PASS** | `--memory 700m --pids-limit 256`, `/api/health` → `{"ok":true,"ai":"mock-mistral",...}` |
| Pamäť API v kľude | **PASS** | `docker stats` → 162 MiB / 700 MiB |
| Pamäť pri 8 zaradených kontrolách typov | **PASS** | `memory.peak` = 360 747 008 B (344 MiB), `OOMKilled=false` |
| Worker kontroly typov | **PASS** | 216 až 243 MiB RSS na fixtures `tests/fixtures/generated/*` (strop 384 MB heap) |

Obmedzenia merania: `MOCK_AI=1`, bez PostgreSQL, 12-súborový projekt, jeden používateľ. Číslo je dolný odhad, nie záruka pre záťaž.

## Čo agent nemôže (BLOCKED)

| Krok | Prečo |
|---|---|
| Čítanie `.env` na serveri, `docker stats` na VPS | **BLOCKED**: bez SSH a bez výslovného ÁNO |
| Nasadenie, zmena `MISTRAL_MODEL` | **BLOCKED**: iba po ÁNO v danom okne |
| Skutočné vygenerovanie a úprava na produkcii | **BLOCKED**: platené AI iba po ÁNO |

## Postup pre teba (na tvojom PC)

### Krok 1: kontrola stavu servera (iba čítanie, nič nemení, kľúče nevypíše)
```bash
ssh root@2.29.52.59 "grep -E '^(MISTRAL_MODEL|AI_DEFAULT_MODEL|AI_FALLBACK_MODELS|AI_SMART_ROUTER|MISTRAL_REASONING_EFFORT)=' /opt/lov-devil/.env; echo -n 'Mistral agent nastaveny: '; grep -c '^MISTRAL_AGENT_ID=.' /opt/lov-devil/.env; df -h / | tail -1; free -m | sed -n 2p; docker stats --no-stream lov-devil-api"
```
Ak je voľné miesto pod 2 GiB, najprv to vyrieš (obraz 523 MB plus zostavenie a záloha). Výstup mi vlož do okna.

### Krok 2: prompt na nasadenie (nové okno, po splnení kroku 1)
```text
Pracuj podľa AGENTS.md. ÁNO: nasaď P02 na produkciu podľa docs/DEPLOY-RUNBOOK.md a docs/PRED-NASADENIM-P02.md.
Postup: 1) odlož dist, nginx a .env do /root/*-pred-deployom, 2) ./deploy/vps-redeploy.sh root@2.29.52.59,
3) zmeň MISTRAL_MODEL=mistral-large-latest a MISTRAL_REASONING_EFFORT=low v /opt/lov-devil/.env a kontajner znovu vytvor (nie iba reštartuj),
4) kontrola z runbooku (časť 4), 15 minút docker stats a logy.
Kľúče nevypisuj. Pri zlyhaní okamžite návrat podľa časti 5 a hlás. Povolená je jedna generácia a jedna úprava s testovacím účtom (ÁNO na tieto platené volania).
Report: PASS/FAIL/BLOCKED/NOT TESTED s príkazom a výstupom.
```

### Krok 3: po nasadení
Pošli mi report. Potom: `Vykonaj P03 z docs/MASTER-BACKLOG.md` v novom okne.

## Prompt na lokálne meranie reálnej záťaže (voliteľný, na tvojom PC s Dockerom a PostgreSQL)
```text
Pracuj podľa AGENTS.md. Zmeraj pamäť API pri reálnejšej záťaži: zostav deploy/Dockerfile, spusti s --memory 700m a lokálnym PostgreSQL, MOCK_AI=1,
pošli 5 súbežných POST /api/agent/generate a súčasne 3 exporty ZIP, sleduj `docker stats` a /sys/fs/cgroup/memory.peak.
Výsledok zapíš do docs/PRED-NASADENIM-P02.md. Žiadne platené AI.
```

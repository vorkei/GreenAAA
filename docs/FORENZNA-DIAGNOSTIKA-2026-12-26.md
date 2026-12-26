# Forenzná diagnostika projektu (26. 12. 2026)

Základ: `main` na `9782936` (PR #6), vetva `docs/forenzna-diagnostika-2026-12-26`. Prostredie: Linux, Node z devcontainera, `npm ci`. Nič sa nenasadzovalo, nevolalo sa platené AI, `.env*` sa nečítali.

## Výsledky bránky

| Kontrola | Stav | Príkaz a výstup |
|---|---|---|
| Typy | **PASS** | `npm run typecheck` → `tsc --noEmit`, exit 0 |
| Build | **PASS** | `npm run build` → `✓ built in 3.47s` (varovanie: chunk > 500 kB) |
| Testy | **FAIL** | `npm test` → `1 failed \| 1936 passed \| 237 skipped`, 164 súborov prešlo, 1 zlyhal, 8 preskočených |
| Lint | **FAIL** | `npm run lint` → `10 problems (4 errors, 6 warnings)` |
| Statická diagnostika | **WARN** | `npm run diagnose -- --only config,hygiene,imports,deps`: config PASS (95 JSON), imports PASS (35 balíkov), hygiene WARN (1 TODO), deps FAIL (audit) |
| Audit produkcie | **PASS** | `npm audit --omit=dev` → `found 0 vulnerabilities` |
| Playwright 390/1280 px | **NOT TESTED** | nespúšťané, dokumentačná zmena bez UI |
| Mobil (`apps/mobile`) | **NOT TESTED** | typecheck/testy mobilu sa nespúšťali |
| Produkcia `lov.vorkei.com` | **NOT TESTED** | bez výslovného ÁNO sa nič nevolalo |

## Nálezy

### N1. Zlyhaný test `tests/integration/zipCleanBuild.test.ts` (FAIL)
`ZIP Clean-Room NPM Build > should run npm install and npm run build in clean directory` vypršal po 300 000 ms (`Test timed out`). Test robí skutočné `npm install` a `npm run build` rozbaleného ZIPu. Sieť je dostupná (`npm view react version` → `19.3.1`), takže príčina je pomalá inštalácia v tomto prostredí alebo skutočný zásek. **Nie je rozlíšené**, preto sa test neoslabuje ani nepreskakuje. Komentár v teste „Skip by default“ nezodpovedá kódu (test beží vždy). Ďalší krok: spustiť izolovane s `--reporter verbose` a zmerať čas `npm install` v dočasnom priečinku.

### N2. Lint: 4 chyby (FAIL)
- `server/agent/verify-worker.mjs` 12:1, 13:27, 75:1: `'process' is not defined` (`no-undef`). Súbor `.mjs` nemá v `eslint.config.js` nastavené Node globály.
- `tests/unit/server/live-generation-budget.test.ts` 43:18: `require-yield` (generátor bez `yield`).
- Varovania: nepoužité premenné vo fixtures `tests/fixtures/generated/B2-medium-2/**` (`PomodoroStatus`) a `tests/unit/server/verify-gate.test.ts` 27:35 (`after`).
- CI (`.github/workflows/ci.yml`) lint koreňa nespúšťa, preto chyby prešli. `mobile.yml` lint spúšťa iba pre mobil.

### N3. Zraniteľnosti vývojových závislostí (WARN)
`npm audit`: 2 high, 1 moderate, všetko iba dev stromy. `parse5` 7.0.0–8.1.0 (cez `jsdom@25.0.1`, GHSA-wp8c-jm64-5g84) a `semver` 6.0.0–6.3.1 (GHSA-rfgr-cjwv-66j6). Produkcia čistá. Oprava vyžaduje zmenu závislostí (`npm audit fix --force` mení `jsdom`), preto nebola urobená v tomto PR.

### N4. Zastaraná dokumentácia (opravené v tomto PR)
- `README.md` mal názov „LOV-DEVIL BUILDER 2026“ a strom repa bez `apps/`, `shared/`, `scripts/`, `deploy/`. Opravené: značka VORKEI (interné názvy ostávajú), správny strom, odkazy na stav a diagnostiku.
- README citoval historické merania (1 076/181 testov, VPS 91 % disku z 19:07 UTC) ako „nové lokálne brány“. Presunuté do sekcie historických dôkazov, aktuálne čísla sú v tomto dokumente.
- `docs/STAV.md` neobsahoval výsledky bránky. Doplnené.

### N5. Nezhody odkazov v starších dokumentoch (NEOPRAVENÉ, iba zaznamenané)
Spätné odkazy v `docs/` na neexistujúce cesty (overené skriptom nad všetkými `docs/**/*.md`): `src/brand.ts`, `src/App.tsx`, `src/index.css`, `src/lib/vfs.ts`, `src/lib/diff.ts`, `src/services/templates/`, `deploy/test-projects-native.py`, `deploy/archive/`, `server/routes/github.ts`, `tests/e2e/runtime-suite.spec.ts`, `tests/unit/server/sandboxDocker.test.ts`, `server/agent/schemas`, `server/security/secrets`, `docs/deploy-2026-12-25`. Ide o historické WS dokumenty (`WS-*.md`, `MIGRATION-CONTRACT.md`, `BACKLOG*.md`), ktoré popisujú stav pred presunom štruktúry. Nemenili sa, aby sa nestratil historický kontext; ďalší krok je označiť ich hlavičkou „historické“ alebo ich zosúladiť.

### N6. Čo je v poriadku
- Žiadny verzovaný `.env*` (`git ls-files | grep ^\.env` prázdne), hygiena bez zapísaných tajomstiev, `.only`, `debugger` a konfliktných markerov.
- 0 chýbajúcich a 0 nepoužitých balíkov oproti `package.json`.
- Markdown odkazy `](…)` v `README.md`, `apps/mobile/README.md` a `docs/` ukazujú na existujúce súbory.

## Čo nie je overené
Produkčný stav a nasadenie, `npm run test:e2e` a chaos sady, Playwright na 390/1280 px, mobil, testy vyžadujúce PostgreSQL/Docker (237 preskočených), živé AI volania.

## Ďalšie kroky
1. Vysvetliť N1 (izolovaný beh, čas `npm install`).
2. Opraviť N2 (globály pre `.mjs`, `require-yield`) v samostatnom PR so skutočným zlyhávajúcim lintom a pridať `npm run lint` do `ci.yml`.
3. Rozhodnúť o N3 (aktualizácia `jsdom`) v samostatnom PR.
4. Označiť historické dokumenty (N5).

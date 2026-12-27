# [MISTRAL] feat/p05-fixtures

Základ: `317cddefc1aabc92c1af759636fb3918b9fa9912`. Worktree: `../mistral-p05`.

## Aktuálny stav po dávke 3

Hotovo a overené: 12/40 fixture — `edit-1` až `edit-10`, `repair-1`, `repair-2`. Commity dávok: `0eaec20644fbd10577f556c681e23b478599827c`, `4d59f9bb71ef50039d3f904fab6ea9cd812211a4`. Generátor, SHA-256 manifesty, validátor, build/browser runnery, mock/recorded/live guard, metriky a privacy testy sú vytvorené. PR zatiaľ nie je otvorený.

| Kontrola | Stav | Príkaz a výstup |
|---|---|---|
| Statická kontrola | PASS | `tsx tools/evals/check-fixtures.ts --allow-partial` → `fixtures=12 expected=40 failures=0 missing=28` |
| Build dávky 3 | PASS | `build-fixture.ts --case=edit-7` až `edit-10` → každý `typecheck=PASS build=PASS` |
| Browser dávky 3 | PASS | `run-browser-checks.ts --case=edit-7` až `edit-10` → nové checky FAIL očakávane, regresie PASS; všetky `expectationFailures=0` |
| Build dávky 2 | PASS | `edit-3` až `edit-6` → každý `typecheck=PASS build=PASS` |
| Browser dávky 2 | PASS | `edit-3` až `edit-6` → negative controls a regresie sedeli; `expectationFailures=0` |
| Build/browser dávky 1 | PASS | EDIT PASS; `repair-1` projekt `build=FAIL expected=FAIL` s `Could not resolve "../hooks"`; `repair-2` PASS; repair reference a všetky browser očakávania PASS |
| Unit testy | PASS | `vitest run tests/unit/evals` → 2 files, 4 tests passed |
| Typecheck | PASS | `npm run typecheck` → exit 0; strict typecheck všetkých `tools/evals` po dávke 3 → exit 0 |
| Lint | PASS | `eslint tools/evals tests/unit/evals eslint.config.js` → exit 0 po dávke 3 |
| Live guard | PASS | `run-evals.ts --mode=live` → `BLOCKED live mode is forbidden; no network call was made`, exit 1 |
| Mock no-op | PASS (meranie) | opakovaný `run-evals.ts --mode=mock --case=edit-1` → no-op `FAIL`, `failedCases=1`, `notTestedCases=0`; nie je to meranie kvality AI |

Playwright download je na macOS 13 odmietnutý; testy používajú systémový Chrome. Prvý mock pokus mal child Chrome launch timeout a zostáva v samostatnom JSON ako `NOT TESTED`; priamy runner a opakovaný mock potom prešli.

## Zlyhalo / BLOCKED / NOT TESTED

- Zostáva 28/40 fixture; ich build a browser matrix je `NOT TESTED`.
- Plný `npm test`, celorepo build a finálny lint sú zatiaľ `NOT TESTED`.
- Žiadny merge, deploy, SSH, platená AI ani zmena zakázaných súborov.

## Ďalší krok

Dávka 4: `edit-11` až `edit-14`; zopakovať statickú kontrolu, build, browser a lint, aktualizovať report a commitnúť/pushnuť. Po 40/40 spustiť plný validátor a povolený jediný celý `npm test`, potom otvoriť PR `P05: 40 testovacích appiek a merací nástroj`.

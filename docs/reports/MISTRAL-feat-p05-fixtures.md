# [MISTRAL] feat/p05-fixtures

Základ: `317cddefc1aabc92c1af759636fb3918b9fa9912`. Worktree: `../mistral-p05`.

## Stav po dávke 1

Hotovo: `edit-1`, `edit-2`, `repair-1`, `repair-2`; spoločný generátor, SHA-256 manifesty, `check-fixtures.ts`, `build-fixture.ts`, Playwright runner a checky, `run-evals.ts` (mock/recorded/live guard), metriky a privacy testy. Vytvorené projekty majú 12–13 súborov. Zatiaľ nie je otvorený PR; chýba 36 fixture.

| Kontrola | Stav | Príkaz a výstup |
|---|---|---|
| Statická kontrola dávky | PASS | `tsx tools/evals/check-fixtures.ts --allow-partial` → `fixtures=4 expected=40 failures=0 missing=36` |
| Build EDIT | PASS | `tsx tools/evals/build-fixture.ts --case=edit-1` a `--case=edit-2` → `typecheck=PASS build=PASS` |
| Build REPAIR projekt | PASS | `repair-1` → `typecheck=PASS build=FAIL expected=FAIL` s `Could not resolve "../hooks"`; `repair-2` → `build=PASS` |
| Build REPAIR reference | PASS | `tsx tools/evals/build-fixture.ts --case=repair-1 --reference` a `repair-2 --reference` → obe `reference: typecheck=PASS build=PASS` |
| Browser EDIT | PASS | `tsx tools/evals/run-browser-checks.ts --case=edit-1` a `edit-2` → nové checky `actual=FAIL expected=FAIL`, regresie `actual=PASS expected=PASS` |
| Browser REPAIR | PASS | `repair-1 --reference` a `repair-2 --reference` → projekt má očakávané FAIL, reference všetky PASS; `expectationFailures=0` |
| Unit testy | PASS | `vitest run tests/unit/evals` → 2 files, 4 tests passed |
| Typecheck | PASS | `npm run typecheck` → exit 0; strict typecheck `tools/evals/*.ts tools/evals/browser-checks/*.ts` → exit 0 |
| Lint | PASS | `eslint tools/evals tests/unit/evals eslint.config.js` → exit 0 |
| Live režim | PASS (guard) | `tsx tools/evals/run-evals.ts --mode=live` → `BLOCKED live mode is forbidden; no network call was made`, exit 1 |
| Mock no-op | PASS (meranie) | druhý beh `run-evals.ts --mode=mock --case=edit-1` → no-op `FAIL`, `failedCases=1`, `notTestedCases=0`; nie je to meranie kvality AI |

Poznámka: prvý mock pokus mal child Chrome launch timeout a je v samostatnom reporte označený `NOT TESTED`; priamy runner aj opakovaný mock potom bežali cez systémový Chrome. Playwright download je na macOS 13 touto verziou odmietnutý (`does not support chromium on mac13`), preto sa používa `/Applications/Google Chrome.app`.

## Zlyhalo / BLOCKED

- Plných 40 fixture a celý browser/build matrix: `NOT TESTED`, zatiaľ vytvorené 4/40.
- Plný `npm test`, celorepo build a finálny lint: `NOT TESTED` v tejto dávke.
- Žiadny merge, deploy, SSH, platená AI ani zmena zakázaných súborov.

## Ďalší krok

Dávky 2–10 po 4 appky; po každej zopakovať statickú kontrolu, build a browser checky, aktualizovať tento report a commitnúť/pushnuť `feat/p05-fixtures`. Po 40/40 spustiť plný validátor, vlastné testy, typecheck, lint a povolený jediný celý `npm test`, potom otvoriť PR `P05: 40 testovacích appiek a merací nástroj`.

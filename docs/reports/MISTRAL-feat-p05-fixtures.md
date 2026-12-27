# [MISTRAL] feat/p05-fixtures

Základ: `317cddefc1aabc92c1af759636fb3918b9fa9912`. Worktree: `../mistral-p05`.

## Aktuálny stav po dávke 2

Hotovo a overené: 8/40 fixture — `edit-1` až `edit-6`, `repair-1`, `repair-2`. Dávka 1 je commit `0eaec20644fbd10577f556c681e23b478599827c`. Spoločný generátor, SHA-256 manifesty, statický validátor, build runner, Playwright runner/checky, mock/recorded/live guard, metriky a privacy testy sú vytvorené. PR zatiaľ nie je otvorený.

| Kontrola | Stav | Príkaz a výstup |
|---|---|---|
| Statická kontrola | PASS | `tsx tools/evals/check-fixtures.ts --allow-partial` → `fixtures=8 expected=40 failures=0 missing=32` |
| Build dávky 2 | PASS | `tsx tools/evals/build-fixture.ts --case=edit-3` až `edit-6` → každý `typecheck=PASS build=PASS` |
| Browser dávky 2 | PASS | `tsx tools/evals/run-browser-checks.ts --case=edit-3` až `edit-6` → nové checky `actual=FAIL expected=FAIL`, regresie `actual=PASS expected=PASS`; všetky `expectationFailures=0` |
| Build dávky 1 | PASS | EDIT `edit-1/edit-2` PASS; `repair-1` projekt `build=FAIL expected=FAIL` s `Could not resolve "../hooks"`; `repair-2` PASS; obe reference PASS |
| Browser dávky 1 | PASS | EDIT negative controls a regresie sedeli; REPAIR projekt/reference sedeli; `expectationFailures=0` |
| Unit testy | PASS | `vitest run tests/unit/evals` → 2 files, 4 tests passed |
| Typecheck | PASS | `npm run typecheck` → exit 0; strict typecheck všetkých `tools/evals` po dávke 2 → exit 0 |
| Lint | PASS | `eslint tools/evals tests/unit/evals eslint.config.js` → exit 0 po dávke 2 |
| Live guard | PASS | `run-evals.ts --mode=live` → `BLOCKED live mode is forbidden; no network call was made`, exit 1 |
| Mock no-op | PASS (meranie) | opakovaný `run-evals.ts --mode=mock --case=edit-1` → no-op `FAIL`, `failedCases=1`, `notTestedCases=0`; nie je to meranie kvality AI |

Playwright download je na macOS 13 odmietnutý (`does not support chromium on mac13`); testy používajú systémový `/Applications/Google Chrome.app`. Prvý mock pokus mal child Chrome launch timeout a zostáva v samostatnom JSON ako `NOT TESTED`; priamy runner a opakovaný mock potom prešli.

## Zlyhalo / BLOCKED / NOT TESTED

- Zostáva 32/40 fixture; ich build a browser matrix je `NOT TESTED`.
- Plný `npm test`, celorepo build a finálny lint sú zatiaľ `NOT TESTED`.
- Žiadny merge, deploy, SSH, platená AI ani zmena zakázaných súborov.

## Ďalší krok

Dávka 3: `edit-7` až `edit-10`; zopakovať statickú kontrolu, build, browser a lint, aktualizovať report a commitnúť/pushnuť. Po 40/40 spustiť plný validátor a povolený jediný celý `npm test`, potom otvoriť PR `P05: 40 testovacích appiek a merací nástroj`.

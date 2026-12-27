# [MISTRAL] feat/p05-fixtures

Základ `317cddefc1aabc92c1af759636fb3918b9fa9912`; worktree `../mistral-p05`.

## Hotovo po dávke 5

Overených je 20/40 fixture: `edit-1` až `edit-18`, `repair-1`, `repair-2`. Commity dávok 1–4: `0eaec20644fbd10577f556c681e23b478599827c`, `4d59f9bb71ef50039d3f904fab6ea9cd812211a4`, `de31c49181f36eba8c20d460860446977ab358d0`, `f2e02d2e4c3a7d2d7cea7d1dc7c46a4bd05a3a76`. Nástroje, manifesty, build/browser runnery, metriky a privacy guard sú vytvorené. PR zatiaľ nie je otvorený.

| Kontrola | Stav | Dôkaz |
|---|---|---|
| Statika | PASS | `tsx tools/evals/check-fixtures.ts --allow-partial` → `fixtures=20 expected=40 failures=0 missing=20` |
| Build dávky 5 | PASS | `build-fixture.ts --case=edit-15` až `edit-18` → všetky `typecheck=PASS build=PASS` |
| Browser dávky 5 | PASS | `run-browser-checks.ts --case=edit-15` až `edit-18` → nové funkcie FAIL očakávane, regresie PASS; všetky `expectationFailures=0` |
| Dávky 1–4 | PASS | Build/browser dôkazy sú v predchádzajúcich commitoch; repair-1 projekt FAIL očakávane, reference PASS |
| Unit | PASS | `vitest run tests/unit/evals` → 2 files, 4 tests passed |
| Typecheck | PASS | `npm run typecheck` exit 0; strict typecheck `tools/evals` po dávke 5 exit 0 |
| Lint | PASS | `eslint tools/evals tests/unit/evals eslint.config.js` exit 0 po dávke 5 |
| Live guard | PASS | `run-evals.ts --mode=live` → `BLOCKED ... no network call was made`, exit 1 |
| Mock no-op | PASS (meranie) | opakovaný beh edit-1 → no-op `FAIL`, `failedCases=1`, `notTestedCases=0`; nie je to AI quality score |

Browser beží cez systémový Chrome; Playwright download na macOS 13 je odmietnutý. Prvý mock child-launch timeout zostáva v samostatnom JSON ako `NOT TESTED`; opakovaný mock a priame browser behy prešli.

## Zlyhalo / BLOCKED / NOT TESTED

- Zostáva 20/40 fixture; ich build/browser matrix je `NOT TESTED`.
- Plný `npm test`, celorepo build a finálny lint: `NOT TESTED`.
- Bez merge, deploy, SSH, platenej AI a zmien zakázaných súborov.

## Ďalší krok

Dávka 6: `edit-19` až `edit-22`; statika, build, browser, lint, report, commit a push. Po 40/40 plný validátor a jediný povolený celý `npm test`, potom PR `P05: 40 testovacích appiek a merací nástroj`.

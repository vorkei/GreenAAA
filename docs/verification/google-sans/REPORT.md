# Overenie self-hostovaných písiem Google Sans

## Pôvodné červené testy pred implementáciou

- FAIL — `npx vitest run tests/unit/fonts.test.ts --reporter=verbose` — výstup: `6 failed / 6`; chýbali balíky 6.0.1, štyri `@font-face` bloky, tokeny, preload, licencie a remeasure editora.
- FAIL — `npx playwright test -c tests/e2e/playwright.config.ts tests/e2e/fonts.spec.ts --grep 'self-hosted font contract' --reporter=line` — výstup: `1 failed`; `expect(loaded.sans).toBeGreaterThan(0)` dostalo `0`.

## Finálne lokálne overenie

- PASS — `npm run typecheck` — exit 0, `tsc --noEmit` bez chýb.
- PASS — `npm run lint` — exit 0, 0 errors; jeden existujúci warning `tests/unit/server/verify-gate.test.ts:41:35` (`after` is defined but never used).
- PASS — `npm test` — výstup: `Test Files 202 passed | 8 skipped (210)`; `Tests 2340 passed | 237 skipped (2577)`; duration `221.81s`.
- PASS — `npm run build` — exit 0; `354 modules transformed`, `built in 3.76s`; emitované sú iba štyri WOFF2 rezy latin/latin-ext s celkovou veľkosťou 114 232 B. Obe OFL licencie prevzaté z balíkov sú v `dist/licenses/`.
- PASS — `npx playwright test -c tests/e2e/playwright.config.ts tests/e2e/home-buttons.spec.ts tests/e2e/responsive.spec.ts tests/e2e/account-menu.spec.ts tests/e2e/share-button.spec.ts tests/e2e/share-isolation.spec.ts tests/e2e/share-qr.spec.ts tests/e2e/share-smoke.spec.ts --reporter=line` — výstup: `40 passed (44.4s)`.
- PASS — `npm run test:e2e -- --reporter=line` na finálnom kóde — výstup: `201 passed (4.7m)`.
- PASS — `tests/e2e/fonts.spec.ts` v Chromium — `document.fonts` načíta Google Sans aj Google Sans Code; nadpis, tlačidlo, pole a CodeMirror používajú správne rodiny; CDP potvrdilo slovenský text `áäčďéíĺľňóôŕšťúýž` z custom Google Sans; `←→↗✓⌘` používajú necustom systémový fallback; všetky WOFF2 odpovede sú same-origin a žiadny request nešiel na `fonts.googleapis.com` ani `fonts.gstatic.com`.
- PASS — `FONT_SCREENSHOT_PHASE=before npx playwright test -c tests/e2e/playwright.config.ts tests/e2e/fonts.spec.ts --grep 'font visual capture' --reporter=line` — výstup: `2 passed (12.1s)`.
- PASS — `FONT_SCREENSHOT_PHASE=after npx playwright test -c tests/e2e/playwright.config.ts tests/e2e/fonts.spec.ts --grep 'font visual capture' --reporter=line` — výstup: `2 passed (10.8s)`; finálny full Playwright snímky `after` zopakoval.
- PASS — vizuálna kontrola `comparison-390.png` a `comparison-1280.png` plus jednotlivých PNG — prihlásenie, úvod, pracovná plocha, editor kódu a Nastavenia nemajú nové orezanie, pretečenie, rozbité diakritické znamienka ani rozložené ovládanie; viditeľné sú iba zmeny metrík písma.
- PASS — `node scripts/measure-font-budget.mjs --output docs/verification/google-sans/budget-after.json` — pred `447345 B`, po `503659 B`, rozdiel `56314 B` (`54.994 KiB`), fonty `55700 B`, `within130k: true`. Na meranej prihlasovacej stránke sa načítali iba latin a latin-ext Google Sans.

## Externé prostredia

- NOT TESTED — lokálne integračné testy vyžadujúce skutočný PostgreSQL alebo Docker; `npm test` ich označilo ako 237 skipped. Výsledky požadovaného manuálneho CI sa evidujú na issue #15.
- NOT TESTED — fyzické zariadenia, skutoční externí poskytovatelia, platené AI volania a produkčné nasadenie; táto zmena ich nepoužíva a nasadenie nebolo súčasťou úlohy.

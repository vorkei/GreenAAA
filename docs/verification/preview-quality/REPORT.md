# Issue #48 — kontrola kvality náhľadu

## Diagnostika a rozsah

- Existujúci `previewCheck.ts` už meria prázdnu stránku, overflow, zakryté a nedostupné prvky v 9 šírkach od 360 do 1280 px. `PreviewCheckNotice` je iba neblokujúce upozornenie a pri `pendingReview` sa nespustí.
- Nová brána preto recykluje túto sondu. Pred `Použiť zmeny` skontroluje presne kandidátske súbory z `resolveStagedRun`; Instant Draft čaká na výsledok pred snapshotom a správou „Hotovo“.
- `runtime` zachytí neošetrenú chybu a odmietnutie promise. `load` zachytí zlyhanie hlavného obsahu. Voliteľný zlyhaný script pri viditeľnom funkčnom obsahu appku neblokuje.
- `not-tested` (timeout, cancellation, sieť alebo neplatná odpoveď) zaloguje rezervu a neblokuje funkčnú appku. Iba `issues` zastaví schválenie/uloženie.
- Serverový `done` protokol a durable job state sa nemenia. Brána je v prehliadači používateľa pred používateľským schválením a pred Instant Draft success správou. Žiadne platené AI volanie.

## RED dôkazy pred implementáciou

- FAIL — `npx vitest run tests/unit/preview-check.test.ts tests/unit/preview-repair-prompt.test.ts tests/unit/preview-quality-gate.test.ts --reporter=verbose` — výstup: `7 failed | 14 passed (21)`. Chýbali `runtime/load`, repair texty a všetky tri Instant Draft integrácie.
- FAIL — `npx playwright test -c tests/e2e/playwright.config.ts tests/e2e/preview-check.spec.ts tests/e2e/preview-quality-gate.spec.ts --reporter=line` — výstup: `5 failed, 15 passed (47.6s)`. Funkčný kontrolný kandidát prešiel; chybné kandidáty sa nesprávne schválili a runtime/load nálezy chýbali.
- FAIL — `npx playwright test -c tests/e2e/playwright.config.ts tests/e2e/preview-quality-gate.spec.ts --grep 'všetky Instant Draft' --reporter=line` — výstup: `1 failed`; SaaS mal overflow na 360–480 a 768 px, Kanban na 360–430 px, Settings na 360–375 px a Dashboard na 360–400 px.

## GREEN dôkazy

- PASS — rovnaký unit príkaz ako v RED — výstup: `3 passed test files; 21 passed (21)`; `npm run typecheck` zároveň exit 0.
- PASS — rovnaký pôvodný Playwright príkaz ako v RED — výstup: `20 passed (45.2s)`.
- PASS — `npx playwright test -c tests/e2e/playwright.config.ts tests/e2e/preview-quality-gate.spec.ts --grep 'všetky Instant Draft' --reporter=line` po responsívnej oprave — výstup: `1 passed (12.8s)`; všetky štyri varianty vrátia `{ status: 'ok', issues: [] }`.
- PASS — `npm test` — výstup: `Test Files 202 passed | 8 skipped (210)`; `Tests 2340 passed | 237 skipped (2577)`; duration `222.13s`.
- PASS — `npm run test:e2e -- --reporter=line` na finálnom kóde — výstup: `217 passed (5.2m)`.
- PASS — `npm run typecheck` — exit 0 bez chýb.
- PASS — `npm run lint` — exit 0, 0 errors; jeden predexistujúci warning `tests/unit/server/verify-gate.test.ts:41:35`.
- PASS — `npm run build` — exit 0; `355 modules transformed`, `built in 3.62s`.
- PASS — `npm run templates:verify` — výstup: `Verified 24 complete project builds.`
- PASS — nové Playwright fixtures assertujú nulové POST volania na AI/agent/jobs/autofix endpointy. React build používa iba lokálny `/api/sandbox/build`.

## Časová réžia

- PASS — `tests/e2e/preview-quality-gate.spec.ts › odmeria réžiu piatich kontrol funkčného kandidáta` — 5 behov statického kandidáta cez všetkých 9 šírok: min `741.6 ms`, medián `751.7 ms`, max `764.2 ms`. Detaily: `overhead.json`.
- PASS — `tests/e2e/preview-quality-gate.spec.ts › odmeria skutočný React build a kontrolu pri 390 a 1280 px` — skutočný lokálny sandbox build + kontrola dvoch šírok: `338.3 ms`, `status: ok`, 0 nálezov. Detaily: `overhead-react.json`.
- Merania sú z lokálneho Chromium a merajú samotný `checkGeneratedFiles`; nie sú to merania fyzického zariadenia ani produkčného servera.

## Screenshoty a vizuálna kontrola

- PASS — `chybny-390.png` a `chybny-1280.png` — fixed hlavička viditeľne oreže hornú časť nadpisu „Objednávky“; hlavné tlačidlo zostane pod ňou viditeľné.
- PASS — `funkcny-390.png` a `funkcny-1280.png` — hlavička, nadpis a hlavné tlačidlo sú čitateľné, bez orezania a prekrytia; prázdny priestor pod obsahom je zámerný.
- PASS — existujúce testy naďalej akceptujú otvorený dialóg, vlastný horizontálny scroll tabuľky, skryté prvky, zaoblené ikony, zalomené odkazy a disabled tlačidlo ako zámerný dizajn.

## Zmenené súbory

- Production: `src/features/workspace/ReviewPanel.tsx`, `previewCheck.ts`, nový `previewQuality.ts`, `src/stores/useAppStore.ts`, `src/lib/templates/index.ts`.
- Testy: `tests/e2e/m2-ai.spec.ts`, `preview-check.spec.ts`, nový `preview-quality-gate.spec.ts`; `tests/unit/patch-review.test.tsx`, `preview-check.test.ts`, `preview-repair-prompt.test.ts`, nový `preview-quality-gate.test.ts`.
- Artefakty: tento report, 4 PNG screenshoty a 2 JSON merania v `docs/verification/preview-quality/`.
- Žiadna zmena v `server/`, `apps/mobile/`, FYZIO alebo Booking.

## Hranice a neoverené

- NOT TESTED — Safari, Firefox, fyzický iPhone/Android, produkčné nasadenie a platené AI volania.
- NOT TESTED — kontrola je pre úvodnú obrazovku; neskoršie interakcie a všetky routes nie sú kompletne pokryté. Existujúci runtime boundary zostáva pre chyby po schválení.
- NOT TESTED — generická sonda nevie spoľahlivo rozlíšiť kritický a voliteľný externý script, ak appka súčasne zobrazí funkčný fallback obsah. Taký voliteľný výpadok sa neblokuje; hlavný obsah bez vykreslenia sa blokuje ako `load`.
- NOT TESTED — lokálne PostgreSQL/Docker integračné testy zostali medzi 237 skipped; manuálne CI sa odovzdá podľa výsledku `workflow_dispatch`.

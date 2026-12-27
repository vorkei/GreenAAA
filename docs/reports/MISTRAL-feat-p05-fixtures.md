# [MISTRAL] feat/p05-fixtures

Základ `317cddefc1aabc92c1af759636fb3918b9fa9912`; worktree `../mistral-p05`. Predchádzajúce push: `36e2daba8aac6a0a00ca1c529c9886824be189a2` (WIP) a `8072ad17210d18f5b00d67a85fecbb89de598d68` (vzor). SHA tejto dávky bude v git log a v zápise na #15.

## Výsledok: spoločná knižnica, vzor edit-1/9/14 a dávka edit-2…5 PASS

**Spoľahlivo namerané je zatiaľ 7/24 existujúcich appiek.** Doterajšie staré PASS dokazovalo iba chýbanie funkcie, nie správnosť testu; staré `MISTRAL-vzor-*.txt` logy nie sú dôkazom podľa nových pravidiel.

### Spoločná knižnica a výsledkový model

- `tools/evals/browser-checks/controls.ts` podporuje chooseOption (select/radio/tlačidlá/karty/checkbox), clearFilter, toggleState, openView/closeView (panel/dialóg/popup/Escape/Späť), HTMLAudio aj Web Audio probe a amount/dateValue podľa hodnoty.
- `run-browser-checks.ts` oddeľuje skutočný výsledok od `expectationMet`. Regresie bežia na čerstvo otvorenej appke; závislý krok po neúspechu je NOT TESTED. Tool timeout je BLOCKED. Očakávaný FAIL potrebuje `CONTROL MISSING` alebo `RESULT MISMATCH`, prípadne iný konkrétny rozdiel; samotný timeout neprejde ako dôkaz.
- `metrics.ts` a HTML/JavaScript report majú osobitne PASS/FAIL/NOT TESTED/BLOCKED. Privacy guard odmieta testovacie značky a všetky `reference-*`/`broken-*` solución, checks a cause.
- Z modelových `project/` vzorov a repair-1/2 boli odstránené iba `data-testid` atribúty; správanie appiek sa nezmenilo.

| Kontrola | Stav | Príkaz a skutočný výstup |
|---|---|---|
| Playwright ukážky knižnice | PASS | `tsx tools/evals/test-controls.ts` → `PASS count=30/30`, exit 0; finálny log `MISTRAL-controls-final.txt` |
| Unit evals | PASS | `vitest run tests/unit/evals --reporter=verbose` → 4 files, 16 tests passed; `MISTRAL-controls-unit-final.txt` |
| Typecheck | PASS | `npm run typecheck` a strict `tsc` nad `tools/evals` → exit 0; `MISTRAL-controls-typecheck-final.txt` |
| Lint | PASS | `eslint tools/evals tests/unit/evals eslint.config.js` → exit 0, bez výstupu; `MISTRAL-controls-lint-final.txt` |
| Vzorový statický guard | PASS pre 3 vzory; FAIL pre vtedajší zvyšok | `tsx tools/evals/check-fixtures.ts --allow-partial` → edit-1/9/14 PASS; 21 ostatných FAIL; exit 1; `MISTRAL-guard-controls.txt` |
| Mock a privacy | PASS | `tsx tools/evals/run-evals.ts --mode=mock --case=edit-1` → exit 0, `failedCases=1`, `notTestedCases=0`, `blockedCases=0`; no-op model teda nie je označený za úspešnú AI; `MISTRAL-controls-mock.txt` |

Prvé dva behy knižnice odhalili harness chybu `__name` a popup close; tretí beh prešiel 27/27. Po neskorších úpravách openView/closeView, NBSP lint opravy a pridaní spoločného `fillValue` pre spinbutton/searchbox/slider je finálny beh 30/30.

### Build matrix

| Prípad | Stav | Príkaz a výstup |
|---|---|---|
| edit-1 | PASS | `tsx tools/evals/build-fixture.ts --case=edit-1 --all-modes` → `builds=6 pass=6`, exit 0 |
| edit-9 | PASS | rovnaký príkaz → `builds=6 pass=6`, exit 0 |
| edit-14 | PASS | rovnaký príkaz → `builds=8 pass=8`, exit 0 |

Spolu 20/20 buildov; logy `MISTRAL-controls-build-edit-*.txt`.

### Browser dôkaz A–D a ďalšie správne podoby

| Prípad | A: project | B/C: všetky správne solución | D: pokazené riešenie | Finálny súhrn |
|---|---|---|---|---|
| edit-1 | nový krok FAIL `CONTROL MISSING`; závislý NOT TESTED; fresh regresia PASS | reference, reference-alt, select-all bez clear tlačidla aj tlačidlový filter: všetko PASS | duplicitný R3: regresia FAIL `RESULT MISMATCH` | 18 kontrol: pass=15 fail=2 notTested=1 blocked=0 expectationFailures=0 unjustifiedFailures=0 |
| edit-9 | rovnaký model A; fresh regresia O2 PASS | reference, reference-alt, Tlačiť+Zavrieť aj dialóg: všetko PASS; sumy 50 € aj 50,00 € | stav O2 zostane Prijatá: regresia FAIL | 18 kontrol: pass=15 fail=2 notTested=1 blocked=0 expectationFailures=0 unjustifiedFailures=0 |
| edit-14 | nový krok FAIL `CONTROL MISSING`; závislý NOT TESTED; fresh regresia PASS | reference, switch alt, checkbox, textový Zapnout/Vypnout aj Web Audio: všetko PASS | reload stratí stav: regresia FAIL; nefunkčné vypnutie: `Expected 0, Received 1` | 24 kontrol: pass=20 fail=3 notTested=1 blocked=0 expectationFailures=0 unjustifiedFailures=0 |

Finálne logy: `MISTRAL-controls-browser-edit-1-final.txt`, `MISTRAL-controls-browser-edit-9-attempt3.txt`, `MISTRAL-controls-browser-edit-14.txt`. Všetky tri príkazy `--all-modes` skončili exit 0. ACTUAL FAIL/NOT TESTED v týchto logoch sú očakávané dôkazy, nie neočakávané zlyhanie testu.

`edit-9` potreboval 3 pokusy: (1) sibling kontext označil O2 ako O1, (2) chýbalo Zatvoriť a výber view zahŕňal pozadie, (3) PASS. edit-1 a edit-14 prešli na prvom prípadovom behu; edit-1 bol po zmene spoločnej knižnice zopakovaný ako finálna verifikácia.

### Dávka edit-2…5 po vzore

| Prípad | Build | Browser A–D | Konkrétny dôkaz |
|---|---|---|---|
| edit-2 | 4/4 PASS | 12 kontrol: pass=9 fail=2 notTested=1; expectationFailures=0 unjustifiedFailures=0 | number aj range zľava; 90/18/108 a návrat 100/20/120 cez `amount`; broken IČO je po reload prázdne |
| edit-3 | 4/4 PASS | 12 kontrol: pass=9 fail=2 notTested=1; expectationFailures=0 unjustifiedFailures=0 | number aj range hranice; warning sa číta z karty/riadku položky; broken výdaj skončí na −1 namiesto odmietnutia |
| edit-4 | 4/4 PASS | 12 kontrol: pass=9 fail=2 notTested=1; expectationFailures=0 unjustifiedFailures=0 | number aj range prestávky; 500 minút zachová 7:15 a zobrazí chybu; broken fresh D1 má 7 namiesto pôvodných 8 hodín |
| edit-5 | 4/4 PASS | 12 kontrol: pass=9 fail=2 notTested=1; expectationFailures=0 unjustifiedFailures=0 | textbox aj searchbox s diakritikou a vymazaním; broken poznámka je po reload Večer namiesto Zajtra |

Všetky štyri browser príkazy `--all-modes` prešli na prvom prípadovom behu s exit 0 a `blocked=0`. Logy `MISTRAL-batch-edit-*-browser-attempt1.txt` a `MISTRAL-batch-edit-*-build.txt`. Statický guard `MISTRAL-batch-2-5-guard.txt` hlási pre všetky štyri PASS a pre zvyšok 17 FAIL. WIP broken edit-4 bol pred behom opravený, pretože pôvodná mutácia by na fresh D1 regresii neprávom prešla.

## FAIL / NOT TESTED / BLOCKED / STOP

- **FAIL (statický guard):** edit-6…edit-8, edit-10…edit-13, edit-15…edit-22 a repair-1/2; chýbajú solución, prípadne sú v starých checkoch cudzie testid. Podrobnosti v `MISTRAL-batch-2-5-guard.txt`.
- **NOT TESTED (nové meranie):** všetkých týchto 17 prípadov.
- **BLOCKED:** žiadny v finálnych behach (`blocked=0`).
- Nové appky: STOP. P06: STOP. Merge, deploy, SSH, server, `.env`, platená AI, force push a zmena `cases.json`: nevykonané.

## Ďalší krok

Commit/push tejto dávky a krátky `[MISTRAL]` zápis na #15. Ďalšia štvorica je edit-6…8 + edit-10 cez rovnakú knižnicu a A–D dôkaz, max 3 pokusy na prípad. Až potom ďalšie existujúce appky a repair-1/2. Cieľom je 24 spoľahlivých meraní, nie rýchly počet 40.

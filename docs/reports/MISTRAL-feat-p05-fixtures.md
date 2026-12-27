# [MISTRAL] feat/p05-fixtures

Základ `317cddefc1aabc92c1af759636fb3918b9fa9912`; worktree `../mistral-p05`. Predchádzajúci push: `36e2daba8aac6a0a00ca1c529c9886824be189a2` (`wip(P05)`). SHA tejto dávky bude v git log a v zápise na #15.

## Výsledok dávky: spoločná knižnica a vzor edit-1/9/14 PASS

**Spoľahlivo namerané sú zatiaľ 3/24 existujúcich appiek.** Doterajšie staré PASS dokazovalo iba chýbanie funkcie, nie správnosť testu; staré `MISTRAL-vzor-*.txt` logy nie sú dôkazom podľa nových pravidiel.

### Spoločná knižnica a výsledkový model

- `tools/evals/browser-checks/controls.ts` podporuje chooseOption (select/radio/tlačidlá/karty/checkbox), clearFilter, toggleState, openView/closeView (panel/dialóg/popup/Escape/Späť), HTMLAudio aj Web Audio probe a amount/dateValue podľa hodnoty.
- `run-browser-checks.ts` oddeľuje skutočný výsledok od `expectationMet`. Regresie bežia na čerstvo otvorenej appke; závislý krok po neúspechu je NOT TESTED. Tool timeout je BLOCKED. Očakávaný FAIL potrebuje `CONTROL MISSING` alebo `RESULT MISMATCH`, prípadne iný konkrétny rozdiel; samotný timeout neprejde ako dôkaz.
- `metrics.ts` a HTML/JavaScript report majú osobitne PASS/FAIL/NOT TESTED/BLOCKED. Privacy guard odmieta testovacie značky a všetky `reference-*`/`broken-*` solución, checks a cause.
- Z modelových `project/` vzorov a repair-1/2 boli odstránené iba `data-testid` atribúty; správanie appiek sa nezmenilo.

| Kontrola | Stav | Príkaz a skutočný výstup |
|---|---|---|
| Playwright ukážky knižnice | PASS | `tsx tools/evals/test-controls.ts` → `PASS count=27/27`, exit 0; finálny log `MISTRAL-controls-final.txt` |
| Unit evals | PASS | `vitest run tests/unit/evals --reporter=verbose` → 4 files, 16 tests passed; `MISTRAL-controls-unit-final.txt` |
| Typecheck | PASS | `npm run typecheck` a strict `tsc` nad `tools/evals` → exit 0; `MISTRAL-controls-typecheck-final.txt` |
| Lint | PASS | `eslint tools/evals tests/unit/evals eslint.config.js` → exit 0, bez výstupu; `MISTRAL-controls-lint-final.txt` |
| Statický guard | PASS pre 3 vzory; FAIL pre zvyšok | `tsx tools/evals/check-fixtures.ts --allow-partial` → edit-1/9/14 PASS; 21 ostatných FAIL; exit 1; `MISTRAL-guard-controls.txt` |
| Mock a privacy | PASS | `tsx tools/evals/run-evals.ts --mode=mock --case=edit-1` → exit 0, `failedCases=1`, `notTestedCases=0`, `blockedCases=0`; no-op model teda nie je označený za úspešnú AI; `MISTRAL-controls-mock.txt` |

Prvé dva behy knižnice odhalili harness chybu `__name` a popup close; tretí beh prešiel 27/27. Po neskorších úpravách openView/closeView a NBSP lint opravy bol finálny beh znova 27/27.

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

## FAIL / NOT TESTED / BLOCKED / STOP

- **FAIL (statický guard):** edit-2…edit-13 okrem edit-9, edit-15…edit-22 a repair-1/2; chýbajú solución, prípadne sú v starých checkoch cudzie testid. Podrobnosti v `MISTRAL-guard-controls.txt`.
- **NOT TESTED (nové meranie):** všetkých týchto 21 prípadov. Rozpracované WIP edit-2…5 sa pred použitím musia reviewovať a pregenerovať manifesty.
- **BLOCKED:** žiadny v finálnych behach (`blocked=0`).
- Nové appky: STOP. P06: STOP. Merge, deploy, SSH, server, `.env`, platená AI, force push a zmena `cases.json`: nevykonané.

## Ďalší krok

Commit/push tejto dávky a krátky `[MISTRAL]` zápis na #15. Potom review a migrácia edit-2…5 po štyroch cez rovnakú knižnicu a A–D dôkaz, max 3 pokusy na prípad. Až potom ďalšie existujúce appky a repair-1/2. Cieľom je 24 spoľahlivých meraní, nie rýchly počet 40.

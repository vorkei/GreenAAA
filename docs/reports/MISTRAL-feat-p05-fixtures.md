# [MISTRAL] feat/p05-fixtures

Základ `317cddefc1aabc92c1af759636fb3918b9fa9912`; worktree `../mistral-p05`.

## Meranie: vzor opravený, zvyšok EDIT stále FAIL

V repu je 24/40 appiek (`edit-1`…`edit-22`, `repair-1`, `repair-2`). Nové appky sú zastavené. **Doterajšie PASS dokazovalo iba chýbanie funkcie, nie správnosť testu.** Guard pred opravou zlyhal na 22/22 EDIT (33 neznámych testid); dôkaz `MISTRAL-guard-before.txt`, commit `ac4c9ab2e4a60622f64a08fa022e7453aaaf7f90`.

### Vzor A–D: PASS

| Prípad | A: project | B: reference | C: reference-alt | D: broken |
|---|---|---|---|---|
| `edit-1` | FAIL, FAIL, PASS | 3× PASS | 3× PASS; radio namiesto select a iné texty | PASS, PASS, FAIL; duplicitný R3 prejde |
| `edit-9` | FAIL, FAIL, PASS | 3× PASS; suma `50 €` | 3× PASS; iný doklad a suma `50,00 €` | PASS, PASS, FAIL; stav O2 sa nezmení |
| `edit-14` | FAIL, FAIL, PASS | 3× PASS; tlačidlo zvuku | 3× PASS; switch a iné oznámenie | PASS, PASS, FAIL; reload stratí stav |

Baseline `edit-9` používa `50.00 €`, referencia `50 €` a alternatíva `50,00 €`; check porovnáva číselnú hodnotu. Print sa overuje cez `page.emulateMedia({ media: 'print' })`. `edit-14` odpočúva `HTMLMediaElement.play()` a po posune čaká na ustálenie; počet prehratí pri vypnutom zvuku je 0. Download udalosť je pre tieto tri zadania `NOT TESTED` (žiadne nepožadujú stiahnutie); dokáže sa v `edit-15`.

| Kontrola | Stav | Príkaz a výstup |
|---|---|---|
| Statický guard vzorov | PASS | `tsx tools/evals/check-fixtures.ts --allow-partial` → edit-1/9/14 PASS; zvyšných 19 EDIT FAIL; log `MISTRAL-guard-vzor.txt` |
| Build A–D | PASS | `tsx tools/evals/build-fixture.ts --case=<id> --all-modes` pre edit-1/9/14 → všetkých 12 buildov `typecheck=PASS build=PASS`, `VZOR_BUILD_FAILURES=0` |
| Browser A–D | PASS | `tsx tools/evals/run-browser-checks.ts --case=<id> --all-modes` → každý `checks=12 expectationFailures=0 notTested=0`; logy `MISTRAL-vzor-edit-1.txt`, `MISTRAL-vzor-edit-9.txt`, `MISTRAL-vzor-edit-14.txt` |
| Unit a contract | PASS | `vitest run tests/unit/evals` → 3 files, 7 tests passed; NOT TESTED sa nepremení na PASS |
| Typecheck/lint | PASS | `npm run typecheck`, strict typecheck `tools/evals` a `eslint tools/evals tests/unit/evals eslint.config.js` → exit 0 |
| Privacy/mock | PASS | `run-evals.ts --mode=mock --case=edit-1` → input bez reference/reference-alt/broken/checks/cause; no-op `failedCases=1`, `notTestedCases=0` |

## Zlyhalo / NOT TESTED / STOP

- Zvyšných 19 hotových EDIT nemá A–D a user-like sekvenčné checky: `FAIL`.
- `repair-1` a `repair-2` podľa nových pravidiel: `NOT TESTED`.
- Zvyšných 16/40 appiek: `NOT TESTED`; nové appky sú STOP.
- P06: `NOT TESTED`, začne až po PR pre P05. Bez merge, deploy, SSH, platenej AI a force push.

## Ďalší krok

Commit/push tohto vzoru a zápis na #15. Potom A–D po štyroch: `edit-2`…`edit-5`, `edit-6`…`edit-8` + `edit-10`, `edit-11`…`edit-13` + `edit-15`, `edit-16`…`edit-19`, `edit-20`…`edit-22`; následne repair-1/2 a až potom zvyšné prípady rovno novým spôsobom.

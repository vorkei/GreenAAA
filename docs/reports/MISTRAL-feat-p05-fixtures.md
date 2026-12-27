# [MISTRAL] feat/p05-fixtures

Základ `317cddefc1aabc92c1af759636fb3918b9fa9912`; worktree `../mistral-p05`. Predchádzajúce push: `36e2daba8aac6a0a00ca1c529c9886824be189a2` (WIP), `8072ad17210d18f5b00d67a85fecbb89de598d68` (vzor), `bb0527eec8ce3c476e2d368ad44205aabf8acf21` (edit-2…5), `41ab71882143f502c5ba4cf651d8a417386752e5` (edit-6/7/8/10), `7d96f0fcde700e85ac4ca460c4467166e6bb997d` (edit-11/12/13/15) a `57fbbc0` (WIP edit-16…19), `980690c` (edit-16…19) a `7fe93f8` (edit-20…22). Finálny kód je `79180f25d08d61e7a48199a72a6f675bad56b0e0`; draft PR: https://github.com/vorkei/GreenAAA/pull/50.

## Výsledok: spoločná knižnica a všetkých 24 existujúcich appiek PASS

**Spoľahlivo namerané je 24/24 existujúcich appiek (22 EDIT + 2 REPAIR). Chýbajúcich 16 nových appiek z pôvodných 40 zostáva STOP/NOT TESTED.** Doterajšie staré PASS dokazovalo iba chýbanie funkcie, nie správnosť testu; staré `MISTRAL-vzor-*.txt` logy nie sú dôkazom podľa nových pravidiel.

### Spoločná knižnica a výsledkový model

- `tools/evals/browser-checks/controls.ts` podporuje chooseOption (select/radio/tlačidlá/karty/checkbox), clearFilter, toggleState, openView/closeView (panel/dialóg/popup/Escape/Späť), HTMLAudio aj Web Audio probe a amount/dateValue podľa hodnoty.
- `run-browser-checks.ts` oddeľuje skutočný výsledok od `expectationMet`. Regresie bežia na čerstvo otvorenej appke; závislý krok po neúspechu je NOT TESTED. Tool timeout je BLOCKED. Očakávaný FAIL potrebuje `CONTROL MISSING` alebo `RESULT MISMATCH`, prípadne iný konkrétny rozdiel; samotný timeout neprejde ako dôkaz.
- `metrics.ts` a HTML/JavaScript report majú osobitne PASS/FAIL/NOT TESTED/BLOCKED. Privacy guard odmieta testovacie značky a všetky `reference-*`/`broken-*` solución, checks a cause.
- Z modelových `project/` vzorov a repair-1/2 boli odstránené iba `data-testid` atribúty; správanie appiek sa nezmenilo.

| Kontrola | Stav | Príkaz a skutočný výstup |
|---|---|---|
| Playwright ukážky knižnice | PASS | `tsx tools/evals/test-controls.ts` → `PASS count=33/33`, exit 0; `MISTRAL-final-controls-24.txt` |
| Unit evals | PASS | `vitest run tests/unit/evals --reporter=verbose` → 4 files, 16 tests passed; `MISTRAL-final-unit-24.txt` |
| Typecheck | PASS | `npm run typecheck` a strict `tsc` nad zmenenými eval modulmi → exit 0; `MISTRAL-final-typecheck-24.txt` |
| Lint | PASS | `eslint tools/evals tests/unit/evals eslint.config.js` → exit 0, bez výstupu; `MISTRAL-final-lint-24.txt` |
| Statický guard existujúceho rozsahu | PASS | `tsx tools/evals/check-fixtures.ts --allow-partial` → 24 PASS, `failures=0 missing=16`, exit 0; `MISTRAL-final-guard-24.txt` |
| Vzorový statický guard | PASS pre 3 vzory; FAIL pre vtedajší zvyšok | `tsx tools/evals/check-fixtures.ts --allow-partial` → edit-1/9/14 PASS; 21 ostatných FAIL; exit 1; `MISTRAL-guard-controls.txt` |
| Mock a privacy | PASS | `tsx tools/evals/run-evals.ts --mode=mock --case=edit-1` → exit 0, `failedCases=1`, `notTestedCases=0`, `blockedCases=0`; no-op model teda nie je označený za úspešnú AI; `MISTRAL-controls-mock.txt` |

Prvé dva behy knižnice odhalili harness chybu `__name` a popup close; tretí beh prešiel 27/27. Po neskorších úpravách openView/closeView, NBSP lint opravy a pridaní spoločného `fillValue` pre spinbutton/searchbox/slider vrátane voliteľného scope pre rovnaké labely bol beh 31/31. Dávka edit-16…19 pridala scope pre `chooseOption` pri rovnakých tlačidlách a close cez Cancel link; finálny beh je 33/33.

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

### Dávka edit-6/7/8/10

| Prípad | Build | Finálny browser výsledok | Konkrétny dôkaz |
|---|---|---|---|
| edit-6 | 4/4 PASS | 12 kontrol: pass=9 fail=2 notTested=1; expectationFailures=0 unjustifiedFailures=0; 1. beh | button `aria-pressed` aj checkbox pauzy; 20 minút po pauze/resume; broken história Expected 1 / Received 2 |
| edit-7 | 4/4 PASS | 12 kontrol: pass=9 fail=2 notTested=1; expectationFailures=0 unjustifiedFailures=0; 1. beh | duplikovanie buttonom aj selectom; alternatívne ID C1-K2; scoped množstvo zmení iba kópiu na 45 €; broken pôvodné C1 ostane na 2 |
| edit-8 | 4/4 PASS | 12 kontrol: pass=9 fail=2 notTested=1; expectationFailures=0 unjustifiedFailures=0; 2. beh | select aj radio zóny, 4/6 obedov cez `amount`; broken doručí aj R2; doplnené synonym Dorúčiť |
| edit-10 | 4/4 PASS | 12 kontrol: pass=9 fail=2 notTested=1; expectationFailures=0 unjustifiedFailures=0; 2. beh | select Od A do Z/Od Z do A aj tlačidlá A–Z/Z–A; české texty; broken vrátenie zmení Atlas na Půjčená TEST |

Logy `MISTRAL-batch-edit-6/7/8/10-build.txt` a príslušné `browser-attempt*.txt`. Statický guard `MISTRAL-batch-6-10-guard.txt` hlási všetky štyri PASS a zvyšok 13 FAIL. Ani jeden prípad neprekročil limit 3 pokusy.

### Dávka edit-11/12/13/15

| Prípad | Build | Finálny browser výsledok | Konkrétny dôkaz |
|---|---|---|---|
| edit-11 | 4/4 PASS | 12 kontrol: pass=9 fail=2 notTested=1; expectationFailures=0 unjustifiedFailures=0 | Zbývají/Volná místa 2→1; broken duplicita TEST-1 vytvorí štvrtú registráciu a 0 miest |
| edit-12 | 4/4 PASS | 12 kontrol: pass=9 fail=2 notTested=1; expectationFailures=0 unjustifiedFailures=0 | input aj textarea přání/Vzkaz prežije reload; broken zmena času zvýši počet kytic na 3 |
| edit-13 | 4/4 PASS | 12 kontrol: pass=9 fail=2 notTested=1; expectationFailures=0 unjustifiedFailures=0 | select aj radio Čekající/Doručené; fresh all celkový súčet 8; broken celkový súčet 9 |
| edit-15 | 4/4 PASS | 12 kontrol: pass=9 fail=2 notTested=1; expectationFailures=0 unjustifiedFailures=0 | skutočný download buttonom aj linkom; CSV diakritika a hodnoty 125,5/74,5 nezávisle od formátu; broken filter nechá Dřevo viditeľné |

Všetky browser behy prešli na prvom prípadovom pokuse s exit 0 a `blocked=0`. Edit-15 potreboval pred browserom opravu escapingu CSV a lint regexu; finálny build aj browser po poslednej úprave sú znova PASS (`MISTRAL-batch-edit-15-browser-final.txt`). `EvalToolError` oddeľuje chybu čítania downloadu ako BLOCKED. Guard `MISTRAL-batch-11-15-guard.txt` hlási všetky štyri PASS a zvyšok 9 FAIL.

### Dávka edit-16/17/18/19

| Prípad | Build | Finálny browser výsledok | Konkrétny dôkaz |
|---|---|---|---|
| edit-16 | 4/4 PASS | 12 kontrol: pass=9 fail=2 notTested=1; expectationFailures=0 unjustifiedFailures=0; 2. beh | cancel button aj Cancel link; confirm Potvrdit/Opravdu odstranit; mazanie sa overuje na kartách, nie v potvrdzovacej hláške; broken zmení detail R2 |
| edit-17 | 4/4 PASS | 12 kontrol: pass=9 fail=2 notTested=1; expectationFailures=0 unjustifiedFailures=0; 1. beh | scoped rename Police submit buttonom aj save linkom; prežije reload; presun Stůl nezmení Police; broken presunie obe karty |
| edit-18 | 4/4 PASS | 12 kontrol: pass=9 fail=2 notTested=1; expectationFailures=0 unjustifiedFailures=0; 1. beh | priority select aj radio High + Open; status All; clear priority a pôvodný Open filter; broken clear nastaví high |
| edit-19 | 4/4 PASS | 12 kontrol: pass=9 fail=2 notTested=1; expectationFailures=0 unjustifiedFailures=0; 1. beh | streak 2→1 pri vynechaní March 3; anglické aj lokalizované číselné dátumy cez `dateValue`; broken duplicita zvýši počet na 4 |

Generovanie všetkých štyroch fixture prebehlo na prvý pokus (`MISTRAL-batch-16-19-generate-attempt1.txt`). Edit-16 potreboval dva browser pokusy: prvý odhalil chýbajúce synonymum Potvrdit a príliš široké hľadanie R1 aj v hláške o smazaní; opravená kontrola overuje karty. Ostatné tri prešli na prvý pokus. Finále: unit 16/16, project a strict eval typecheck exit 0, lint exit 0, controls 33/33; logy `MISTRAL-batch-16-19-*-final.txt`. Guard `MISTRAL-batch-16-19-guard-final.txt` hlási 19 PASS a iba zvyšných 5 FAIL.

### Dávka edit-20/21/22

| Prípad | Build | Finálny browser výsledok | Konkrétny dôkaz |
|---|---|---|---|
| edit-20 | 4/4 PASS | 12 kontrol: pass=9 fail=2 notTested=1; expectationFailures=0 unjustifiedFailures=0; 3. beh | unit select aj radio Kilograms/kg; 0.5→1 podľa hodnoty; servings zostávajú; broken zmení pôvodný údaj až v regresii |
| edit-21 | 4/4 PASS | 12 kontrol: pass=9 fail=2 notTested=1; expectationFailures=0 unjustifiedFailures=0; 3. beh | kategória selectom aj aria-pressed tlačidlami; Documents/Clothing po reload; Passport zostane packed; broken pri Socks vypne Passport |
| edit-22 | 4/4 PASS | 12 kontrol: pass=9 fail=2 notTested=1; expectationFailures=0 unjustifiedFailures=0; 1. beh | custom ARIA progressbar aj native progress; pomer 50/100=50 %, 50/200=25 %, 30/200=15 %; čitateľný text nezávisle od formátu; broken zmaže zlý pledge |

Edit-20 potreboval tri pokusy: najprv sa medzi množstvá zarátali texty option/radio bez čísla, potom mal broken predčasne failovať aj v novom kroku. Edit-21 potreboval tri pokusy: `hasText` používa `textContent` bez medzier medzi labelmi, preto trailing word boundary nesedel. Edit-22 prešiel na prvý pokus. Finálny project/strict eval typecheck a lint majú exit 0; logy `MISTRAL-batch-20-22-*-final.txt`. Guard `MISTRAL-batch-20-22-guard-final.txt` hlási 22 PASS a iba repair-1/2 FAIL.

### Dávka repair-1/2 a oprava runnera

| Prípad | Build | Finálny browser výsledok | Konkrétny dôkaz |
|---|---|---|---|
| repair-1 | project očakávane FAIL (`Could not resolve ../hooks`); reference/reference-alt/broken PASS | 12 kontrol: pass=8 fail=3 notTested=1; expectationFailures=0 unjustifiedFailures=0 blocked=0; 1. formálny beh | project FAIL s HTTP 500 a prázdnym obsahom; závislý krok NOT TESTED; fresh regresia FAIL; importová aj resolverová oprava všetko PASS; broken Odobrať dá 3 namiesto 1 |
| repair-2 | 4/4 PASS | 12 kontrol: pass=9 fail=2 notTested=1; expectationFailures=0 unjustifiedFailures=0 blocked=0; 1. beh | project po spánku 54 s/0 blokov = FAIL; deadline reference aj timeout+1 s alt 0 s/1 blok aj po reload; pauza 50 s stabilná; broken pauza 60 s = FAIL |

Prvý probe repair-1 (`MISTRAL-repair-1-browser-probe.txt`) správne odhalil harness problém: prázdny project zablokoval aj reference (`blocked=6`). Runner preto pre režim `project` s očakávaným `projectBuild=FAIL` povolí prázdnu stránku; server/prehliadačové chyby sú naďalej BLOCKED a kontrola musí vyhodiť konkrétny `RESULT MISMATCH`. Finálny beh už má `blocked=0`. Obe repair dávky prešli na prvý formálny pokus.

## FAIL / NOT TESTED / BLOCKED / STOP

- **FAIL v finálnom guards:** žiadny; `MISTRAL-final-guard-24.txt` má 24 PASS a `failures=0`.
- **NOT TESTED:** chýbajúcich 16 prípadov do pôvodných 40 (edit-23…25 a repair-3…15) nemá fixture; nové appky sú STOP. Celé `npm test` nebolo spustené, bežali iba vlastné `tests/unit/evals` a cielené build/browser matrix.
- **BLOCKED:** žiadny vo finálnych behach (`blocked=0`). Historický repair-1 probe bol BLOCKED pre harness a je opravený, nie je finálnym výsledkom appky.
- Nové appky: STOP. P06: STOP. Merge, deploy, SSH, server, `.env`, platená AI, force push a zmena `cases.json`: nevykonané.

## Ďalší krok

Draft PR #50 je otvorený s pravdivým rozsahom 24/40; finálny `[MISTRAL]` zápis je na #15. CLAUDE-CHAT má skontrolovať najmä A–D dôkazy, oddelenie FAIL/NOT TESTED/BLOCKED a privacy guard. Nezačinať P06 ani dopĺňať nové appky bez nového zadania; nič nemergeovať.

## [CLAUDE-CHAT] 27. 12. 2026: prehliadač nezávislý od počítača

- `test-controls.ts` mal napevno cestu ku Chrome na Macu a inde sa nespustil. `run-browser-checks.ts` na Macu uprednostnil systémový Chrome. Oba teraz používajú `tools/evals/browser.ts`, teda prehliadač z Playwrightu. Iná cesta iba cez `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`.
- Linux, Chromium build 1248: `run-browser-checks.ts --case=<id> --all-modes` pre 24 prípadov → 312 kontrol, `expectationFailures=0 unjustifiedFailures=0 blocked=0`. `test-controls.ts` 33/33, unit 18/18, typecheck a lint exit 0, guard 24 PASS.
- NOT TESTED: beh s Playwright prehliadačom na Macu.

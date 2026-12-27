# P05 eval rules — záväzný stav

Pri každom pokračovaní po skrátení kontextu najprv prečítaj tento súbor a `docs/reports/MISTRAL-feat-p05-fixtures.md`. WIP commit nie je dôkaz PASS. Pracuj iba vo vlastnom worktree/vetve; žiadny merge, deploy, SSH, server, `.env`, platená AI, force push ani zmena `cases.json`.

## 1. Spoločná knižnica

Nové prvky hľadaj cez `tools/evals/browser-checks/controls.ts`, nie cez jednorazové selektory pre appku. Knižnica musí podporovať `sk`, `cs` (CZ) a `en` a mať vlastné testy na malých ukážkach každej podoby:

- `chooseOption`: select, radio, tlačidlá, karty a checkboxy.
- `clearFilter`: Všetci/Všetky/All, tlačidlo na zrušenie alebo opätovný klik na aktívny filter.
- `toggleState`: checked, aria-checked, aria-pressed alebo zmena textu Zapnúť/Vypnúť.
- `openView` a `closeView`: dialóg, panel aj samostatná stránka, viac tlačidiel, Escape a Späť.
- `soundPlayed`: HTMLAudioElement.play aj Web Audio (AudioContext, OscillatorNode, AudioBufferSourceNode).
- `amount` a `dateValue`: porovnanie podľa hodnoty, nie podľa formátu.

Nepoužívaj nové `data-testid`, CSS triedy ani presný neznámy text tlačidla. Pôvodné údaje hľadaj podľa viditeľného textu. Pripravenosť over viditeľným obsahom. Print cez `emulateMedia({ media: 'print' })`, download cez udalosť `download`. Po posune času alebo scrollu čakaj na ustálenie.

## 2. Význam štyroch výsledkov

- **PASS**: požadovaný výsledok sa skutočne ukázal.
- **FAIL**: funkcia dokázateľne chýba alebo dáva zlý výsledok.
- **NOT TESTED**: funkcia zjavne pribudla, ale test nevie, ako ju ovládať; vypíš dostupné prvky (rola a názov).
- **BLOCKED**: zlyhal nástroj, server, prehliadač alebo vypršal čas nástroja. Nikdy to nie je FAIL ani chyba AI.

Rozlíšenie FAIL/NOT TESTED: porovnaj prístupné ovládacie prvky s pôvodnou appkou. Ak nepribudlo nič nové, čo môže patriť k úlohe, je to FAIL. Ak niečo také pribudlo, ale knižnica to nespozná, je to NOT TESTED. Timeout ani neotvorená appka nie je očakávaný FAIL; pri každom očakávanom FAIL zaznamenaj dôvod.

Po FAIL, NOT TESTED alebo BLOCKED sú závislé kroky NOT TESTED. Nezávislé regresné kroky spusti vždy na čerstvo otvorenej appke. Metriky vykazuj PASS, FAIL, NOT TESTED a BLOCKED zvlášť; NOT TESTED/BLOCKED nikdy nie je PASS ani chyba AI.

## 3. Dôkaz A–D a vzor

Pre každý EDIT: A project (nové FAIL s dôvodom, regresia PASS), B reference (všetko PASS), C reference-alt (iné ovládanie/texty, všetko PASS), D broken (funkcia je, práve jedna regresia FAIL). Model dostane iba prompt a `project/`; nikdy reference, reference-alt, broken, checks ani cause.

Vzor edit-1/9/14 musí akceptovať aj predtým nepodporované správne podoby:
- edit-1: select s „Všetci“ bez tlačidla na zrušenie; filter z tlačidiel.
- edit-9: náhľad s Tlačiť aj Zavrieť; náhľad v dialógu.
- edit-14: checkbox Zvuk; tlačidlo meniace text na Zapnout zvuk; Web Audio; nefunkčné vypnutie musí byť FAIL.

## 4. Rozsah a zastavenie

Prvých 24 appiek je nameraných (PR #50). Zvyšných 16 (`edit-23` až `edit-25`, `repair-3` až `repair-15`) povolil Erik 27. 12. 2026 vo vetve `feat/p05-new-apps`, po štyroch, cez spoločnú knižnicu. Dizajnový základ P06 je samostatná vetva `feat/p06-design-kit`. Je lepšie menej spoľahlivých prípadov než veľa pochybných. Max 3 pokusy na prípad; potom NOT TESTED s dôvodom a choď ďalej. Testy neoslabuj. Po každej štvorici commit, push a krátky zápis na #15.

**REPAIR:** pôvodná appka musí chybu naozaj ukázať, dve rôzne správne opravy musia prejsť a aspoň jedna nesprávna oprava musí zlyhať.

## 5. Prehliadač

Používa sa prehliadač z Playwrightu (`npx playwright install chromium`), aby výsledok nezávisel od počítača. Iný sa dá zadať iba výslovne cez `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`. Cesty konkrétneho počítača do kódu nepatria.

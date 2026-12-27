# [MISTRAL] feat/p05-fixtures

Základ `317cddefc1aabc92c1af759636fb3918b9fa9912`; worktree `../mistral-p05`.

## STOP novým appkám — stav merania: FAIL

V repu je 24/40 appiek: `edit-1` až `edit-22`, `repair-1`, `repair-2`. Child pre dávku 7 bol zastavený pred zápisom; `git diff` bol prázdny a žiadne `edit-23`…`edit-25` ani `repair-3` súbory nevznikli. Posledný appkový commit je `2cbb6af6fd24cfcb7c601a3f7feed14db2c7646b`.

**Oprava voči predchádzajúcim reportom:** doterajšie EDIT PASS dokazovalo iba to, že nová funkcia na baseline chýba a označená regresia prejde. Nedokazovalo, že test správne riešenie prijme. Testy používajú nevhodné nové `data-testid`, izolujú nadväzujúce kroky a niektoré porovnávajú iba presný formát. Meranie EDIT je preto `FAIL`, nie důkaz kvality testu.

| Kontrola | Stav | Dôkaz / ďalší krok |
|---|---|---|
| Existujúce appky | PASS (iba prítomnosť/build) | 22 EDIT + 2 REPAIR; appky sa zatiaľ nemenia |
| Správnosť EDIT merania | FAIL | Chýbajú `reference/`, `reference-alt/` a dôkaz A–D; user-like lokátory a sekvenčné relácie sa doplnia |
| Guard pred opravou | PASS (guard zlyhal očakávane) | `tsx tools/evals/check-fixtures.ts --allow-partial` → exit 1, 22/22 EDIT FAIL, 33 neznámych testid; plný log `MISTRAL-guard-before.txt` |
| Nové appky | STOP | Nepokračovať, kým nie je opravené meranie |
| P06 | NOT TESTED | Začať až po otvorení PR pre P05 |
| Merge/deploy/SSH/platená AI | NOT TESTED | Nevykonávalo sa |

## Ďalší krok

1. HOTOVO: guard je pridaný a pred opravou zlyhal na všetkých 22 EDIT; dôkaz je commitnutý v `MISTRAL-guard-before.txt`.
2. Úplne opraviť vzor `edit-1`, `edit-9`, `edit-14` vrátane A–D, sekvenčných relácií, hodnotových porovnaní, print media a download udalosti; commit/push a zápis na #15.
3. Potom po štyroch opraviť ostatné hotové EDIT, potom repair-1/2 a až následne zvyšné prípady rovno novým spôsobom. Model input naďalej nesmie obsahovať reference, reference-alt, checks ani cause.

# P05 — meranie, dáta v2 po kontrole #15
26. 12. 2026. [Dáta](../../server/evals/generation/cases.json), [schéma](../../server/evals/generation/schema.json), [validátor](../../server/evals/generation/validate.py).
## Skutočne spustené
Prostredie: macOS 13.7.8 x86_64, Python 3.9.6. Presný príkaz z koreňa repa:
```sh
python3 server/evals/generation/validate.py
```
```text
PASS: schema; 80 unique cases; new=40 (SK=16 CZ=8 EN=16); edit=25 (SK=9 CZ=8 EN=8); repair=15 (SK=5 CZ=5 EN=5)
PASS: 3..6 checks/case; 8 process cases with reload/sleep; 6 ambiguous cases; 25 edit baseline IDs; regression checks in all edits/repairs
PASS: unique prompts/sentences/check suites; reviewed language corpus; concrete baselines; 16 negative controls rejected by the expected rules
NOT TESTED: generated applications, source fixtures, browser assertions, live AI, production ZIP
EXIT 0
```
Dataset je zmrazený korpus: 40 nových appiek, 25 konkrétnych úprav, 15 opráv. Jazyky sú použité v promptoch, krokoch aj očakávaniach. Osem procesov výslovne kontroluje reload aj uspanie, šesť nejasných zadaní má kontrolu rozumného predvoleného správania. Každý edit/repair má regresnú kontrolu označenú regression=true.
Príčiny opráv sú iba v baseline.cause. baseline.description pomenúva konkrétnu appku, vstupy a východiskové správanie; stále nejde o už zostavené zdrojové fixture projekty.
## Čo presne overuje validátor
Schému, počty, ID, duplicitné sady kontrol (nezávisle od poradia), rovnaké prompty/vety po odstránení názvu appky, známe všeobecné frázy v action, konkrétne baseline, jazykové rozdelenie, regresné a procesné kontroly. 16 mutačných negatívnych kontrol musí zlyhať na očakávanom pravidle.
Jazyk sa neodhaduje zo slovníka: každé pole musí mať hash v redakčne skontrolovanom korpuse príslušného locale v x-reviewed-language-texts v schema.json. Anglická veta pridaná do SK/CZ alebo slovenská do CZ je neznámy text a zlyhá. Rovnako zlyhá aj legitímna nová formulácia, kým ju človek neskontroluje a neaktualizuje manifest. Validátor manifest neprepisuje; neopisujeme ho ako univerzálny detektor jazyka. Pri kontrole PR treba vždy skontrolovať aj zmeny manifestu.
NOT TESTED: behaviorálne splnenie kontrol v prehliadači; prirodzený jazyk action/expect ešte vyžaduje implementáciu browser adaptéra. Žiadne osobné údaje: mená TEST a nulové IČO sú syntetické, sadzba 20 % je skúšobný aritmetický vstup, nie právne odporúčanie.
## Aktuálny stav
[STAV.md:9–19](https://github.com/vorkei/GreenAAA/blob/ee6033b91fe030cb8175a61b5e2326c75f4f18f1/docs/STAV.md#L9): nasadené 1cb0dd8; ZIP scaffold už rieši #12. ZIP stiahnutý z produkcie je stále NOT TESTED. Main ee6033b navyše obsahuje #23. Žiadne nové runtime/bundle merania sa netvrdia.
## Protokol
Pre nové appky čistý kontext; pri úpravách identický baseline snapshot/hash medzi modelmi; pri opravách najprv preukázať chybu. Model dostane prompt a opis východiska, nikdy baseline.cause; tento atribút je iba pre prípravu zámerne chybnej fixture a audit. Pri new odovzdať iba prompt, nie skryté kontroly ani tags. Stabilný seed poradia, model ID, reasoning, prompt hash, commit API/runner/worker a image digest do každého výsledku.
Pre každý prípad oddelene: parse/schema, typecheck, build, render, console/pageerror, funkčné action/expect, axe, 390/1280 screenshoty a overflow. PASS iba pri všetkých povinných kontrolách; zlyhanie, timeout a zrušenie sú v menovateli. NOT TESTED nepočítať ako PASS.
Metriky: first-pass success, úspech po oprave, úspech editácie bez regresie; čas do prvého súboru a dokončenia p50/p95, tokeny input/output vrátane retry, cena za pokus aj za úspech. Pri 40 nových appkách uvádzať počty aj interval neistoty, nie iba percentá. Dva živé prípady nie sú odhad kvality populácie.
Runner merania je návrh: mock/recorded/live a JSON + HTML porovnanie; v tomto PR vznikli dáta a validátor, nie AI eval spúšťač. Žiadny neexistujúci npm script sa netvrdí ako funkčný.
## Rozpočet (odhad, nie spotreba)
Plánovací predpoklad 80 × (20 000 input + 10 000 output) = 1,6 M input + 0,8 M output. Oficiálny cenník https://docs.mistral.ai/inference/pricing načítaný 26. 12. 2026 uvádza Mistral Large 4 za $0,70/$2,10 na milión input/output. Taký beh by bol $2,80; s jedným úplným retry $5,60. Alias mistral-large-latest sa musí pred live rozlíšiť na konkrétny model; táto cena nie je dôkaz ceny aktuálneho produkčného aliasu. Žiadny USD/EUR kurz nebol overený.
Návrhové stropy: live predvolene zakázané; explicitný celkový strop 10 € pre jeden model, celá kampaň najviac 20 €, jeden retry, 120 s pokus. Rezervovať maximálnu cenu pred každým volaním vrátane súbežných; pri neznámej cene/kurze zastaviť, nie odhadovať nulu. Screenshot kritik samostatný rozpočet, teraz 0 €. Nevolať žiadnu platenú AI v tejto úlohe.

Korpus a jazykovú revíziu v tejto zmene pripravil CHATGPT; nezávislá obsahová/jazyková kontrola CLAUDE-CHAT ešte čaká. Hashová brána dokazuje zhodu so skontrolovaným textom, nie kvalitu prekladu nezávislým hodnotiteľom.

# P05 — meranie
26. 12. 2026. Dáta: [cases.json](../../server/evals/generation/cases.json), [schéma](../../server/evals/generation/schema.json), [validátor](../../server/evals/generation/validate.py).
## Spustené bez AI
`python3 server/evals/generation/validate.py`
Výstup lokálneho izolovaného pokusu (macOS 13.7.8 x86_64, Node 24.24.0, Python 3; presná minor verzia Python NOT TESTED):
```text
PASS: 80 cases; new=40 (SK=16 CZ=8 EN=16); edit=25; repair=15; checks=3..6; unique IDs/prompts; 3 negative controls rejected
NOT TESTED: application fixtures and browser execution
EXIT 0
BYTES 61412
```
Každý prípad má action/expect. Úpravy a opravy obsahujú špecifikáciu východiskového stavu; nie sú to už zostavené zdrojové fixture projekty. Pred meraním ich implementovať a potvrdiť zlyhanie pred opravou. NOT TESTED: browser assertions, appky, živý model. Validácia dát nie je skóre generátora.
Žiadne skutočné osobné údaje: Alfa/Beta a TEST-001 sú syntetické. Testovacia DPH 20 % je aritmetický vstup, nie aktuálna zákonná sadzba.
## Protokol
Pre nové appky čistý kontext; pri úpravách identický baseline snapshot/hash medzi modelmi; pri opravách najprv preukázať chybu. Stabilný seed poradia, model ID, reasoning, prompt hash, commit API/runner/worker a image digest do každého výsledku.
Pre každý prípad oddelene: parse/schema, typecheck, build, render, console/pageerror, funkčné action/expect, axe, 390/1280 screenshoty a overflow. PASS iba pri všetkých povinných kontrolách; zlyhanie, timeout a zrušenie sú v menovateli. NOT TESTED nepočítať ako PASS.
Metriky: first-pass success, úspech po oprave, úspech editácie bez regresie; čas do prvého súboru a dokončenia p50/p95, tokeny input/output vrátane retry, cena za pokus aj za úspech. Pri 40 nových appkách uvádzať počty aj interval neistoty, nie iba percentá. Dva živé prípady nie sú odhad kvality populácie.
Runner merania je návrh: mock/recorded/live a JSON + HTML porovnanie; v tomto PR vznikli dáta a validátor, nie AI eval spúšťač. Žiadny neexistujúci npm script sa netvrdí ako funkčný.
## Rozpočet (odhad, nie spotreba)
Plánovací predpoklad 80 × (20 000 input + 10 000 output) = 1,6 M input + 0,8 M output. Oficiálny cenník https://docs.mistral.ai/inference/pricing načítaný 26. 12. 2026 uvádza Mistral Large 4 za $0,70/$2,10 na milión input/output. Taký beh by bol $2,80; s jedným úplným retry $5,60. Alias mistral-large-latest sa musí pred live rozlíšiť na konkrétny model; táto cena nie je dôkaz ceny aktuálneho produkčného aliasu. Žiadny USD/EUR kurz nebol overený.
Návrhové stropy: live predvolene zakázané; explicitný celkový strop 10 € pre jeden model, celá kampaň najviac 20 €, jeden retry, 120 s pokus. Rezervovať maximálnu cenu pred každým volaním vrátane súbežných; pri neznámej cene/kurze zastaviť, nie odhadovať nulu. Screenshot kritik samostatný rozpočet, teraz 0 €. Nevolať žiadnu platenú AI v tejto úlohe.

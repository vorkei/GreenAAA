# Stav projektu GreenAAA — 1. 1. 2027

Zdrojový cieľ: **`e052cb9a504cf2a63fba2c05d3700247ff706748`**. Aktuálna read-only kontrola produkcie: **1. 1. 2027 22:39 UTC**. Celkový rozsah a priority sú v [MASTER-BACKLOG.md](MASTER-BACKLOG.md); konkrétne rozhodnutia pred vydaním v [READINESS-E052CB9.md](release/READINESS-E052CB9.md).

## Čo beží a čo je iba v main

| Časť | Skutočná revízia | Stav pri kontrole |
|---|---|---|
| API | `5f9dc00c6aeaeaa95890bf8a7f282d5e9ea72582` | PASS — healthy, lokálny aj verejný health 200 |
| Runner | `e052cb9a504cf2a63fba2c05d3700247ff706748` | PASS — healthy, ready 200 |
| Vybraný worker v rootless daemone | `e052cb9a504cf2a63fba2c05d3700247ff706748` | PASS — obraz dostupný,0 aktívnych build kontajnerov |

**Zhoda troch revízií je FAIL; dokončenie nasadenia BLOCKED.** Stav nie je „všetko97c43c4“ ani „e052cb9 plne nasadené“. Generácie queued/running0 a ai_runs running0. Táto príprava produkciu nemenila.

Zdrojové vydanie má historickú [ručnú CI6/6 PASS](https://github.com/vorkei/GreenAAA/actions/runs/52575037164) aj [automatickú CI PASS](https://github.com/vorkei/GreenAAA/actions/runs/52575038432). Zlúčené sú napríklad P03/bodky, spoľahlivé lokálne ukladanie, opravy editorových konceptov, TypeScript 5.9, QR, menu účtu a Google Sans. Ich prítomnosť v main nie je nový produkčný smoke test.

P05 má dataset80 prípadov a40 zdrojových edit/repair fixtures. P06 má samostatný design-kit s27 komponentmi a6 smermi; **nie je zapojený do generátora**. Viac v stavovej matici backlogu.

## Čo blokuje ďalší postup

1. **FAIL — čerstvosť zálohy.** Snapshot `20270101T030353Z` má restore_verified=true a overenú offsite kópiu600, ale limit12h uplynul1.1.15:03:53UTC. Timer je enabled/active, ďalší plánovaný štart2.1.03:00:12UTC. Je to plánovaný štart, nie dôkaz úspechu ďalšej zálohy. Nový limit sa vypočíta až zo skutočného snapshotu.
2. **BLOCKED — stagingové rozhodnutie.** Nájdené NO-GO a odporúčania sú od agentov. Priame rozhodnutie Erika o povinnosti/uzavretí stagingu pre toto vydanie nie je doložené; výnimka sa nepredpokladá. Samotný prototyp #63 nie je prevádzková brána.
3. **FAIL — runner politika.** Skutočne unless-stopped, runbook časť6 predpisuje no a boot služba nie je zavedená. Lokálne testy mechanizmu prešli23/23, ale produkčný reštart a nasadenie služby NOT TESTED. Samotné prepnutie na no bez boot služby nestačí.
4. **BLOCKED — nový súhlas na produkčné zmeny chýba.** Povolená je iba príprava, čítanie a kópia existujúcej overenej zálohy na Mac. Ani schválenie jednotlivého údržbového kroku nie je súhlas na nasadenie.

Pri meraní disk 3872 MiB, MemAvailable 549 MiB, SwapFree 2272 MiB: PASS proti3072/400/1024MiB. Sú to momentálne hodnoty, nie garantované minimum budúceho buildu.

## Návrat

Cieľ je **`5f9dc00c6aeaeaa95890bf8a7f282d5e9ea72582`** pre API, runner aj worker. Obrazy a zachovaný starý runner boli read-only overené. Skutočne vykonaný návrat NOT TESTED. API potrebuje obe siete podľa runbooku; samotný automatický návrat API nevráti frontend/runner/worker. Konfigurácia a nginx sa vracajú iba pri preukázanej zmene a v povolenom rozsahu.

## Otvorené opravy a neoverené oblasti

- Nový nález pri aktuálnom dátume: testovacia cenová politika v smart-router.test.ts expiruje1.1.2027; samostatný beh19 PASS / 1 FAIL. V plnej lokálnej sade2329 PASS / 5 FAIL / 237 SKIP, z toho štyri ďalšie zlyhania publish-storage. Podrobnosti a odkazy sú v backloge. Decembrová zelená CI nie je dôkazom dnešnej zelenej sady.

- #73 náklady durable workerov: posledná nezávislá kontrola aktuálneho HEAD má dva zostávajúce nálezy; mimo main.
- Draft #85 preview quality gate: aktuálny test job FAIL; mimo main. #86 skutočný priebeh AI v chate je tiež mimo main a nepatrí do cieľového vydania.
- #66 ochrana eval výpisov, #34 reprodukovateľný ZIP, #35 PWA generovaných appiek a #38 rotácia bridge kľúča nie sú uzavreté.
- #31 reálna AI vyžaduje rozpočtový súhlas; #32 úplná fyzická iPhone regresia NOT TESTED. Nový produkčný login/save/reload/ZIP a návrat tiež NOT TESTED.
- #28/#29 sú zavreté a opravy v main. #30/#33/#36/#40/#57 majú naviazaný zlúčený kód, hoci issues zostávajú otvorené; neimplementovať ich znova iba podľa administratívneho stavu.
- #43/#47 sú mimo tejto práce, #24 zavreté bez merge. Žiadny zásah do Booking/fyzioafit a cudzích kontajnerov.

GitHub Dependabot API pri tejto kontrole potvrdilo **11 otvorených upozornení** (3 high, 5 medium, 3 low); nejde o nový npm audit ani dôkaz zneužiteľnosti na produkcii. [Aktuálny register](https://github.com/vorkei/GreenAAA/security/dependabot). Starý výrok o nulových upozorneniach z minulého merania sa nesmie prenášať na dnešok. Balíkové PR treba samostatne preveriť; nič sa tu neaktualizovalo.

## Lokálne spustenie

Použi vlastný checkout a podporovanú verziu Node podľa package.json. Závislosti cez npm ci; frontend npm run dev; backend npm run server. Typecheck/test/build podľa AGENTS.md.

Tajné hodnoty sa načítavajú výhradne zo shell prostredia podľa user-level AGENTS.md. Nevkladať ich do projektových .env súborov, dokumentácie ani repozitára a nevypisovať do logov. Existencia .env.example nie je pokyn kopírovať do repa skutočné kľúče. Modelový test so skutočnou AI sa bez ďalšieho súhlasu nespúšťa.

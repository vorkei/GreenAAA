# VORKEI / GreenAAA — MASTER BACKLOG

Verzia 5, stav overený **1. 1. 2027** na zdrojovom `main` **`e052cb9a504cf2a63fba2c05d3700247ff706748`**. Predchádzajúce zadania a rozsah P01–P20 sú zachované nižšie; staré termíny a výroky „dnes chýba“ v historických promptoch nie sú nový audit.

## Kde sme teraz

- **Kód v main nie je to isté ako dokončené nasadenie.** Git ancestry potvrdila, že všetkých 48 zlúčených PR z aktuálneho zoznamu je obsiahnutých v uvedenom SHA. Otvorené PR nie sú súčasťou tohto vydania.
- **Produkcia je zmiešaná:** API `5f9dc00c6aeaeaa95890bf8a7f282d5e9ea72582`, runner aj vybraný rootless worker `e052cb9a504cf2a63fba2c05d3700247ff706748`. Kontrola 1. 1. 2027 22:39 UTC: API healthy, lokálny/verejný health 200, runner ready 200, queued/running generácie 0, build workery 0. Predošlé tvrdenie „všetko97c43c4“ je zastarané.
- **Pripravenosť na dokončenie nasadenia je BLOCKED.** Najnovšia overená záloha `20270101T030353Z` už prekročila12h; stagingové rozhodnutie vlastníka nie je doložené; runner má nesúlad politiky voči runbooku. Podrobnosti a rozhodnutia: [READINESS-E052CB9.md](release/READINESS-E052CB9.md).
- **Zdrojový release má plnú CI PASS6/6:** [52575037164](https://github.com/vorkei/GreenAAA/actions/runs/52575037164), automatická [52575038432](https://github.com/vorkei/GreenAAA/actions/runs/52575038432). Sú to výsledky konkrétneho SHA, nie dôkaz nového produkčného testu. Skipped job nie je PASS. Lokálna zachovaná kópia obrazov má opätovne overené3/3 SHA256SUMS; vzdialená retencia skončila31.12.
- **Súhlas na nasadenie chýba.** Tento dokument ani zápis spoločným účtom nie sú oprávnenie na merge, produkčné zmeny, platenú AI, mazanie alebo nákup staging servera.

Stavy sú PASS/FAIL/BLOCKED/NOT TESTED. **PASS sa vzťahuje iba na opísaný rozsah a dôkaz.** „Zlúčené“ vyjadruje stav kódu; nie tvrdenie, že celá pôvodná požiadavka alebo produkcia sú overené. Pri tomto zosúladení sa existujúce issues automaticky nezatvárali.

## Čo je implementované v cieľovom main

| Rozsah | Stav dôkazu | Zdroj | Čo sa tým ešte nepotvrdzuje |
|---|---|---|---|
| P01 jedno repo; P02 životný cyklus modelov | PASS pre zlúčený kód | PR [#2](https://github.com/vorkei/GreenAAA/pull/2), [#3](https://github.com/vorkei/GreenAAA/pull/3), `server/providers/lifecycle.ts` | Nový živý test poskytovateľa sa nevykonal. |
| Bodkované pozadie a P03 runtime | PASS pre kód a existujúce CI | PR [#25](https://github.com/vorkei/GreenAAA/pull/25), [#26](https://github.com/vorkei/GreenAAA/pull/26), [#27](https://github.com/vorkei/GreenAAA/pull/27) | Publikované trvalé dáta/subdomény ani fyzický iPhone tým nie sú hotové. |
| Spoľahlivé lokálne ukladanie, koncepty a izolácia kariet/účtov | PASS pre zlúčené opravy | PR #41, #44, #65, #67, #68, #77; issue #45 zavreté | Issue #33 zostáva administratívne otvorené. Nový produkčný save/reload po dokončení vydania NOT TESTED. |
| Detekcia okien cez parametre a priraďovacie rozloženie | PASS pre zlúčený kód | PR #52; issue #30 stále otvorené | Neznamená úplnú statickú analýzu ľubovoľného JavaScriptu. |
| Cache Chromia a dávkovanie testov dialógov | PASS pre zlúčený kód | PR #42; issues #28/#29 zavreté; PR #74 zvyšuje CI limit | Nové meranie výkonu CI sa v tejto úlohe nerobilo. |
| TypeScript 5.9 a vtedajšie balíkové opravy | PASS pre zlúčený kód | PR #53/#54; `typescript ~5.9.3`; #24 zavreté bez merge | Otvorené balíkové PR #71/#75/#82/#87 a dnešný audit závislostí tým nie sú vyriešené. |
| Predbežná kontrola náhľadu v prehliadači | PASS pre zlúčenú sondu | PR #49/#58, issue #48 | Blokujúca kontrola pred schválením je až otvorené draft PR #85 s FAIL v CI. |
| QR, okno zdieľania, menu účtu a UI opravy | PASS pre zlúčený kód | PR #69/#70/#72/#76/#78/#79/#80/#81 | Neznamená, že je zdieľanie na produkcii zapnuté alebo že sa znova skúšal fyzický iPhone. |
| Lokálne Google Sans | PASS pre zlúčený kód a release CI | PR #84; duplicitné #83 zavreté bez merge | Ešte nenahrádza smoke novej produkčnej verzie. |
| Výslovný cieľ deploy skriptu a pripnutý kľúč | PASS pre zlúčený kód | PR #61; `deploy/env/production.conf` | Izolovaný staging ani navrhovaná podpisová architektúra #63 tým nie sú zavedené. |
| Runner boot mechanizmus | PASS lokálne; BLOCKED zavedenie | PR #51; `npm test -- tests/unit/runner-boot.test.ts --maxWorkers=1`:23/23 | Na serveri boot služba chýba, runner má unless-stopped namiesto runbookového no. Reštart produkcie NOT TESTED. |
| P05 dataset a zdrojové fixtures | PASS pre dataset; existujúce zdrojové dôkazy | PR #13/#50/#55/#62/#64; validátor80 prípadov; fixtures40 edit/repair | Bez zaplatenej AI, bez nového úplného browser matrix. Ochrana výpisov #66 je stále mimo main. |
| P06 samostatný design-kit | PASS pre zlúčený samostatný balík | PR #56; [design-kit/README.md](../design-kit/README.md):27 komponentov,6 smerov | **Nie je zapojený do generátora ani hlavnej appky.** Staré benchmarky nie sú nové meranie tejto relácie. |

## Čo nefunguje, čo blokuje a čo treba opraviť

| Priorita / položka | Stav | Skutočný rozsah problému | Ďalší krok / vlastník |
|---|---|---|---|
| Nový dátumový test smart-router, [88](https://github.com/vorkei/GreenAAA/issues/88) | FAIL | Po1.1.2027 expiruje testovacia cenová fixture; nezmenený endpoint test má pricedRuns0 namiesto1. S izolovaným dátumom2026 prejde. | Opraviť deterministický čas testu a doplniť hranicu expirácie; nepredlžovať iba rok a neoslabovať produkčnú kontrolu. |
| Nestabilita publish-storage, [#89](https://github.com/vorkei/GreenAAA/issues/89) | FAIL v plnej sade; PASS izolovane |4 zlyhania v plnej sade: timeout setupu, duplicate users fixture, storage_unavailable, čas DB5684ms proti1500ms. Samostatne6/6 PASS. | Zistiť príčinu pod kontrolovanou záťažou a izoláciu cleanup; nejde o potvrdenú produkčnú chybu. |
| R01 čerstvosť DB zálohy | FAIL | Snapshot030353Z platil iba pred1.1.15:03:53UTC; copy na Mac čas nemení. | Odporúčanie: najbližšia automatická záloha2.1., overiť výsledok a offsite kópiu. Jednorazová alternatíva len s osobitným ÁNO. |
| R02 stagingové rozhodnutie | BLOCKED | Doložený je návrh/technické NO-GO agentov, nie priame rozhodnutie Erika o povinnosti či uzavretí pre toto vydanie. | Erik vyberie režim; agent nevymýšľa povinnosť ani výnimku. |
| R03 runner restart politika | FAIL | unless-stopped sa nezhoduje s runbookovým no; boot služba nie je zavedená. Aktuálne ready 200. | Oddelene schváliť koordinovanú nápravu a jej rozsah; nie iba samotné prepnutie politiky. Issue #37. |
| R04 produkčné parity a smoke | BLOCKED | API a runner/worker sú na rôznych SHA. | Dokončenie vydania alebo koordinovaný návrat vyžadujú nové priame ÁNO; teraz bez zásahu. |
| P1-1 náklady worker úloh, PR #73 | FAIL na kontrolovanom HEAD | HEAD053bf2a; posledný nezávislý nález uvádza stratu potvrdenia begin/completeSucceeded a chybný stav nákladov. Nie je zlúčené; nie je to nový dôkaz dvojitého odpočtu. | Autor opraví a recenzent zopakuje scenáre; [nález](https://github.com/vorkei/GreenAAA/issues/15#issuecomment-8159467091). |
| Preview quality gate, PR #85 | FAIL v aktuálnom PR CI | Draft a0f486d; test job FAILURE. Board uvádza m2-ai false positive/overflow závislý od prostredia. | Oprava autora + nezávislá kontrola; neoslabovať prahy ani testy. |
| Evals bezpečné výpisy, PR #66 | NOT TESTED pre finálnu akceptáciu | OPEN937b505; nie je v main. Automatické test/secrets success, manuálne skipped sa nepočítajú ako plnáCI. | Dokončiť kontrolu C a dôkazy; pred live eval nepovažovať A/B opravy za uzavretie celého bezpečnostného rozsahu. |
| Balíkové aktualizácie #71/#75/#82/#87 | NOT TESTED; #75 má FAIL test job | Sú otvorené, nič sa tu nezlučuje. | Samostatná kontrola, dopad na server/platby/mobil, plnáCI na presnom HEAD. Aktuálny npm audit NOT TESTED. |
| GitHub bridge rotácia, issue #38 | BLOCKED na súhlase | Dôvod expozície bol hlásený, nie novo potvrdený; rotácia nevykonaná. | Osobitný súhlas a koordinovaný postup; hodnotu nečítať ani nezverejniť. |
| ZIP lockfile + BUILD_MANIFEST, #34 | NOT TESTED pre úplné splnenie | Scaffold #12 je implementovaný; nesmie sa zamieňať s hotovým reprodukovateľným exportom. | Čistý export npm ci/build, manifest/hash a rovnaký obsah ZIP/GitHub. Produkčný ZIP NOT TESTED. |
| PWA generovaných appiek, #35 | NOT TESTED | Existujúca PWA hlavnej appky nie je dôkaz PWA výstupu generátora. | ZIP manifest/ikony/SW/offline a rozhodnutie k publikovaným subdoménam. |
| Skutočná AI, #31 | BLOCKED na rozpočte/súhlase | Mock a CI nie sú meranie účinku na reálny model. | Erik určí model, sumu a počet volaní; potom izolovaný test. |
| Fyzický iPhone, #32 | NOT TESTED pre celú regresiu | Hlásený úspešný scan QR nie je úplná regresia klávesnice/storage/limitov. | Model+iOS, scenáre, snímky bez osobných údajov; vykoná vlastník alebo tester s prístupom k zariadeniu. |
| Skutočný priebeh AI v chate, #86 | PASS pre hlásenú CI; nie v main | OPENb967686; náhrada napevno uvedených metrík LiveGenerationInspector. | Nezávislá akceptácia; podľa odovzdania až po vydaníe052cb9. Nepovažovať za súčasť cieľového release. |

Issue #57 je stále otvorené, ale oprava čakania sa zlúčila v PR #59. Issue #30/#33/#36/#40 tiež zostávajú otvorené napriek naviazanému zlúčenému kódu; treba administratívne zosúladenie a prípadnú prevádzkovú akceptáciu, nie automaticky nové implementovanie. Počet otvorených issues nie je počet neopravených chýb.

GitHub Dependabot API pri tejto kontrole potvrdilo **11 otvorených upozornení** (3 high, 5 medium, 3 low); nejde o nový npm audit ani dôkaz zneužiteľnosti na produkcii. [Aktuálny register](https://github.com/vorkei/GreenAAA/security/dependabot). Starý výrok o nulových upozorneniach z minulého merania sa nesmie prenášať na dnešok. Balíkové PR treba samostatne preveriť; nič sa tu neaktualizovalo.

## Ďalšie rozpracované smery

- VORKEI Remote: R0 QR je zlúčené v #72/#78/#79; nový serverový modul R1–R5 v cieľovom main nie je doložený. Blueprint na nástenke je plán, nie hotová funkcia. `REMOTE_ENABLED`, remote_devices/remote_commands a API /api/remote sa v server/shared/src cieľového SHA nenašli; celá Remote cesta NOT TESTED. Nespájať ju s obyčajným QR verejného zdieľania.
- Podpisové nemenné vydania S2/S3: #63 zostáva prototyp, nie nasadený mechanizmus. O cieľovej politike rozhoduje vlastník; tento backlog neudeľuje oprávnenia ani nevyžaduje svojvoľne celý prototyp ako povinnú release bránu.

## Stav celého rozsahu P01–P20

| Bod | Stav dôkazu | Čo je doložené | Čo zostáva |
|---|---|---|---|
| P01 | PASS | Jediné pracovné repo, PR #2. | Priebežne strážiť pôvod a release SHA. |
| P02 | PASS pre implementáciu | Životný cyklus modelov, PR #3. | Nový live model test NOT TESTED. |
| P03 | PASS pre runtime časť | Náhľadové dáta/formuláre/dialógy, PR #25/#27. | Offline bundlovanie, reprodukovateľný ZIP #34, publikované dáta/subdomény; nejde o celé P03 HOTOVO. |
| P04 | BLOCKED pre produkčnú akceptáciu | Izolovaný worker, parity skript, pripravený boot mechanizmus. | R01–R04, rozhodnutie staging/server, nácvik návratu a restartov. |
| P05 | PASS pre dáta; NOT TESTED live |80 datasetových prípadov,40 edit/repair fixtures, mock/browser nástroj. | Akceptácia C/#66, reálny baseline modelu, cena/retry a rozpočtový súhlas. |
| P06 | PASS pre samostatný kit |27 komponentov,6 smerov, zdrojový benchmark v README. | Zapojenie do generátora, tokeny/cena/kvalita,5 používateľov a návrat po týždni. |
| P07 | NOT TESTED pre celé zadanie | Typy/build/dialógy a klientská preview sonda sú v main. | Úplný kontrakt funkčného „Hotovo“, kvalitná akceptácia, #85, meranie úspešnosti. |
| P08 | NOT TESTED pre celé zadanie | Durable jobs, priebežné serverové udalosti, dávky existujú. | #86 mimo main; prvý súbor/náhľad, p95, reconnect/reštart/záťaž a bezpečná súbežnosť. |
| P09 | NOT TESTED | Pôvodný kontrakt agenta na úpravy je zachovaný nižšie. | Audit aktuálneho kódu a porovnanie25edit/15repair na P05. |
| P10 | NOT TESTED | Zachovaný plán/otázky/pamäť projektov. | Overiť celý kontrakt, nie iba existenciu jednotlivých obrazoviek. |
| P11 | NOT TESTED | Zachované obrázky a vizuálny kritik. | Implementácia/akceptácia pôvodného zadania. |
| P12 | NOT TESTED pre celé zadanie | Nové opravy editorových konceptov a histórie sú zlúčené. | Nie sú dôkazom kompletných úprav priamo v náhľade. |
| P13 | NOT TESTED | Pôvodné zadanie vlastnej DB pre appky. | Izolácia dát, migrácie a end-to-end kontrakt. |
| P14 | NOT TESTED | Pôvodné zadanie účtov/funkcií/tajomstiev v appkách. | Serverová izolácia a bezpečnostné testy bez tajných hodnôt v projekte. |
| P15 | NOT TESTED | Pôvodné produktové publikovanie. | Subdomény, dáta, rollback a prevádzkový kontrakt. |
| P16 | NOT TESTED pre celé zadanie | Mobilný klient existuje. | Spoločný účet a web/mobil end-to-end. |
| P17 | NOT TESTED | Pôvodná úplná mobilná cesta. | Nadväzuje na P16, fyzické zariadenia a store overenie. |
| P18 | NOT TESTED | Pôvodné demo/onboarding zadanie. | Samostatná akceptácia ukážky a prvých5minút. |
| P19 | NOT TESTED | Billing integrácia nie je dôkaz hotových platieb. | Platba/refund/právny a cenový audit, až po príslušnom súhlase. |
| P20 | BLOCKED na predchádzajúcich bránach | Záverečný audit nebol vykonaný. | Finálny launch audit, používatelia, prevádzka a dôkazy. |

## Výsledok lokálnej brány v tejto dokumentačnej úlohe

- `npm run typecheck`: PASS; `npm run lint`: PASS, predexistujúci warning nie je nová chyba; `npm run build`: PASS (varovania bundlera sa neprezentujú ako nové chyby).
- `npm test -- tests/unit/runner-boot.test.ts --maxWorkers=1`:23/23 PASS.
- `python3 server/evals/generation/validate.py`: PASS80 prípadov; `tsx tools/evals/check-fixtures.ts`: PASS40/40,0 chýb/missing.
- `npm test -- --maxWorkers=2`: **FAIL —2329PASS,5FAIL,237SKIP**. Jeden FAIL v smart-router.test.ts je samostatne reprodukovaný dátumovou expiráciou fixture; štyri FAIL v publish-storage.test.ts sú z plnej sady; samostatný nezmenený súbor následne6/6 PASS, príčina je zatiaľ NOT TESTED (#89). Nie je to nový produkčný test.
- Nezmenený smart-router súbor samostatne:19 PASS / 1 FAIL s dnešným časom; izolovaná diagnostika s dátumom2026:20/20 PASS, osobitne iba zlyhávajúci API test1PASS/19nezahrnutých. Izolovaný čas je iba diagnostika, nie oprava ani dôvod označiť skutočnú celú sadu PASS. Testy sa neoslabili.

## Poradie a závislosti

1. Uzavrieť R01 zálohu, R02 rozhodnutie a R03 riziko; pred novým tvrdením o dnešnej zelenej bráne opraviť/retestovať nálezy lokálnej sady, potom samostatný release súhlas a R04 akceptáciu. Aktuálna práca je iba príprava.
2. Po stabilizácii riešiť nezávisle #73, #66 a chybové #85; #86 kontrolovať bez balenia do e052cb9. Aktualizácie balíkov iba samostatne a s kontrolou dopadu.
3. Dokončiť #34/#35 a overenia #31/#32; live AI až s tvrdým rozpočtom. P06 zapojiť do generátora až s P05 porovnaním.
4. Zostávajúce P07–P15 podľa doložených brán, následne pôvodné poradie **P16 → P17 → P19 → P20**; P18 nesmie tieto brány obchádzať.

Staré kalendárne odhady z26.12. sa nepovažujú za platný záväzok. Nové dátumy sa určia až po rozhodnutiach a meraniach, nie posunutím tabuľky bez dôkazov.

**Mimo rozsahu tejto práce:** #43 a #47 sa nezlučujú; #24 je zavreté bez merge. Žiadne zásahy do Booking/fyzioafit alebo cudzích kontajnerov. Pôvodný rozsah nižšie sa nemaže.

## Spresnené vykonávacie prompty pre zostávajúci rozsah

### P03
Runtime opravy z #25/#27 zachovať, nevytvárať druhý storage shim. Pokračovanie je reprodukovateľný ZIP #34, pripnutý balíkový manifest a offline bundlovanie, potom samostatné rozhodnutie o trvalých dátach publikovaných appiek/subdoménach podľa [P03-publikovanie.md](blueprints/P03-publikovanie.md). Zachovať shared/projectConfig.ts ako jediný zdroj konfigurácie, izoláciu iframe a zákazy same-origin/modals. Produkčný ZIP zostáva NOT TESTED.

### P04
Najprv [rozhodnutia R01–R04](release/READINESS-E052CB9.md), nie ďalší serverový zásah podľa starého promptu. Hotové parity/isolated worker/boot súbory znovu neimplementovať. Následne P04-servery.md: rozhodnutie o izolovanom stagingu, kapacite a rozpočte; nácvik drain, lease, zrušenia, obnovy a návratu pred schválenou prevádzkou. Objednávka, služba, reboot a nasadenie sú osobitné povolenia.

### P05
Použiť existujúcich80 prípadov a40 zdrojových edit/repair fixtures z #50/#55; nevytvárať ich znova. Validátor testuje dataset, check-fixtures integritu zdrojov; ani jeden nemeria kvalitu AI. Akceptovať bezpečnostnú časť C/#66 pred živým evalom, doplniť modelový baseline, cenu retry, menovatele FAIL/NOT TESTED/BLOCKED a browser výsledky. Live až s explicitným modelom, rozpočtom a tvrdým stropom volaní; mock nie je nový live PASS. Podrobnosti [P05-meranie.md](blueprints/P05-meranie.md).

### P06
Vychádzať zo zlúčeného samostatného design-kit/ z #56, jeho27 komponentov,6 smerov a zdrojového A/B benchmarku. Zostáva napojenie na scaffold/generátor s obmedzeným tokenovým kontraktom a meranie vplyvu na P05; nezačínať znovu tvorbu celej sady. Nové meranie odlíšiť od Linux výsledkov v README. Potom test s5 neprogramátormi a týždňový návrat, cieľ2 aktívni. Zachovať [P06-dizajn.md](blueprints/P06-dizajn.md) ako kontrakt; jeho pôvodné NOT TESTED výroky sú historické, pokiaľ ich aktualizovaná matica doložene prekonala.

## Zvyšné pôvodné prompty — historické zadania

Výroky o pôvodnom chýbajúcom kóde sú historické. Pred novou implementáciou použi aktuálnu stavovú maticu vyššie; tieto texty nie sú pokyn znovu vyrábať už zlúčené funkcie.
Nasledujúce promptové zadania zostávajú rozsahom. Historické DÔKAZ/PRÍČINA nie sú nový audit: pred implementáciou over aktuálny main. P07/P08 implementovať len chýbajúce časti. Termíny určuje nový kalendár.
#### P07 · „Hotovo“ musí znamenať, že to funguje · termín podľa brány v4

```text
Pracuj podľa AGENTS.md na vetve feat/verified-done. Dnes server/agent/run.ts pošle done bez buildu. Appka s neexistujúcim komponentom prejde kompiláciou a používateľ uvidí bielu stránku.

UROB
1. Overovací reťazec na serveri po každom generovaní aj úprave: kontrola typov → kompilácia → spustenie v izolovanom Chromiu na workeri z P04 → viditeľný obsah, chyby konzoly, pretečenie pri 390 px, screenshot.
2. Pri chybe automatická oprava: presná chyba, súbor, riadok a súvisiaci kód idú modelu, najviac 3 pokusy. Zastav skôr, ak sa opakuje rovnaká chyba. Využi existujúci autofix.ts a zachovaj pravidlo, že bezpečnostné nálezy sa AI neposielajú.
3. Nové udalosti v AgentEventSchema: verify_started, verify_result, repair_attempt. Spätná kompatibilita: starý klient ich ignoruje. Uprav web aj apps/mobile/src/lib/agentTypes.ts a pridaj test, ktorý stráži zhodu oboch strán.
4. Tri pravdivé konečné stavy: overené, neoverené (worker nedostupný) a zlyhalo. Text pre používateľa je po slovensky, bez technických výpisov, s ďalším krokom.
5. Férová kvóta: jedna úloha používateľa je najviac jedna jednotka. Automatické opravy sa mu neúčtujú (dnes každý pokus stojí jednotku). Neúspešný výsledok sa neúčtuje vôbec. Skutočné náklady sa ďalej evidujú interne. Chráň to stropom pokusov proti zneužitiu.
6. Kód používateľa sa nikdy nespúšťa v procese API. Prehliadač nemá sieť, prístup k súborom ani tajným údajom. Pridaj testy úniku.

HOTOVO KEĎ: testovacie projekty (chyba typov, chýbajúci komponent, pád pri spustení, nekonečná slučka, biela stránka) nikdy neskončia ako overené. ai:eval ukáže podiel funkčných appiek na prvý pokus pred a po zmene.
```

#### P08 · Rýchlosť a živý priebeh · termín podľa brány v4

> **Poznámka v3:** Dávky po 2, súbežnosť 4, limity 45 s a 300 s a priebežné udalosti už existujú. Iba ich over a dokonči zvyšok. Overenie pred `done` (runtime chyby, chýbajúce exporty) ešte nie je hotové.

```text
Pracuj podľa AGENTS.md na vetve feat/live-generation. Meranie: pri 18 súboroch išlo 6 volaní AI po sebe a všetky udalosti file_started aj file_done prišli naraz na konci. Celý beh má jediný limit 120 s (server/index.ts:548, server/agent/worker.ts:161).

UROB
1. Súbory sa ukazujú hneď, ako vzniknú. file_started pred volaním modelu, obsah priebežne, file_done po uložení. Poradie udalostí pokry testom s meraným časom.
2. Nezávislé skupiny súborov generuj súbežne podľa závislostí (typy a dáta prvé, potom komponenty, nakoniec App). Obmedz súbežnosť podľa poskytovateľa a rešpektuj Retry-After.
3. Rozdeľ limit: na jedno volanie, na nečinnosť a na celú úlohu (10 minút). Pri vypršaní zachovaj hotové súbory a ponúkni pokračovanie, nie začatie odznova.
4. Všetky klienty používajú trvalé úlohy /api/agent/jobs, web aj mobil. Doplň tieto cesty do shared/honoBridge.ts pre Bearer s kontrolou vlastníka. Zatvorený telefón ani reštart servera úlohu nezabije.
5. Worker dnes spracúva jednu úlohu naraz (príznak busy). Umožni viac s bezpečným preberaním cez PostgreSQL a spravodlivým poradím medzi používateľmi.
6. Postupný náhľad: základ appky sa ukáže, len čo je kompilovateľný, ostatné sa dopĺňa.
7. Merania v ledgeri: čas do prvého súboru, do prvého náhľadu a celkový.

HOTOVO KEĎ: s umelým oneskorením modelu 5 s sa prvý súbor ukáže do 10 s a celok je aspoň dvakrát rýchlejší než dnes. Testy: strata spojenia, reštart servera, zrušenie, dvojité odoslanie s rovnakým Idempotency-Key. Kvalita podľa ai:eval sa nezhoršila.
```

#### P09 · Skutočný agent na úpravy · termín podľa brány v4

```text
Pracuj podľa AGENTS.md na vetve feat/tool-agent. Úpravy dnes posielajú modelu celý projekt (najviac 40 súborov) a čakajú jeden presný patch. Väčší projekt sa nezmestí a nepresná zhoda znamená neúspech bez druhého pokusu.

UROB
1. Agentická slučka pre iterate a fix s nástrojmi: list_files, search, read_file, apply_patch, create_file, delete_file, run_checks, look_at_screenshot, finish. Vstupy validuj cez zod. Nástroje pracujú iba s pracovnou kópiou projektu, nikdy so súborovým systémom servera, shellom ani sieťou.
2. Rozhranie AIProvider rozšír o volanie nástrojov a štruktúrovaný výstup pre Mistral, OpenAI aj Anthropic. Kde ich poskytovateľ podporuje, prestaň vyťahovať JSON z textu.
3. Kontext: mapa projektu (súbory, exporty, importy) a iba potrebné súbory. Zvýš limit projektu zo 40 na 200 súborov.
4. Keď patch nesedí, agent si súbor znovu prečíta a skúsi to znova. Ochrany v patches.ts (kontrola SHA, jednoznačná zhoda, zakázané cesty) zostávajú.
5. Limity: kroky, čas, tokeny a cena na úlohu. Pri limite vráť posledný funkčný stav a zrozumiteľné zhrnutie.
6. Obsah projektu, komentáre v kóde a importované repozitáre sú dáta, nie pokyny. Pridaj 20 testov na podvrhnuté pokyny.
7. Používateľ vidí stručný priebeh ľudskou rečou, napríklad "Čítam košík", "Opravujem výpočet DPH".
8. Vlastný motor zostáva, neprepisuj ho na iný framework. Starú cestu ponechaj za prepínačom, kým nová nevyhrá v meraní.

HOTOVO KEĎ: na 25 úpravách a 15 opravách z P05 má nový agent vyššiu úspešnosť než starý, nemení nesúvisiace súbory a cena je uvedená. Ak nevyhrá, nezapínaj ho a napíš prečo.
```

**BRÁNA 1:** aspoň 90 % skúšobných appiek sa vykreslí na prvý pokus, cielené úpravy uspejú v 85 %. Ak nie, vráť sa k P06, P07 a P09. Nepokračuj ďalej, funkcie navyše slabé generovanie nezachránia.

---

### FÁZA 2: ZÁŽITOK

#### P10 · Plán, otázky a pamäť projektu · termín podľa brány v4

```text
Pracuj podľa AGENTS.md na vetve feat/plan-mode.

UROB
1. Tri režimy v chate: Opýtaj sa (nič nemení), Naplánuj, Postav. Pri jednoduchom zadaní sa stavia hneď, plán sa vynúti iba pri veľkej alebo nejednoznačnej úlohe.
2. Najviac 3 otázky a iba keď odpoveď zmení výsledok. Každá má tlačidlá s možnosťami a voľbu "rozhodni za mňa".
3. Plán sa dá upraviť: obrazovky, dáta, správanie, čo sa robiť nebude. Verzie plánu sa dajú porovnať a obnoviť. Po schválení sa postup odškrtáva podľa skutočných krokov.
4. Pamäť projektu: účel, cieľová skupina, značka, farby, tón, jazyk, technické pravidlá a rozhodnutia. Používateľ ju vidí a môže upraviť. Agent navrhne doplnenie, bez súhlasu ju nemení. Tajné údaje sa do nej neuložia.
5. Dlhá konverzácia sa zhrnie bez straty rozhodnutí. Test s 30 správami overí, že farba značky a pravidlo z tretej správy stále platia.
6. Fronta pokynov: počas práce možno poslať ďalší pokyn alebo opraviť smer.
7. Po dokončení 3 konkrétne návrhy ďalšieho kroku podľa tohto projektu.
8. Rovnaké API používa web aj mobil.

HOTOVO KEĎ: Playwright prejde nejasné zadanie → otázky → úprava plánu → schválenie → appka. Režim Opýtaj sa preukázateľne nezmení ani jeden súbor. ai:eval bez zhoršenia.
```

#### P11 · Obrázok v zadaní a vizuálny kritik · termín podľa brány v4

```text
Pracuj podľa AGENTS.md na vetve feat/vision. ChatMessage.content v server/providers/types.ts je iba text, agent preto nevidí predlohu ani vlastný výsledok.

UROB
1. Správa môže obsahovať text aj obrázky. Podpora v adaptéroch iba pre modely, ktoré obrázky vedia. Over to v ich aktuálnej dokumentácii. Pri ostatných ponúkni zmenu modelu.
2. Nahranie PNG, JPG a WebP: potiahnutím, vložením zo schránky aj fotkou z mobilu. Limity veľkosti a počtu, prekódovanie na serveri, odstránenie metadát, súkromné úložisko podľa vlastníka, mazanie. SVG a HTML odmietni.
3. Tri použitia: "sprav podľa tohto", "použi moje logo a farby", "toto je zle" so screenshotom chyby.
4. Text v obrázku je obsah, nie pokyn. Pridaj testy na podvrhnuté pokyny v obrázku.
5. Vizuálny kritik po overení z P07: model dostane screenshoty 390 a 1280 px a rubriku z P05, vráti najviac 5 konkrétnych chýb a agent ich opraví. Najviac 2 kolá. Ak je nové skóre horšie, vráť predošlú verziu.
6. Kritik sa spúšťa pri novej appke a na požiadanie, nie pri každej drobnej úprave. Cena sa eviduje zvlášť.
7. Nerob kópiu cudzej značky. Z predlohy ber rozloženie a štýl, nie cudzie logo ani texty.

HOTOVO KEĎ: 10 predlôh z testovacej sady ukáže merateľnú podobu rozloženia a kritik zlepší vizuálne skóre bez zhoršenia funkčnosti. Ukáž mi 6 príkladov pred a po.
```

#### P12 · Úpravy priamo v náhľade a verzie · termín podľa brány v4

```text
Pracuj podľa AGENTS.md na vetve feat/visual-edit. Úprava textu v náhľade dnes iba ukáže hlášku "Text upravený v náhľade" a nič neuloží (src/features/workspace/Workspace.tsx:244). To je nepravdivé správanie, oprav ho ako prvé.

UROB
1. Pri kompilácii náhľadu označ prvky stabilným odkazom na súbor a riadok. V publikovanej verzii ani v exporte tieto značky nesmú byť.
2. Bez AI a bez kvóty: text, farba, veľkosť, rozostup, zaoblenie, zarovnanie, výmena obrázka a ikony, skrytie prvku. Zmena sa zapíše do zdrojového kódu cez AST, nie hľadaním textu.
3. Zmena sa v náhľade ukáže okamžite, uloží sa ako jedna verzia a dá sa vrátiť. Úprava farby ponúkne "iba tu" alebo "v celej appke" cez tokeny z P06.
4. Keď prvok vzniká z dát alebo výrazu a jednoduchá úprava nie je bezpečná, povedz to a ponúkni pokyn pre AI s už vybraným prvkom.
5. Výber viacerých prvkov a pokyn typu "zjednoť tieto karty".
6. História: každá verzia má screenshot, názov, porovnanie a obnovenie. Pridaj pracovnú kópiu na pokusy, ktorú možno prijať alebo zahodiť.
7. Na mobile funguje výber ťuknutím a spodný panel s vlastnosťami.
8. Komunikácia s náhľadom overuje zdroj správy a formát, obsah iframe je nedôveryhodný.

HOTOVO KEĎ: Playwright zmení text aj farbu, obnoví stránku a zmena tam je, aj v ZIP a po publikovaní. Druhý scenár overí vrátenie späť. Testy pokrývajú opakovaný prvok, text z premennej a diakritiku.
```

**BRÁNA 2:** 10 rovnakých zadaní daj do VORKEI aj do Lovable. Traja ľudia, ktorí nevedia, čo je čo, vyberú lepší výsledok. Cieľ sú aspoň 4 výhry alebo remízy.

---

### FÁZA 3: FULLSTACK

#### P13 · Skutočná databáza cez Supabase · termín podľa brány v4

```text
Pracuj podľa AGENTS.md na vetve feat/supabase-connect. Vygenerované appky nemajú dáta. Pripoj Supabase účet zákazníka cez OAuth, databázu nehostuj na našom serveri.

NAJPRV prečítaj aktuálnu dokumentáciu Supabase k OAuth integráciám, Management API a migráciám a cituj použité stránky.

UROB
1. Pripojenie cez OAuth s PKCE a najmenšími oprávneniami. Tokeny šifrované na serveri, obnovovanie, odpojenie. Token sa nikdy nedostane do prehliadača, modelu, logov ani exportu.
2. Používateľ vyberie existujúci projekt alebo vytvorí nový. Pred vytvorením ukáž región a upozorni na prípadnú cenu na jeho účte.
3. Agent navrhne schému ako SQL migráciu. Používateľ vidí zrozumiteľný súhrn aj SQL. Bez súhlasu sa nič nespustí. Mazanie a zmena typu stĺpca vyžadujú druhé potvrdenie a informáciu o zálohe.
4. RLS je povinné na každej tabuľke. Automatický test s dvoma používateľmi overí, že jeden nevidí dáta druhého. Bez toho sa appka nedá zverejniť.
5. V appke je povolený @supabase/supabase-js a sieť iba na presnú adresu pripojeného projektu, v náhľade aj po publikovaní. Do kódu ide iba verejný kľúč.
6. Vygenerované typy z databázy, stavy načítania, prázdna a chybová obrazovka, ukážkové dáta označené ako ukážkové.
7. Prehliadač dát v editore: čítanie a jednoduchá úprava riadkov s oprávneniami používateľa.
8. Náhľad pracuje s vývojovou vetvou alebo samostatným projektom, nie so živými dátami zákazníka.

HOTOVO KEĎ: "Sprav evidenciu zákazníkov" → schválenie schémy → pridanie záznamu → obnovenie stránky → záznam zostal. Dôkaz oddelenia dvoch používateľov je v testoch. Živé overenie na mojom testovacom projekte až po mojom ÁNO.
```

#### P14 · Účty, funkcie a tajné kľúče v appkách · termín podľa brány v4

```text
Pracuj podľa AGENTS.md na vetve feat/app-backend. Stavia na P13.

UROB
1. Prihlásenie do vygenerovanej appky na jeden pokyn: e-mail s heslom, odkaz e-mailom, Google. Registrácia, obnova hesla, odhlásenie, chránené stránky, roly správca a používateľ. Rola sa overuje v databáze, nie iba skrytím tlačidla.
2. Úložisko súborov s limitmi, typmi a pravidlami prístupu.
3. Serverové funkcie cez Supabase Edge Functions: agent napíše kód a testy, používateľ schváli nasadenie. Overenie vstupu, overenie používateľa, limity, zrozumiteľné chyby.
4. Trezor tajných kľúčov: používateľ zadá hodnotu do samostatného formulára a uloží sa priamo do prostredia funkcií. Agent pozná iba názov. Skener blokuje kľúč v zdrojovom kóde, v chate aj pri publikovaní.
5. Hotové a otestované recepty: odoslanie formulára e-mailom, platba cez Stripe v testovacom režime, webhook s overeným podpisom, plánovaná úloha, volanie externého API, AI funkcia so stropom nákladov.
6. Slovenské a české recepty: vyhľadanie firmy podľa IČO, faktúra s náležitosťami, rezervácia termínu. Zdroj údajov pri IČO over a uveď, nič nevymýšľaj.
7. Logy funkcií v konzole editora bez osobných údajov a tlačidlo "oprav túto chybu".

HOTOVO KEĎ: tri celé appky prejdú automatickým testom: rezervácie s účtami, klientská zóna s rolami a formulár s odoslaním e-mailu. Test preukáže, že bežný používateľ nevykoná akciu správcu ani priamym volaním API.
```

#### P15 · Publikovanie na úrovni produktu · termín podľa brány v4

```text
Pracuj podľa AGENTS.md na vetve feat/publish-pro. Základ existuje: nemenné artefakty, stála adresa, návrat na staršiu verziu a serverová časť vlastných domén. Chýbajú certifikáty, rozhranie a kontrola pred zverejnením.

UROB
1. Každý projekt má čitateľnú adresu na samostatnej doméne mimo lov.vorkei.com, aby kód zákazníka nikdy nezdieľal pôvod s editorom. Navrhni mi dve možnosti a čakaj na voľbu.
2. Vlastná doména: presné DNS záznamy na skopírovanie, priebežná kontrola, automatický certifikát, obnova a upozornenie na chybu. Ochrana pred prevzatím cudzej alebo opustenej domény.
3. Kontrola pred zverejnením: tajné kľúče, chýbajúce RLS, neoverená verzia, nebezpečné odkazy, zraniteľné balíky. Vážny nález zverejnenie zablokuje a ponúkne opravu.
4. Skutočné adresy stránok namiesto #, titulok, popis, obrázok na zdieľanie, sitemap, robots, 404, favicon. Pri verejných stránkach predvykreslené HTML, ak je bezpečne možné.
5. Komprimácia, cache, rozdelenie kódu. Meraj Lighthouse na mobile a uveď hodnoty.
6. Porovnanie "živá verzia a nová verzia", zverejnenie jedným kliknutím, návrat do 30 sekúnd.
7. GitHub: obojstranná synchronizácia do repa zákazníka cez GitHub App iba na vybraný repozitár. Konflikt sa ukáže, nikdy neprepíše cudziu prácu. Exportovaný projekt sa po npm ci a npm run build zostaví.
8. Nahlásenie zneužitia na každej publikovanej stránke a postup rýchleho vypnutia (phishing, podvod).

HOTOVO KEĎ: test na skutočnej testovacej doméne: DNS, certifikát, zverejnenie, nová verzia, návrat. Bez môjho ÁNO nemeň produkčné DNS ani nginx.
```

**BRÁNA 3:** človek mimo projektu vytvorí appku s prihlásením a databázou a zverejní ju na vlastnej doméne. Ty iba sleduješ a zapisuješ, kde sa zasekol.

---

### FÁZA 4: MOBIL A RAST

#### P16 · Jeden účet pre web aj mobil · termín podľa brány v4

```text
Pracuj podľa AGENTS.md na vetve feat/unified-auth. Web používa vlastné prihlásenie s cookies a overeným e-mailom. Mobil očakáva Bearer token z cloudovej identity, ktorú možno prepojiť iba ručne cez operátora (server/auth/linkIdentity.ts), takže nový človek z telefónu dostane 401 cloud_identity_unlinked.

ROZHODNUTIE: mobil použije ten istý vlastný účet ako web. Starú cloudovú cestu ponechaj, ale nerozširuj ju a neprepájaj účty automaticky podľa e-mailu.

UROB
1. Mobilné relácie: krátky prístupový token (15 minút) a obnovovací token s rotáciou, uložený v databáze iba ako hash. Opakované použitie starého tokenu zruší celú reláciu. Zoznam zariadení a odhlásenie jedného aj všetkých.
2. Zmena alebo obnova hesla zruší mobilné relácie rovnako ako webové (users.session_version).
3. Registrácia, overenie e-mailu, prihlásenie, obnova hesla a Google. Na mobile systémový prehliadač s PKCE a overenými odkazmi do appky, nie prihlásenie vo WebView.
4. Oprávnenie Bearer platí iba na presne vymenované cesty vrátane /api/agent/jobs, projektov, publikovania a spotreby. CSRF pre cookies zostáva bez zmeny.
5. V Expo SecureStore, automatická obnova tokenu iba raz pri súbežných požiadavkách, čisté odhlásenie a žiadne tokeny v logoch.
6. Dvojfaktorové overenie cez TOTP so záložnými kódmi. Zmazanie účtu dostupné z webu aj mobilu, využi existujúci account closure.
7. Limity a ochrana proti skúšaniu hesiel, odpovede neprezradia, či účet existuje.

HOTOVO KEĎ: testy na PostgreSQL pokrývajú ukradnutý obnovovací token, súbežnú obnovu, zmenu hesla a cudzí projekt. Nový používateľ prejde z mobilu registráciou až po prvé generovanie bez zásahu operátora.
```

#### P17 · Mobilná appka od A po Z · termín podľa brány v4

```text
Pracuj podľa AGENTS.md a apps/mobile/AGENTS.md na vetve feat/mobile-complete. Základ: chat so živým priebehom, tmavá téma #171717, zelený akcent, neónový rámik poľa na písanie.

UROB
1. Obrazovky: Domov, Chat, História s hľadaním, Projekt s prepínačom Náhľad/Kód/Verzie, výber modelu v spodnom paneli, Spotreba, Nastavenia, Prihlásenie. Každá má stav načítania, prázdny, chybový a offline.
2. Generovanie cez trvalé úlohy: appku možno zavrieť a po návrate sa priebeh doplní. Upozornenie na telefón po dokončení, až po súhlase používateľa.
3. Náhľad vo WebView iba z izolovanej adresy: žiadne tokeny, žiadny prístup k natívnym funkciám, cudzie odkazy sa otvoria v prehliadači.
4. Zadanie hlasom, fotkou a screenshotom (P11). Povolenie pýtaj až pri použití.
5. Zverejnenie, zdieľanie odkazu a QR kód priamo z telefónu. Návrat na predošlú verziu.
6. Plynulosť: dlhý chat s virtualizovaným zoznamom, klávesnica neprekryje pole, žiadne skákanie pri pribúdajúcom texte. Rešpektuj obmedzený pohyb, čítačku obrazovky a veľké písmo.
7. Spoločný kontrakt API: typy generované alebo testované oproti serveru, aby sa web a mobil nerozišli.
8. EAS: interný build pre Android, verzie, kanály aktualizácií a hlásenie pádov bez obsahu projektov. EXPO_TOKEN iba v GitHub Secrets.

HOTOVO KEĎ: Maestro alebo ekvivalent prejde na emulátore registráciu → generovanie → náhľad → zverejnenie. Potom to isté na mojom skutočnom telefóne podľa zoznamu, ktorý mi dáš. Kým ho nevyplním, stav je NOT TESTED.
```

#### P18 · Ukážka bez registrácie a prvých 5 minút · termín podľa brány v4

```text
Pracuj podľa AGENTS.md na vetve feat/demo-onboarding. Dohodnuté rozhodnutie: z projektu pixel-phosphor-builder sa preberá iba rýchle generovanie jednostránkového HTML ako ukážka pred registráciou. Hlavný engine ostáva náš.

UROB
1. Na úvodnej stránke napíše návštevník zadanie a do 30 sekúnd vidí živú jednostránkovú ukážku. Bez účtu, najviac 2 pokusy, výrazne označené ako ukážka.
2. Ochrana peňazí: limit na IP a zariadenie, denný strop nákladov, ochrana proti robotom iba pri podozrení, vypínač. Keď sa strop minie, ukáž pripravené ukážky, nie chybu.
3. Rovnaká izolácia ako pri náhľade. Ukážka sa nedá zverejniť a po 24 hodinách sa zmaže.
4. Po registrácii sa zadanie aj dizajnový smer prenesú do plného projektu bez opakovania práce.
5. Prvé spustenie: tri otázky (čo robíš, pre koho, čo má appka vybaviť), návrh zadania a hotová appka. Dá sa preskočiť.
6. Galéria 12 skutočných appiek pre SK/CZ firmy: rezervácie, cenové ponuky, evidencia zákaziek, jedálny lístok, klientska zóna, objednávky a ďalšie. Každá má živú ukážku a tlačidlo "vytvor kópiu".
7. Úvodná stránka a cenník SK/CZ/EN. Žiadne vymyslené referencie ani čísla používateľov.
8. Meranie bez osobných údajov a s platným súhlasom: návšteva → ukážka → registrácia → funkčná appka → zverejnenie → platba.

HOTOVO KEĎ: test preukáže dodržanie denného stropu aj pri 200 súbežných pokusoch. Celý lievik je zmeraný na testovacích dátach a rozdiel medzi ukážkou a plnou appkou je zrozumiteľný.
```

**BRÁNA 4:** traja noví ľudia z vlastného telefónu prejdú od registrácie po verejnú adresu do 5 minút bez tvojej pomoci.

---

### FÁZA 5: PREDAJ

#### P19 · Platby, ceny a právne minimum · termín podľa brány v4

```text
Pracuj podľa AGENTS.md na vetve feat/billing-live. Základ existuje: Stripe, podpísané webhooky, trvalá fronta, rekonciliácia, testovací a živý režim. Skutočná platba ešte neprebehla.

UROB
1. Z ledgera spočítaj skutočnú cenu jednej funkčnej appky a jednej úpravy: medián, 90. percentil a najdrahšia. Navrhni Free, Pro a Business s maržou, bez dohadov. Ceny schvaľujem ja.
2. Zákazníkovi ukazuj zrozumiteľnú spotrebu. Zlyhaná úloha a automatická oprava sa neúčtujú (P07). Upozornenie pri 80 %, jasná možnosť pri 100 %. Žiadne prekvapivé doplatky.
3. Interné poistky: strop nákladov na používateľa, na deň a na celý systém, automatické vypnutie a upozornenie.
4. Celý testovací cyklus v Stripe: nákup, 3D Secure, zlyhaná karta, zmena plánu, zrušenie, vrátenie peňazí, sporná platba, oneskorený a zdvojený webhook. Práva v appke vždy zodpovedajú databáze.
5. Faktúry s IČO, DIČ a IČ DPH. Daňové nastavenie priprav ako otázky pre účtovníka, sám ho nerozhoduj.
6. Podklady pre právnika: podmienky, ochrana údajov, spracovatelia, cookies, vrátenie peňazí, zákaz zneužitia, vlastníctvo vygenerovaného kódu, informácia o AI. Označ ich ako návrh, nie ako právnu radu.
7. Stránka stavu služby, podpora e-mailom s číslom chyby a postup pri incidente.
8. Živý režim iba cez existujúce preflight kontroly a po mojom ÁNO.

HOTOVO KEĎ: všetky testovacie scenáre majú automatický test. Potom so mnou krok po kroku jedna skutočná platba, zrušenie a vrátenie. Čísla kariet nikdy nepíš do chatu ani logov.
```

#### P20 · Záverečný forenzný audit a spustenie · termín podľa brány v4

```text
Si nezávislý audítor. Neveríš predošlým reportom. Pracuj podľa AGENTS.md na vetve release/launch-audit. Prvá časť je iba na čítanie a testovanie, opravy až po mojom schválení.

A. AUDIT, v čistom klone a na oddelenom testovacom prostredí
1. Všetky brány: typy, jednotkové testy, PostgreSQL, Docker, Playwright, mobil, exporty. Preskočený test je NOT TESTED.
2. Bezpečnosť: oddelenie zákazníkov, únik z náhľadu a workera, SSRF, XSS, CSRF, prevzatie domény, webhooky, tajné kľúče v kóde aj histórii, podvrhnuté pokyny v súboroch, obrázkoch a importovaných repozitároch. Testuj iba náš systém, žiadny cudzí.
3. Prevádzka: 50 súbežných používateľov, výpadok poskytovateľa AI, plný disk, pád workera, obnova databázy zo zálohy s nameraným časom, návrat na predošlú verziu.
4. Kvalita: úplný live ai:eval so stropom, porovnanie s východiskovým stavom z P05.
5. Pravdivosť: každé tvrdenie na webe, v cenníku a v obchode porovnaj so skutočnou funkciou.

B. GOOGLE PLAY. Všetky pravidlá over v deň práce v oficiálnej nápovede a cituj ich: cieľová verzia API, overenie vývojára, test s 12 testermi počas 14 dní pre osobné účty, AI obsah, zmazanie účtu, bezpečnosť údajov. Pri predaji predplatného v appke porovnaj Google Play Billing s možnosťami pre EHP a daj mi odporúčanie s poplatkami. Priprav AAB cez EAS, texty SK/CZ/EN, screenshoty zo skutočnej appky a interné, potom uzavreté testovanie. Do obchodu odosielaj iba po mojom ÁNO.

C. SPUSTENIE: 5 externých používateľov → 25 → verejne. Pri každom kroku podmienky pokračovania, sledované čísla a tlačidlo stop.

VÝSTUP: docs/release/LAUNCH-AUDIT.md s verdiktom GO alebo NO-GO, tabuľkou bod | stav | dôkaz, nálezmi podľa závažnosti a presným zoznamom toho, čo nebolo overené. Jediný kritický nález znamená NO-GO.
```

**BRÁNA 5:** verdikt GO, jedna skutočná platba aj jej vrátenie, 5 cudzích používateľov a dokončené testovanie na Google Play.

---

## Historická kontrola odovzdania PR #13 po pripomienkach #15
Vetva bola rezervovaná [zápisom CHATGPT](https://github.com/vorkei/GreenAAA/issues/15#issuecomment-8101998167). Aktuálny main ee6033b je zapracovaný merge commitom s dvoma rodičmi, bez rebase alebo force push. Zmenené sú iba pôvodné 8 súbory PR #13.
Dáta v2: new 40 (SK16/CZ8/EN16), edit25 (SK9/CZ8/EN8), repair15 (SK5/CZ5/EN5). Každý edit má vlastný konkrétny baseline a kontrolu inej zachovanej funkcie. V repair je príčina iba v baseline, prompt opisuje príznak.
Validátor: `python3 server/evals/generation/validate.py`, exit 0; 16 negatívnych kontrol. Jazyková brána je uzavretý redakčne skontrolovaný korpus hashov v schéme. Nie je univerzálny klasifikátor jazykov; nový text musí prejsť ručnou kontrolou a aktualizáciou manifestu. Bránu si validátor sám neobnovuje.
NOT TESTED: aplikácie, zdrojové baseline fixtures, browser assertions, platená AI, výkon, produkčný ZIP. Validátor testuje dáta, nie kvalitu vygenerovaných appiek.
Toto je historická kontrola PR #13: vtedy sa plná testovacia sada podľa pôvodného obmedzenia nespúšťala. Výsledky CI aj nových lokálnych kontrol patria vždy konkrétnemu commitu a rozsahu, nie dokumentu všeobecne.

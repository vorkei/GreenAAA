# VORKEI / GreenAAA — MASTER BACKLOG
Verzia 4, 26. 12. 2026. Posledné opätovné čítanie main pred backlogom: `f9319c57ee46729fd4a47b17caf997c1a8938cca`.
Predošlá verzia zostáva v histórii gitu. Existencia kódu nie je nový live test.

## Aktuálny stav a opravy v3
P01 a P02 sú podľa vlastníka nasadené; produkcia používa mistral-large-latest s reasoning low, Codestral skončil ako predvolený. Produkčný stav sme nečítali: **NOT TESTED nezávisle**. [docs/STAV.md:10](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/docs/STAV.md#L10) stále hovorí o nenasadenej verzii; je zastaraný voči aktuálnemu hláseniu vlastníka, v tomto PR ho podľa zadania nemeníme.
26. 12. živé Pomodoro vzniklo na prvý pokus a jedna úprava uspela (hlásenie vlastníka). Dva prípady nie sú dôkaz celkovej kvality.
Zlúčené PR overené cez GitHub: [#2](https://github.com/vorkei/GreenAAA/pull/2), [#3](https://github.com/vorkei/GreenAAA/pull/3), [#6](https://github.com/vorkei/GreenAAA/pull/6), [#10](https://github.com/vorkei/GreenAAA/pull/10).
P07/P08 sa nezačínajú od nuly: [server/agent/run.ts:135](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/server/agent/run.ts#L135) volá verifyBeforeDone pred done; [server/agent/prompts.ts:443](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/server/agent/prompts.ts#L443) spracúva súbežné dávky; [server/agent/run.ts:98](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/server/agent/run.ts#L98) posiela priebežné udalosti.
P03 čísla 708 kB/0,4 s a P06 31 ms z v3 nie sú nové merania. npm download skončil ENOTFOUND; výsledky sú NOT TESTED.

## Stav P01–P20
| Bod | Stav | Dôkaz | Zostáva |
|---|---|---|---|
| P01 | HOTOVO | PR #2, [AGENTS.md:3](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/AGENTS.md#L3) | overovať deploy parity |
| P02 | HOTOVO | PR #3, [docs/STAV.md:5](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/docs/STAV.md#L5); deploy hlási vlastník | nezávislý live dôkaz NOT TESTED |
| P03 | ČIASTOČNE | [server/sandbox/builder.ts:129](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/server/sandbox/builder.ts#L129) a blueprint P03 v tomto PR | bundlovanie a offline/CSP/browser/export |
| P04 | ČIASTOČNE | [deploy/compose.sandbox.yaml:19](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/deploy/compose.sandbox.yaml#L19) a blueprint P04 | nový server a rollback nácvik |
| P05 | ČIASTOČNE | nové cases/schema/validate v tomto PR, PASS validátor | zdrojové baseline fixtures a eval runner |
| P06 | ČIASTOČNE | blueprint P06; [server/agent/prompts.ts:50](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/server/agent/prompts.ts#L50) | implementácia a benchmark |
| P07 | ČIASTOČNE | PR #10; [server/agent/run.ts:135](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/server/agent/run.ts#L135) | browser gate a regresie opráv |
| P08 | ČIASTOČNE | [server/agent/prompts.ts:443](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/server/agent/prompts.ts#L443), [server/agent/run.ts:98](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/server/agent/run.ts#L98) | latency p95/reconnect/záťaž |
| P09 | NOT TESTED | [docs/MASTER-BACKLOG.md:282](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/docs/MASTER-BACKLOG.md#L282) — požiadavka v main, nie dôkaz dokončenia | overiť existujúce časti a dokončiť pôvodný prompt nižšie |
| P10 | NOT TESTED | [docs/MASTER-BACKLOG.md:306](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/docs/MASTER-BACKLOG.md#L306) — požiadavka v main, nie dôkaz dokončenia | overiť existujúce časti a dokončiť pôvodný prompt nižšie |
| P11 | NOT TESTED | [docs/MASTER-BACKLOG.md:324](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/docs/MASTER-BACKLOG.md#L324) — požiadavka v main, nie dôkaz dokončenia | overiť existujúce časti a dokončiť pôvodný prompt nižšie |
| P12 | NOT TESTED | [docs/MASTER-BACKLOG.md:341](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/docs/MASTER-BACKLOG.md#L341) — požiadavka v main, nie dôkaz dokončenia | overiť existujúce časti a dokončiť pôvodný prompt nižšie |
| P13 | NOT TESTED | [docs/MASTER-BACKLOG.md:365](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/docs/MASTER-BACKLOG.md#L365) — požiadavka v main, nie dôkaz dokončenia | overiť existujúce časti a dokončiť pôvodný prompt nižšie |
| P14 | NOT TESTED | [docs/MASTER-BACKLOG.md:385](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/docs/MASTER-BACKLOG.md#L385) — požiadavka v main, nie dôkaz dokončenia | overiť existujúce časti a dokončiť pôvodný prompt nižšie |
| P15 | NOT TESTED | [docs/MASTER-BACKLOG.md:402](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/docs/MASTER-BACKLOG.md#L402) — požiadavka v main, nie dôkaz dokončenia | overiť existujúce časti a dokončiť pôvodný prompt nižšie |
| P16 | NOT TESTED | [docs/MASTER-BACKLOG.md:426](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/docs/MASTER-BACKLOG.md#L426) — požiadavka v main, nie dôkaz dokončenia | overiť existujúce časti a dokončiť pôvodný prompt nižšie |
| P17 | NOT TESTED | [docs/MASTER-BACKLOG.md:445](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/docs/MASTER-BACKLOG.md#L445) — požiadavka v main, nie dôkaz dokončenia | overiť existujúce časti a dokončiť pôvodný prompt nižšie |
| P18 | NOT TESTED | [docs/MASTER-BACKLOG.md:463](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/docs/MASTER-BACKLOG.md#L463) — požiadavka v main, nie dôkaz dokončenia | overiť existujúce časti a dokončiť pôvodný prompt nižšie |
| P19 | NOT TESTED | [docs/MASTER-BACKLOG.md:487](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/docs/MASTER-BACKLOG.md#L487) — požiadavka v main, nie dôkaz dokončenia | overiť existujúce časti a dokončiť pôvodný prompt nižšie |
| P20 | NOT TESTED | [docs/MASTER-BACKLOG.md:505](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/docs/MASTER-BACKLOG.md#L505) — požiadavka v main, nie dôkaz dokončenia | overiť existujúce časti a dokončiť pôvodný prompt nižšie |

Mobil je podľa zadania prototyp jednej obrazovky bez prihlásenia; funkčný test NOT TESTED. Poradie **P16 → P17 → P19 → P20** zostáva.
API, runner a worker musia mať **rovnaký commit**, navyše zaznamenať image digest. Nezhoda blokuje prijímanie úloh.

## Závislosti a súbežná práca
| Práca | Závisí od | Čo môže druhý agent robiť súbežne |
|---|---|---|
| P03 | pripnutý manifest | fixtures a browser merania |
| P04 | cena a kapacita | dokumentácia, rollback návrh bez servera |
| P05 dáta | nezávislé | dataset a offline validácia |
| P05 live | P03, P04, rozpočet | recorded/mock reporty |
| P06 | P05 baseline pre meranie | tokeny a komponentový kontrakt |
| P07/P08 | audit hotových častí | regresné scenáre |
| P09–P12 | P05 baseline | usability a vizuálne fixtures |
| P13–P15 | bezpečnostný návrh | integračné návrhy bez tajomstiev |
| P16 → P17 → P19 → P20 | predchádzajúce brány | dokumentácia a offline scenáre |
Vetva fix/generator-scaffold-state a PR #11 sú mimo tejto práce.

## Kalendár podľa skutočného postupu
Nové odhady, nie potvrdenie výsledku; neúspešná brána posúva naviazané termíny.
| Termín | Práca | Brána |
|---|---|---|
| 26. 12. 2026 | P01/P02 deploy hlásený vlastníkom; podklady P03–P06 | nezávislý live dôkaz NOT TESTED |
| 27.–31. 12. | implementácia P03, rozhodnutie P04, P05 fixtures | offline publikovanie bez CDN |
| 1.–8. 1. 2027 | P04 runner + P05 baseline | commit parity, timeout/rollback/browser |
| 9.–14. 1. | P06 implementácia | benchmark a prístupnosť |
| 15.–22. 1. | test s 5 neprogramátormi + návrat po týždni | aspoň 2 používajú appku ďalší týždeň |
| 15.–31. 1. | dokončiť P07/P08/P09 | merané render/úpravy |
| február | P10–P12 | uložené funkčné úpravy |
| marec | P13–P15 | izolovaný fullstack |
| apríl | P16, potom P17, P18 | účet a mobilné end-to-end scenáre |
| máj | P19, potom P20 | platba/refund a finálny audit |

## Nové úlohy
- ZIP: konfigurácia/lockfile/README, čistý build a rovnaký snapshot ako GitHub. [src/services/export/projectZip.ts:85](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/src/services/export/projectZip.ts#L85) dokazuje balenie, nie čistý build.
- Zavádzajúce tlačidlá: inventár CTA → výsledok; neimplementovanú funkciu označiť a deaktivovať. NOT TESTED.
- Interný účet vlastníka: serverové oprávnenia, audit a explicitné účtovanie, žiadny klientsky bypass.
- Preveriť odpočet **2 jednotiek za úpravu**: reprodukcia, idempotency, ledger a refund pri zlyhaní. Úloha, nie potvrdená chyba.
- SSH heslá a TLS 1.0/1.1: overovacie úlohy P04, NOT TESTED.

## Spresnené vykonávacie prompty
### P03
Vykonaj [P03-publikovanie.md](blueprints/P03-publikovanie.md). Obnov maticu, nie čísla v3. Pin manifest používa policy/prompt/builder/image/ZIP/GitHub. Bez uvoľnenia CSP; browser render, offline, dialog/router/chart, negatívny import a limit artefaktu. Zhodný snapshot. Neznámy balík odmietnuť. Výstup s príkazmi/verziami.
### P04
Vykonaj [P04-servery.md](blueprints/P04-servery.md). Potvrď konečnú cenu EÚ; žiadna objednávka bez vlastníka. Rootless runner, privátna sieť, bounded fronta a offline worker. API/runner/worker rovnaký commit. Nácvik drain, lease, zrušenie, pád a rollback pred presunom. SSH/TLS najprv overiť.
### P05
Vykonaj [P05-meranie.md](blueprints/P05-meranie.md). Použi existujúcich 80 prípadov; spusti python3 server/evals/generation/validate.py. Vytvor skutočné baseline zdrojové fixtures a dokáž chyby pred opravou. Doplň mock/recorded runner a browser checks. Live až s explicitným rozpočtom a presným modelom. Zahrň neúspechy do menovateľa a cenu retry.
### P06
Vykonaj [P06-dizajn.md](blueprints/P06-dizajn.md). Implementuj semantic tokeny, 27 komponentov a šesť kompozične odlišných štýlov. Tailwind compile-time; rovnaká fixture A/B proti vlastnému CSS. Zmeraj cold/warm, gzip, RSS a tokeny. Po P06 test s 5 neprogramátormi a týždňový návrat, cieľ 2 aktívni.

## Zvyšné pôvodné prompty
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

## 8. Čo teraz vedome nerobíme

Spoločná úprava viacerých ľudí naraz, trhovisko šablón, SSO a SOC 2, vlastný hosting databáz, generovanie natívnych mobilných appiek a ďalšie frameworky. Lovable niektoré z nich má. Ty ich potrebuješ, až keď ti ľudia platia za základ. Nový projekt popri tomto backlogu je najväčšie riziko celého plánu.

## 9. Týždenný panel: päť čísel

| Číslo | Dnes | Prečo |
|---|---|---|
| Appky funkčné na prvý pokus | nemerané, doplní P05 | hlavná kvalita |
| Čas do prvého náhľadu (medián) | nemerané, doplní P08 | dojem |
| Cena jednej funkčnej appky | nemerané, doplní P05 | marža |
| Úspešnosť cielených úprav | nemerané, doplní P05 | dôvera |
| Zverejnené appky za týždeň | nezistené | skutočná hodnota pre zákazníka |

## 10. Zdroje

- [Mistral: modely a dátumy vypnutia](https://docs.mistral.ai/models)
- [Lovable: zoznam zmien](https://docs.lovable.dev/changelog), [testovanie](https://docs.lovable.dev/features/testing), [testovanie v prehliadači](https://docs.lovable.dev/features/browser-testing), [prechod na TanStack Start](https://lovable.dev/blog/building-apps-using-tanstack-start), [technologický základ](https://lovable.dev/faq/capabilities/tech-stack/lovable-nextjs-support)
- [Supabase: OAuth integrácia](https://supabase.com/docs/guides/integrations/build-a-supabase-oauth-integration), [Supabase for Platforms](https://supabase.com/docs/guides/integrations/supabase-for-platforms)
- [Google Play: AI obsah](https://support.google.com/googleplay/android-developer/answer/14094294), [voľba platobného systému](https://support.google.com/googleplay/android-developer/answer/17161464)
- Stav projektu: `docs/BACKLOG.md`, `docs/DEPLOY-RUNBOOK.md`, `docs/todoerik.md` v repe enginu

## 11. Rozhodnutia vlastníka (26. 12. 2026)

1. **Kontrola starých vetiev upstream sa odkladá po nasadení.** Z 12 vetiev zo zoznamu v `docs/sync-upstream-branches-2026-12-25.md` som overil iba zoznam súborov a jeden platobný commit (`fix/stripe-checkout-recovery`, prekrytý novším kódom). Nič som neprenieslo. Vykonať po nasadení, s testami každej vetvy, nie iba porovnaním súborov.
2. **Prekrytý nadpis v jednej vygenerovanej appke neblokuje nasadenie.** Pomodoro v tmavom režime pri 390 px (`DM-1-390-dark.png`) prekrýva prepínač nadpis. Pravidlo pre nové generovanie je v `server/agent/prompts.ts` (hlavička sa pri 390 px zalomí, nie prekrýva). Uložený výstup sa neopravuje.

## 12. Odložené po nasadení (26. 12. 2026)

- Kontrola starých vetiev upstream (sekcia 11, bod 1).
- Prekrytý nadpis v už vygenerovanej tmavej appke pri 390 px (sekcia 11, bod 2).
- Zrušenie zastaraného nasadenia LOV-DEVIL-BUILDER-2026: archivácia a mazanie vetiev až po nasadení.

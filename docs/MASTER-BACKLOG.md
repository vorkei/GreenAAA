# VORKEI / GreenAAA: master backlog od A po Z

Verzia 3, 25. 12. 2026, po živých testoch AI (výsledky: `docs/evals/live-2026-12.md`). Základ: engine `vorkei/LOV-DEVIL-BUILDER-2026`, `main` na commite `71257a0` (PR #108 pribudol počas auditu, týka sa iba testovacích platieb), a mobilná vetva `vorkei/GreenAAA` na `80fe367`. Porovnávacia latka: Lovable.

## Ako to používať

1. Prompty spúšťaj v poradí P01 až P20, každý v **novom** okne Claude Code v priečinku `/Users/vorkei/GreenAAA/GreenAAA`.
2. Skopíruj celý blok, alebo po P01 napíš iba: `Vykonaj P05 z docs/MASTER-BACKLOG.md`.
3. Ďalší prompt spusti, až keď je PR predošlého zelený a zlúčený.
4. Na konci každej fázy je **brána**. Kým neprejde, ďalšia fáza nezačína.
5. Produkciu mení agent iba po tvojom výslovnom ÁNO v tom istom okne.

---

## 1. Verdikt

**Základ je silný, kvalita vygenerovaných appiek nie.** Bezpečnosť, testy, verzie, účty, kvóty a nasadenie sú na slušnej úrovni a engine beží na `lov.vorkei.com`. Lovable ťa však poráža v tom, čo zákazník vidí ako prvé: ako appka vyzerá, či funguje na prvý pokus a či má databázu a prihlásenie.

Preto backlog nezačína novými funkciami. Najprv opraví dve časované chyby, potom zavedie meranie a až potom zlepšuje generovanie.

**Najnaliehavejšie: Mistral vypína Codestral 31. 12. 2026.** `codestral-latest` je v tvojom `server/.env.example` aj v README ako predvolený model. Čo je nastavené v produkcii, neviem, tajné nastavenia nevidím. Ak je tam Codestral, generovanie prestane fungovať na Silvestra.

## 2. Diagnostika enginu: čo som naozaj spustil

| Kontrola | Výsledok | Dôkaz |
|---|---|---|
| Jednotkové testy | **PASS** | 1 806 prešlo, 236 preskočených (potrebujú PostgreSQL alebo Docker), 0 zlyhalo |
| Typy, build frontendu | **PASS** | `tsc --noEmit` čistý, `vite build` prešiel |
| Zraniteľnosti v produkčných balíkoch | **PASS** | `npm audit --omit=dev`: 0 |
| Produkcia žije | **PASS** | `lov.vorkei.com/api/health` vrátil 200, AI `mistral`, worker `active` |
| Model po 31. 12. | **FAIL** | `codestral-latest` v `.env.example:6`, `runtime.ts:13`, `smartRouter.ts:65`; v zozname modelov je aj Devstral, ktorý Mistral vypol už 31. 7. |
| Publikovaná appka s ikonami alebo grafmi | **FAIL** | build hlási `ok`, no verejná stránka je **biela**: knižnice sa ťahajú z `esm.sh` a pravidlá v `server/publish/public.ts:35` ich blokujú |
| „Hotové“ znamená funkčné | **FAIL** | `run.ts` pošle `done` bez buildu. Aj samotný build prepustí chybu typov, chýbajúci komponent aj pád po spustení |
| Dizajnové možnosti generátora | **FAIL** | `prompts.ts:44` povoľuje iba React, hoci sandbox už pozná ikony, grafy, Radix aj animácie. Tailwind sa nespracuje vôbec |
| Živý priebeh generovania | **FAIL** | pri 18 súboroch išlo 6 volaní AI po sebe a všetky súbory sa ukázali naraz až na konci |
| Časový limit | **RIZIKO** | celých 6 volaní sa musí zmestiť do 120 s (`index.ts:548`, `worker.ts:161`) |
| Úprava textu priamo v náhľade | **FAIL** | `Workspace.tsx:244` ukáže „Text upravený v náhľade“, ale zmenu nikam neuloží |
| Meranie kvality generovania | **CHÝBA** | existuje iba 150 zadaní na rozpoznanie zámeru, nič nemeria výslednú appku |
| Obrázok v zadaní | **CHÝBA** | `ChatMessage.content` je iba text |
| Databáza a prihlásenie vo vygenerovanej appke | **CHÝBA** | `@supabase/supabase-js` aj sieť sú zakázané |
| Trvalé AI úlohy z mobilu | **CHÝBA** | `/api/agent/jobs` nie je medzi cestami povolenými pre Bearer v `shared/honoBridge.ts:7` |
| GreenAAA a engine | **ROZCHÁDZA SA** | `main` v GreenAAA zaostáva o 7 PR po jednom dni; jediný konflikt pri spojení je `.github/workflows/ci.yml` |
| Živá kvalita AI, ceny a latencia | **NOT TESTED** | nemám kľúč k modelu a repo žiadne merania neobsahuje |

**Overené riešenie bielych stránok:** tú istú kombináciu (ikony, grafy, animácie, Radix, router) som zabalil lokálne. Mala 708 kB, zostavila sa za 0,4 s a pod rovnakými pravidlami publikovania sa vykreslila. Tailwind sa vygeneroval za 31 ms. Kontrola typov trvala 1,8 s, potrebovala 242 MB pamäte a chýbajúci komponent zachytila.

## 3. Porovnanie s Lovable

| Oblasť | Lovable dnes | VORKEI dnes | Rieši |
|---|---|---|---|
| Overenie výsledku | testy pravidiel a kontrola v skutočnom prehliadači so screenshotmi | iba kompilácia, až po „hotovo“ | P05, P07 |
| Dizajn | Tailwind, shadcn/ui, dizajn systémy | vlastné CSS bez komponentov a ikon | P06, P11 |
| Plánovanie | upraviteľný plán, otázky, chat bez zmien kódu | plán sa ukáže, upraviť sa nedá | P10 |
| Dlhá práca | jedna úloha až 10 hodín | 120 sekúnd | P08, P09 |
| Backend | vstavaná PostgreSQL, účty, úložisko, funkcie | žiadny | P13, P14 |
| Priama úprava náhľadu | áno | nefunguje, iba to hlási | P12 |
| Publikovanie | bezpečnostná kontrola pred zverejnením, vlastné domény | statický web, bez certifikátov pre domény | P15 |
| Mobil | vlastná appka pre Android aj iOS; natívne appky generuje od 17. 12. 2026 (beta) | prototyp jednej obrazovky | P16, P17 |
| **Kde môžeš vyhrať** | anglický globálny produkt, kreditový model | slovenčina a čeština, šablóny pre SK/CZ firmy, platíš iba za výsledok, ktorý funguje, dáta v EÚ | P07, P18, P19 |

## 4. Rozhodnutia, na ktorých plán stojí

1. **Jediné pracovné repo je GreenAAA.** Po P01 je LOV-DEVIL-BUILDER-2026 iba archív. Dve živé kópie enginu by si už o týždeň nevedel spojiť.
2. **Jeden webový frontend (`src/`) a jeden mobilný (`apps/mobile`).** Kópia UI v Lovable (`vorkeeei`) a `demo/` sa ďalej nevyvíjajú.
3. **Engine sa neprepisuje na iný agentový framework.** Prevezmeme osvedčené princípy: nástroje, trvalé úlohy, izolované spúšťanie a merania. Prepis by zahodil 1 800 testov bez úžitku pre zákazníka.
4. **Vygenerované appky zostávajú React + Vite**, pribudne Tailwind, komponenty a router. Prechod na serverové vykresľovanie nie je teraz priorita.
5. **Databáza cez Supabase účet zákazníka**, nie na tvojom serveri. Nenesieš cudzie dáta ani náklady.
6. **Kompilácia, kontrola typov a prehliadač patria na samostatný server.** Produkčný VPS mal podľa tvojej dokumentácie 1 vCPU, 2 GB RAM a takmer plný disk.
7. **O modeli rozhoduje meranie z P05**, nie dojem ani značka.
8. **Hosting:** nikdy tím `h4ck3d` na Verceli. Produkčné poistky zostávajú zapnuté.

## 5. Kalendár a brány

Odhady rátajú s jedným človekom a AI agentom. Dátumy sú plán, nie sľub. Keď brána neprejde, posúva sa všetko za ňou.

| Fáza | Termín | Prompty | Brána: ideme ďalej, iba ak platí |
|---|---|---|---|
| **0. Záchrana** | 26. 12. – 3. 1. | P01, P02 (**nasadiť do 29. 12.**), P03, P04 | AI beží bez Codestralu; publikovaná appka s ikonami a grafom sa vykreslí |
| **1. Kvalita** | 4. 1. – 31. 1. | P05, P06, P07, P08, P09 | aspoň 90 % skúšobných appiek sa vykreslí na prvý pokus bez chyby; nič s chybou typov nedostane „hotovo“; cielená úprava uspeje v 85 % |
| **2. Zážitok** | 1. 2. – 14. 2. | P10, P11, P12 | v slepom teste 10 zadaní proti Lovable aspoň 4 výhry alebo remízy |
| **3. Fullstack** | 15. 2. – 21. 3. | P13, P14, P15 | cudzia osoba vytvorí appku s prihlásením a databázou a zverejní ju na vlastnej doméne |
| **4. Mobil a rast** | 22. 3. – 18. 4. | P16, P17, P18 | nový človek z telefónu: registrácia → appka → verejná adresa do 5 minút bez pomoci |
| **5. Predaj** | 19. 4. – 16. 5. | P19, P20 | jedna skutočná platba aj vrátenie peňazí, 5 cudzích používateľov, dokončený test na Google Play |

Percentá v bránach sú moje návrhy. Po prvom meraní v P05 ich uprav podľa skutočnosti, nie naopak.

## 6. Čo musíš urobiť ty, agent to nemôže

| Kedy | Úloha |
|---|---|
| **Dnes** | Zmaž GitHub token, ktorý si poslal do chatu. |
| **Dnes** | Zisti model v produkcii (príkaz pod tabuľkou). |
| Pred P01 | Prepni GreenAAA aj LOV-DEVIL-BUILDER-2026 na súkromné, ak chceš builder predávať. Pri súkromnom repe skontroluj limit minút GitHub Actions. |
| Pred P04 | Schváľ mesačný náklad na druhý server. |
| Pred P05 | Dodaj kľúč aspoň k jednému ďalšiemu poskytovateľovi AI a strop na merania, napríklad 20 €. |
| Pred P13 | Vytvor OAuth aplikáciu v Supabase. |
| Pred P17 | Expo účet a `EXPO_TOKEN` v GitHub Secrets. |
| Pred P19 | Právnik alebo účtovník: podmienky, ochrana údajov, DPH. |
| Pred P20 | Účet Google Play na s.r.o. a overenie vývojára. |

```bash
ssh root@2.29.52.59 "grep -E '^(MISTRAL_MODEL|AI_DEFAULT_MODEL|AI_FALLBACK_MODELS|AI_SMART_ROUTER)=' /opt/lov-devil/.env; echo -n 'Mistral agent nastaveny: '; grep -c '^MISTRAL_AGENT_ID=.' /opt/lov-devil/.env"
```

Príkaz nevypíše žiadny kľúč. Ak ukáže `codestral`, P02 nasaď do 29. 12. Ak je na konci `1`, model je nastavený v konzole Mistralu a treba ho skontrolovať tam.

---

## 7. Prompty

### FÁZA 0: ZÁCHRANA

#### P01 · Jedno repo, jedny pravidlá · 26. 12. — HOTOVO (PR #2, merge `89e3024`)

> **Poznámka v3:** Bod 6: vetva `feat/fix-plan-json-stability` už je na origin s prácou z 25. 12. Iba over, že obsahuje opravy generovania, a nezakladaj novú vetvu.

```text
Si vedúci inžinier projektu VORKEI. Zjednoť engine a mobil do repa vorkei/GreenAAA. Implementuj hneď, nepýtaj si schválenie plánu.

DÔKAZ: GreenAAA/main je 6c11550, engine v LOV-DEVIL-BUILDER-2026/main je o niekoľko PR ďalej a stále sa hýbe.

UROB
1. Pridaj remote upstream = https://github.com/vorkei/LOV-DEVIL-BUILDER-2026.git, stiahni ho a na vetve chore/sync-engine zlúč aktuálny upstream/main bežným merge. Žiadny squash, rebase ani force push, história musí zostať.
2. Zlúč do nej aj origin/feat/fix-plan-json-stability (mobil ju už obsahuje). V server/agent a server/providers zachovaj opravy generovania aj novinky z upstream. Známy konflikt je .github/workflows/ci.yml: ponechaj verziu z upstream (pripnuté SHA akcií, obe inštalácie Chromia).
3. Vypíš otvorené vetvy upstream, ktoré nie sú v main, a pri každej navrhni preniesť alebo zahodiť. Sám ich nezlučuj.
4. V deploy/vps-redeploy.sh vylúč apps/ z rsync a doplň test.
5. Vytvor AGENTS.md a CLAUDE.md s jediným riadkom @AGENTS.md. AGENTS.md obsahuje:
   - jediné pracovné repo je GreenAAA; web je src/, mobil apps/mobile, engine server/
   - značka pre používateľa je VORKEI, interné názvy forge/lov-devil sa nepremenúvajú; pozadie #171717, zelený akcent
   - každá úloha má vlastnú vetvu a PR do main; do main nič priamo
   - najprv test, ktorý zlyhá, potom oprava; testy sa neoslabujú ani nepreskakujú
   - stavy iba PASS, FAIL, BLOCKED, NOT TESTED, vždy s príkazom a výstupom
   - tajné kľúče sa nečítajú, nevypisujú ani necommitujú
   - produkcia, .env na serveri, migrácie na serveri a platené AI volania iba po výslovnom ÁNO v danom okne
   - nikdy Vercel tím h4ck3d; produkčné poistky v server/production.ts sa nevypínajú
   - brána pred PR: npm run typecheck, npm test, npm run build, pri UI aj Playwright a pohľad na screenshot 390 a 1280 px
   - záverečný report: čo sa zmenilo, dôkazy, čo nie je overené, ďalší krok
6. Ulož tento súbor ako docs/MASTER-BACKLOG.md. Do docs/BACKLOG.md daj hore odkaz, že platí nový. Oprav v README tvrdenia, ktoré už neplatia (loopback pilot, manuálne CI).

HOTOVO KEĎ: celá brána prešla, CI aj Mobile CI sú zelené na poslednom commite PR, git log obsahuje commity oboch repozitárov. Otvor PR a nezlučuj ho.
```

#### P02 · Odchod od Codestralu · 27. – 28. 12., nasadiť do 29. 12. — HOTOVO v kóde (PR #3, merge `bd0bd3d`); nasadenie čaká na ÁNO

> **Poznámka v3:** Produkcia má `MISTRAL_MODEL=codestral-latest` bez zálohy. Víťaz z merania zatiaľ nie je: `mistral-large-latest` s `MISTRAL_REASONING_EFFORT=low` prešiel 1 z 2 behov, medium 0 z 2, small 0 z 2 (`docs/evals/live-2026-12.md`). Opravy generovania a nový model nasadiť naraz, iba po tvojom ÁNO. Pridaj do lifecycle tabuľky Mistral Medium 3.5 a Large 3 s vypnutím 30. 4. 2027 (overiť voči `/v1/models`, nie z pamäte).

```text
Pracuj podľa AGENTS.md na vetve fix/model-lifecycle. Mistral vypína codestral-latest a codestral-2508 dňa 31. 12. 2026 bez náhrady. Devstral 2 je vypnutý od 31. 7. 2026.

NAJPRV over aktuálne modely a názvy na https://docs.mistral.ai/models a cituj, čo si našiel. Nevychádzaj z pamäti.

DÔKAZ V KÓDE: server/.env.example:6, README.md:63, server/providers/runtime.ts (MISTRAL_CHOICES), server/providers/smartRouter.ts (typ SmartModelId, CASCADE, riadok 65), server/usage/costEstimator.ts, 7 testovacích súborov.

UROB
1. Odstráň vypnuté modely z ponuky, routera, cenníka aj príkladov. Predvolený nech je aktuálny silný všeobecný model Mistralu, lacný model iba na krátke vysvetlenia a zhrnutia.
2. Oprav router: vytvorenie novej appky nesmie ísť na najslabší model len preto, že zadanie má menej než 280 znakov (dnes pravidlo short_prompt).
3. Pridaj server/providers/lifecycle.ts: tabuľka model → dátum vypnutia → náhrada, so zdrojom. Pri štarte vypíš varovanie 60 dní vopred. Po dátume vypnutia model neponúkaj a používateľovi vráť zrozumiteľnú chybu.
4. Pridaj npm run ai:models-check: porovná nastavené modely s oficiálnym zoznamom poskytovateľa, bez generovania textu a bez výpisu kľúča.
5. Uložené projekty a voľby používateľov so starým modelom presmeruj na náhradu, nič nesmie spadnúť.
6. Zálohový poskytovateľ: adaptéry OpenAI a Anthropic už existujú, sú vypnuté. Pokry testom prepnutie pri vypnutom modeli a pri chybe 429 a 5xx. Zapnutie nechaj na mňa.

PRODUKCIA: priprav mi presné príkazy na zmenu MODEL premenných, kontrolu a návrat späť. Kontajner treba znovu vytvoriť, nie iba reštartovať. Nič nespúšťaj bez môjho ÁNO.

HOTOVO KEĎ: vyhľadanie "codestral|devstral" nájde iba lifecycle tabuľku, jej testy a históriu v docs; brána prešla; po mojom ÁNO prejde na produkcii jedno skutočné vygenerovanie appky a jedna úprava.
```

#### P03 · Koniec bielych stránok po publikovaní · 29. – 31. 12.

```text
Pracuj podľa AGENTS.md na vetve fix/publish-parity. Appka s lucide-react alebo recharts sa skompiluje ako ok, ale na verejnej adrese je biela.

PRÍČINA: server/sandbox/builder.ts označí tieto balíky ako external a načíta ich z https://esm.sh. Pravidlá CSP v server/publish/public.ts:35 povoľujú iba vložený skript.

ROZHODNUTIE: neuvoľňuj CSP a nepridávaj esm.sh do publikovania. Balíky zabaľ priamo do výsledku. Overené: ikony, grafy, animácie, Radix a router majú spolu asi 700 kB a pod dnešnou CSP sa vykreslia.

UROB
1. Najprv napíš test, ktorý dnes zlyhá: skompiluje appku s lucide-react, recharts, framer-motion a @radix-ui/react-dialog, podá ju cez skutočný publikačný listener a v Playwright Chromiu overí viditeľný text a 0 chýb v konzole.
2. Povolené balíky nainštaluj v pripnutých verziách a rieš ich cez esbuild lokálne, rovnako v hostiteľskom režime aj v Docker workeri (deploy/Dockerfile.sandbox kopíruje dnes iba react). Žiadny npm install z obsahu používateľa.
3. Zoznam povolených balíkov nech je na jednom mieste, z ktorého čerpá policy, builder, Docker obraz aj prompt generátora. Pridaj react-router-dom (HashRouter alebo MemoryRouter), odstráň three.js duplicitu a nepoužívané balíky.
4. Náhľad, zdieľanie aj publikovanie používajú ten istý výstup. esm.sh zmizne z builder.ts aj share/routes.ts.
5. Jasná chyba pri neznámom balíku: názov a najbližšia povolená alternatíva. Limit 2 MB zachovaj a otestuj.
6. Už publikované appky: read-only skript nech vypíše, ktoré odkazujú na esm.sh a treba ich znovu publikovať. Nič nemeň.

HOTOVO KEĎ: test z bodu 1 prejde pre náhľad, zdieľanie aj publikovanie, prejdú Docker testy izolácie a v kompilovanom výstupe nie je žiadna externá adresa skriptu.
```

#### P04 · Druhý server, dohľad a zálohy · 1. – 3. 1.

```text
Pracuj podľa AGENTS.md na vetve ops/build-worker. Produkčný VPS má podľa docs/todoerik.md 1 vCPU, 2 GB RAM a takmer plný disk. Kontrola typov malej appky potrebuje asi 250 MB a prehliadač ďalšie stovky MB, preto patria inam.

NAJPRV iba na čítanie: zisti na serveri aktuálny stav disku, pamäte, kontajnerov a vek poslednej overenej zálohy. Vypíš tabuľku, nič nemaž.

UROB
1. Navrhni samostatný pracovný server pre kompiláciu, kontrolu typov a prehliadač. Porovnaj dve veľkosti a aktuálnu cenu z oficiálneho cenníka. Čakaj na moje ÁNO pred akýmkoľvek nákladom.
2. Existujúci runner (deploy/compose.sandbox.yaml, SANDBOX_RUNNER_URL a token) uprav tak, aby bezpečne bežal na inom stroji: súkromná sieť, rotovateľný token, žiadny verejný port. Rootless Docker, bez siete v kontajneroch, limity pamäte, CPU, procesov a času.
3. Nový typ úlohy "verify" s vlastnou frontou: maximálna súbežnosť, časový limit, zrušenie a zrozumiteľná odpoveď pri preťažení. Keď worker nebeží, produkt funguje ďalej a stav hlási ako neoverené, nie ako úspech.
4. Všetko nastavenie nového servera ako kód v deploy/worker/ s postupom obnovy od nuly.
5. Dohľad: kontrola dostupnosti API, publikovaných stránok, workera, fronty, disku nad 80 % a veku zálohy nad 26 hodín. Upozornenie e-mailom cez existujúci Resend. V upozornení nesmú byť obsahy projektov.
6. Uprataj disk iba podľa zoznamu, ktorý mi najprv ukážeš a schválim.

HOTOVO KEĎ: nácvik na lokálnom Dockeri prešiel (úspech, vypršanie času, zabitý worker, plná fronta), test obnovy je zdokumentovaný a produkcia sa bez môjho súhlasu nezmenila.
```

**BRÁNA 0:** generovanie funguje bez Codestralu a appka s ikonami a grafom má viditeľný obsah na verejnej adrese.

---

### FÁZA 1: KVALITA GENEROVANIA

#### P05 · Meranie kvality: bez neho iba hádame · 4. – 8. 1.

```text
Pracuj podľa AGENTS.md na vetve feat/generation-evals. Repo má 150 zadaní na rozpoznanie zámeru (server/evals/intent-cases.json), ale nič nemeria, či je vygenerovaná appka dobrá. Vytvor merací systém. Generátor v tejto úlohe nemeň.

UROB
1. Dataset server/evals/generation/: 40 zadaní na novú appku (24 SK/CZ, 16 EN: rezervácie, CRM, e-shop, faktúry, dashboard, landing page, interný nástroj, hra), 25 úprav hotového projektu a 15 opráv skutočných chýb. Každé má 3 až 6 kontrolovateľných očakávaní, napríklad "pridanie položky zvýši počet v zozname".
2. Spúšťač npm run ai:eval s režimami: mock (zadarmo, v CI), recorded (prehratie uložených odpovedí) a live. Live vyžaduje --max-eur, ukazuje priebežnú cenu a pri strope sa zastaví.
3. Automatické skóre každej appky: platný výstup, 0 chýb typov, build, viditeľný obsah v Chromiu, 0 chýb v konzole, žiadne pretečenie pri 390 px, kontrola prístupnosti axe, splnené očakávania cez Playwright, čas do prvého súboru, celkový čas, tokeny a cena.
4. Vizuálne skóre: screenshoty 390 a 1280 px hodnotí iný model než ten, ktorý generoval, podľa pevnej rubriky (hierarchia, rozostupy, kontrast, konzistencia, obsah). Vyber 10 náhodných na moje ručné hodnotenie a ukáž zhodu modelu so mnou.
5. Výstup: JSON pre stroj a jedna HTML stránka pre mňa so screenshotmi vedľa seba, porovnanie dvoch behov a zoznam zhoršení.
6. CI: mock beh pri každom PR do server/agent, server/providers a server/sandbox.

PRED LIVE behom mi ukáž odhad ceny a čakaj na ÁNO. Potom zmeraj východiskový stav na 2 až 3 modeloch rovnakými zadaniami.

HOTOVO KEĎ: existuje docs/evals/baseline.md so skutočnými číslami, rozptylom a cenou za appku a odporúčaním modelu. Čo sa nemeralo, je NOT TESTED.
```

#### P06 · Dizajn, za ktorý sa netreba hanbiť · 9. – 14. 1.

> **Poznámka v3:** Pevný počet 12 až 18 súborov je zrušený (plán má najviac 14, `MAX_PLAN_FILES`). Nevracaj ho.

```text
Pracuj podľa AGENTS.md na vetve feat/design-foundation. Vygenerované appky vyzerajú obyčajne, lebo server/agent/prompts.ts:44 povoľuje iba React a Tailwind triedy sa pri kompilácii nespracujú.

UROB
1. Tailwind 4 priamo v kompilácii, bez siete a bez CDN. Overené: vygenerovanie štýlov trvá desiatky milisekúnd. Rovnaký výsledok v náhľade, publikovaní aj ZIP exporte.
2. Vlastná knižnica komponentov v štýle shadcn/ui, asi 30 kusov (tlačidlo, formulár, dialóg, spodný panel, tabuľka s triedením, karty, menu, prázdny stav, skeleton, toast, graf, navigácia...). Komponenty sú súbory v projekte používateľa, dá sa ich upraviť. Prístupné z klávesnice, svetlý aj tmavý režim, dotyk 44 px. Over licencie.
3. Dizajnové tokeny: model najprv vytvorí krátky dizajnový smer (účel, nálada, farby, písmo, hustota, tvar rohov) a z neho súbor tokenov. Komponenty používajú iba tokeny, žiadne náhodné farby.
4. 12 rozdielnych dizajnových smerov ako príklady pre model. Zakáž znaky lacného AI vzhľadu: fialové prechody bez dôvodu, emoji ako ikony, tri rovnaké karty, vymyslené štatistiky a referencie, prázdne frázy.
5. Prepíš SYSTEM_GENERATE: povolené balíky z jedného zoznamu z P03, skutočná navigácia, ikony lucide, obsah v jazyku zadania, správne SK/CZ formáty dátumu, meny a skloňovanie. Zruš pravidlo "presne 12 až 18 súborov": rozsah nech určuje zadanie.
6. Zmeň aj 19 šablón v src/templates/blueprints, aby používali rovnaký základ. npm run templates:verify musí prejsť.

HOTOVO KEĎ: porovnanie cez ai:eval proti východiskovému stavu ukáže lepšie vizuálne skóre a žiadne zhoršenie buildu ani ceny o viac než 20 %. Ukáž mi 10 dvojíc screenshotov pred a po. Každú zmenu promptu verzuj.
```

#### P07 · „Hotovo“ musí znamenať, že to funguje · 15. – 20. 1.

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

#### P08 · Rýchlosť a živý priebeh · 21. – 24. 1.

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

#### P09 · Skutočný agent na úpravy · 25. – 31. 1.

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

#### P10 · Plán, otázky a pamäť projektu · 1. – 4. 2.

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

#### P11 · Obrázok v zadaní a vizuálny kritik · 5. – 9. 2.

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

#### P12 · Úpravy priamo v náhľade a verzie · 10. – 14. 2.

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

#### P13 · Skutočná databáza cez Supabase · 15. 2. – 28. 2.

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

#### P14 · Účty, funkcie a tajné kľúče v appkách · 1. – 10. 3.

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

#### P15 · Publikovanie na úrovni produktu · 11. – 21. 3.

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

#### P16 · Jeden účet pre web aj mobil · 22. – 27. 3.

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

#### P17 · Mobilná appka od A po Z · 28. 3. – 8. 4.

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

#### P18 · Ukážka bez registrácie a prvých 5 minút · 9. – 18. 4.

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

#### P19 · Platby, ceny a právne minimum · 19. – 30. 4.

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

#### P20 · Záverečný forenzný audit a spustenie · 1. – 16. 5.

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

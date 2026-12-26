# P03 — publikovanie
Dátum: 26. 12. 2026. Zdroj kódu: main `f9319c57ee46729fd4a47b17caf997c1a8938cca`.
## Overené rozdiely
- [builder.ts:25–49](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/server/sandbox/builder.ts#L25): mapa CDN; resolver označuje závislosti external (129–142). Náhľad povoľuje esm.sh (223).
- [public.ts:33–36](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/server/publish/public.ts#L33): sandbox allow-scripts, script-src unsafe-inline, connect-src none. Import CDN preto nemá rovnaké podmienky ako náhľad. Dynamické vykreslenie NOT TESTED.
- [share/routes.ts:336–341](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/server/share/routes.ts#L336): zdieľanie povoľuje esm.sh.
- [projectZip.ts:85–108](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/src/services/export/projectZip.ts#L85): ZIP balí zdrojové súbory. Čistá inštalácia exportu NOT TESTED.
- [githubExporter.ts:30–36,74–80](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/server/integrations/githubExporter.ts#L30): GitHub export číta snapshot a overuje fingerprint. Zhoda jeho súborov so ZIP NOT TESTED.

## Meracia matica
Prostredie: macOS 13.7.8 x86_64, Node v24.24.0, izolovaný dočasný priečinok odstránený po pokuse. Nie produkčný server.
Príkaz `npm view lucide-react@0.460.0 version license --json --fetch-retries=0 --fetch-timeout=5000` → exit 1, ENOTFOUND registry.npmjs.org.
Verzie nižšie sú kandidáti podľa existujúcej mapy, nie tvrdenie o najnovších vydaniach. Metadáta treba potvrdiť v oficiálnom npm registri (odkazy, dátum kontroly 26. 12. 2026; download NOT TESTED).

| Kandidát | Oficiálne metadáta | Licencia | raw/gzip bajty | build ms | offline | CSP render |
|---|---|---|---|---|---|---|
| lucide-react@0.460.0 | https://registry.npmjs.org/lucide-react/0.460.0 | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| recharts@2.13.3 | https://registry.npmjs.org/recharts/2.13.3 | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| framer-motion@11.11.17 | https://registry.npmjs.org/framer-motion/11.11.17 | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| react-router@6.28.0 | https://registry.npmjs.org/react-router/6.28.0 | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| @radix-ui/react-dialog@1.1.2 | https://registry.npmjs.org/@radix-ui/react-dialog/1.1.2 | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| všetky spolu | rovnaké piny | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |

## Reprodukcia na Macu
V dočasnom priečinku mimo repa:
```sh
npm init -y
npm install --ignore-scripts --save-exact react@18.3.1 react-dom@18.3.1 lucide-react@0.460.0 recharts@2.13.3 framer-motion@11.11.17 react-router@6.28.0 @radix-ui/react-dialog@1.1.2 esbuild@0.24.0 playwright@1.49.1
npm ls --json > versions.json
```
Pre každý balík samostatne vytvor entry.tsx s createRoot a reálne použitým komponentom: Camera, LineChart s pevnou šírkou/výškou a dvoma bodmi, motion.div, MemoryRouter s useLocation, Dialog.Root s otvoreným obsahom. Kombinácia musí obsahovať všetky. Nepoužiť iba import bez renderu.
Presný build príkaz pre každú entry:
```sh
/usr/bin/time -p npx --no-install esbuild entry.tsx --bundle --minify --format=iife --platform=browser --outfile=bundle.js
wc -c bundle.js
gzip -c bundle.js | wc -c
```
Sedem opakovaní; prvé zvlášť, z ďalších medián/p95. Zapísať npm licencie aj lockfile digest. HTML vloží celý bundle inline; nesmie odkazovať na súbor script src (ten súčasná CSP tiež nepovoľuje). Playwright route musí vrátiť presnú CSP z public.ts:35 ako HTTP hlavičku, blokovať všetky ostatné požiadavky; overiť viditeľné komponenty, otvorenie dialógu, routu, graf a nulové pageerror/CSP violations. Druhý beh v context offline s route.fulfill pre hlavný dokument. Port prideliť OS cez listen(0). Chromium dostupnosť aj tento browser test sú NOT TESTED; nespúšťať platenú AI.
Pred cleanup uložiť výsledky do docs/blueprints; odstrániť dočasný priečinok. Limit celého pokusu 1 GB vrátane browser cache.

## Odporúčaná implementácia
Jeden manifest povolených balíkov: React/DOM, lucide-react, recharts, framer-motion, react-router + react-router-dom rovnakej verzie a explicitný @radix-ui/react-dialog. Žiadny wildcard @radix-ui/*. Rozšírenia iba po meraní licencie, veľkosti a CSP. Generátor, policy, host builder, runner image a export čerpajú tú istú verziu manifestu. Neuvoľňovať CSP.
Jeden vstupný snapshot → jeden build artefakt pre náhľad/zdieľanie/publikovanie; ZIP a GitHub zdrojový export z toho istého snapshotu s rovnakým lockfile, Vite/TS konfiguráciou a README. BrowserRouter nenavrhovať pre statický hosting bez rewrite; použiť hash/memory.
Brána: žiadne CDN requesty; každý povolený balík renderuje offline; limit 2 MB overiť na konkrétnom artefakte vrátane CSS. Dnešné tvrdenie 708 kB/0,4 s z v3 nie je nové meranie.

## Aktualizácia po zlúčení #12 (26. 12. 2026)
Main `ee6033b91fe030cb8175a61b5e2326c75f4f18f1`: [shared/projectConfig.ts:40–67](https://github.com/vorkei/GreenAAA/blob/ee6033b91fe030cb8175a61b5e2326c75f4f18f1/shared/projectConfig.ts#L40) už centrálne dopĺňa chýbajúcu konfiguráciu vrátane ZIP/GitHub ciest podľa hlavičky súboru. P03 nemá implementovať túto opravu znova. Regresné overenie ZIPu stiahnutého z produkcie 1cb0dd8 zostáva NOT TESTED; metadata/bundle/CSP merania vyššie sa touto dokumentačnou aktualizáciou nemenia. Stav nasadenia: [STAV.md:9–19](https://github.com/vorkei/GreenAAA/blob/ee6033b91fe030cb8175a61b5e2326c75f4f18f1/docs/STAV.md#L9).

## Návrh: trvalé dáta publikovaných appiek (26. 12. 2026)
Stav: iba návrh, nič z tejto časti nie je implementované. DNS, certifikát aj správanie v prehliadačoch sú `NOT TESTED`.

### Dnešný stav
- Publikovaná stránka má CSP `sandbox allow-scripts allow-forms` ([public.ts](../../server/publish/public.ts)). Bez `allow-same-origin` má nepriehľadný origin, preto `localStorage` hádže `SecurityError` a dáta neprežijú obnovenie.
- Všetky appky na `/p/…` zdieľajú jeden origin. Pridať tam `allow-same-origin` sa nesmie: appky by si navzájom čítali a prepisovali dáta.
- Hotové je smerovanie `<slug>.<PUBLISH_BASE_DOMAIN>` aj overených vlastných domén ([router.ts](../../server/publish/router.ts)) a tabuľka `publish_slug_tombstones`, ktorá bráni pridelenie starého slugu inému účtu.
- Publikovanie je v produkcii vypnuté (`PUBLICPUBLISH_ENABLED=0`).

### Riešenie
Každá appka má vlastný origin `https://<slug>.<doména-appiek>/`. Prehliadač tým oddelí `localStorage` aj IndexedDB sám, bez náhrady cez `postMessage`.
1. Iba odpoveď pre jednoznačne priradený slug alebo overenú vlastnú doménu dostane `sandbox allow-scripts allow-forms allow-same-origin`. Cesty `/p/<id>/` a `/p/live/<id>/` na spoločnom hostiteľovi ostanú bez neho; pri appke so subdoménou na ňu presmerujú.
2. Ostatok CSP sa neuvoľňuje: `connect-src 'none'`, `form-action 'none'`, `frame-ancestors 'none'`; výslovne pridať `worker-src 'none'`, aby si appka nemohla zaregistrovať service worker a prežiť stiahnutie z publikovania.
3. Server na doménach appiek nikdy nenastavuje cookies a neprijíma prihlásenie. API stavača beží iba na doméne stavača.
4. Prvé zapnutie za samostatným prepínačom, predvolene vypnutým. Návrat = vypnúť prepínač; dáta ostanú v prehliadači, appka ich iba prestane vidieť.

`localStorage` je v jednom prehliadači na jednom zariadení. Rezervácia zákazníka sa majiteľovi nezobrazí. Zdieľané dáta (rezervácie, objednávky) potrebujú serverové úložisko s prístupovými právami, limitmi a ochranou osobných údajov; to je samostatná úloha.

### Potrebné DNS a certifikát
| Položka | Hodnota | Poznámka |
|---|---|---|
| Samostatná registrovaná doména | napr. `<doména-appiek>` | Nie subdoména stavača. Oddelí cookies aj reputáciu pri phishingu. |
| `A` / `AAAA` pre `*.<doména-appiek>` | IP servera publikovania | `AAAA` iba ak server IPv6 naozaj obsluhuje. |
| `A` / `AAAA` pre `<doména-appiek>` | IP servera publikovania | Hlavný publikačný hostiteľ (`PUBLICPUBLISH_BASE_URL`). |
| Certifikát `<doména-appiek>` a `*.<doména-appiek>` | ACME, overenie DNS-01 | Wildcard sa cez HTTP-01 vydať nedá. Token k DNS obmedziť iba na túto zónu. |
| `CAA` | zvolená certifikačná autorita | Obmedzí, kto smie certifikát vydať. |
| Vlastná doména zákazníka | `CNAME` na `<slug>.<doména-appiek>` alebo `TXT` `lov-devil-verify=…` | Overenie už existuje; certifikát pre každú doménu treba doriešiť. |

Na serveri: `PUBLISH_BASE_DOMAIN=<doména-appiek>`, nginx `server_name <doména-appiek> *.<doména-appiek>` so zachovanou hlavičkou `Host`, iba na samostatný publikačný listener 8791.

### Riziká
| Riziko | Opatrenie |
|---|---|
| Appka nastaví cookie pre celú nadradenú doménu a ovplyvní susedné appky | Samostatná doména a zápis do Public Suffix List pred verejným spustením. Zápis trvá týždne a ťažko sa vracia. Do zápisu sú susedné subdomény stále „same-site“. |
| `allow-same-origin` omylom aj na spoločnom hostiteľovi | Rozhodovať podľa priradenia z databázy, nie podľa textu hostiteľa; test pre `/p/…`, neznámy slug a neoverenú doménu. |
| Zmena slugu: nový origin, používateľ „stratí“ dáta | Slug po prvom publikovaní nemeniť, alebo pred zmenou upozorniť a ponúknuť export. |
| Slug alebo vlastnú doménu prevezme iný projekt a prečíta staré dáta | Tombstone platí aj medzi projektmi toho istého účtu. Pri odobratí vlastnej domény poslať `Clear-Site-Data: "storage"`. |
| Nová verzia appky nerozumie starým dátam, aj po vrátení verzie | Generátor už vyžaduje kontrolu typu, rozsahu a verzie kľúča; doplniť test s rollbackom. |
| Prehliadač dáta zmaže (súkromný režim, nedostatok miesta, obmedzenia Safari po dňoch nečinnosti) | V UI nesľubovať zálohu; ponúknuť export do súboru. |
| Osobné údaje na zdieľanom zariadení | Upozornenie pri publikovaní formulára, tlačidlo na vymazanie dát. |
| Phishing na subdoménach | Nahlásenie zneužitia, rýchle stiahnutie, rezervované slugy (`RESERVED_SLUGS`). |

### Brána pred implementáciou
Playwright s dvoma skutočnými subdoménami: dáta prežijú obnovenie, druhá appka ich nevidí, cookie s `Domain=` neprejde (po zápise do PSL), service worker sa nezaregistruje, `/p/<id>/` ostáva bez `allow-same-origin`, stiahnutá appka vráti 404. DNS, certifikát a zapnutie v produkcii iba po výslovnom ÁNO.

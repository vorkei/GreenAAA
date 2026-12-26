# P06 — základ dizajnu
26. 12. 2026. Návrh, bez prevzatia kódu či dizajnu konkurencie.
## Východisko
[server/agent/prompts.ts:50](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/server/agent/prompts.ts#L50) opisuje React/Vite/TS package scaffold. Meranie dnešného generovaného vlastného CSS nemá v tomto PR spustenú vzorku: NOT TESTED.
## Technický základ
Tailwind spracovať pri builde, nikdy CDN runtime. Verziu pripnúť spolu s lockfile po overení kompatibility (aktuálna verzia NOT TESTED). Oficiálne postupy: https://tailwindcss.com/docs/installation/using-vite a https://tailwindcss.com/docs/theme (referencie 26. 12. 2026; implementácia NOT TESTED). Malý vlastný komponentový základ nad explicitnými Radix primitívami; prístupný HTML prvok pred zložitým wrapperom.
Tokeny: bg/surface/text/muted/border/accent/danger/focus, radii, spacing a typography. Konkrétne návrhové light: #ffffff/#f4f4f5/#18181b; dark: #171717/#242424/#fafafa; akcent zelený #22c55e s tmavým textom. Každú kombináciu overiť kontrastom; farby nie sú certifikácia.
Typografia systémová sans, body 16/1.5, label 14/1.4, h1 clamp(1.75rem,4vw,3rem), najviac dve font families a tri váhy. Externé fonty nevkladať. Rozostupy 4,8,12,16,24,32,48,64 px; obsah max 1200 px, mobilné okraje 16 px. Témy cez semantic variables, preferenciu uložiť len ak CSP/storage prostredie dovoľuje; publish sandbox bez same-origin vyžaduje otestovať storage fallback.
Prístupnosť: semantické labely, viditeľný focus, keyboard, reduced motion, bez farby ako jediného signálu. WCAG 2.2 referencie k 26. 12. 2026: https://www.w3.org/TR/WCAG22/ (1.4.3 normálny text 4.5:1; 1.4.11 ne-textové prvky 3:1; 2.5.8 cieľ 24 CSS px s výnimkami). Návrhový cieľ dotyku 44 px. H1 nesmie prekrývať fixed header pri 390 px.
## Komponenty a stavy
Všetky interaktívne prvky: focus, hover, disabled; formuláre navyše invalid. Stav loading ohlásiť bez preskakovania rozloženia. N/A znamená zámerne neaplikovateľný stav.
| Komponent | Vlastnosti | Loading / prázdno / chyba |
|---|---|---|
| Button | variant,size,icon,type | spinner / N/A / retry label |
| IconButton | accessible name | spinner / N/A / tooltip |
| Link | href,external | N/A / N/A / unavailable |
| TextField | label,type,hint | disabled / placeholder / error text |
| Textarea | rows,maxLength | disabled / hint / error |
| Select | options,label | spinner / no options / retry |
| Checkbox | checked,indeterminate | disabled / N/A / invalid |
| RadioGroup | options,value | disabled / no options / invalid |
| Switch | label,checked | pending / N/A / rollback |
| DateField | min,max,locale | disabled / no date / invalid |
| NumberField | min,max,step | disabled / blank / invalid |
| Form | schema,onSubmit | submitting / initial / summary |
| Card | title,actions | skeleton / empty copy / error panel |
| Stat | value,label,trend | skeleton / dash / unavailable |
| Table | columns,sort,selection | skeleton / empty action / retry |
| Pagination | page,total | disabled / hidden / retry |
| Search | query,debounce | pending / no matches / error |
| Tabs | value,panels | skeleton / empty panel / error |
| Dialog | open,title,description | pending / empty content / error |
| Drawer | side,open | pending / empty copy / retry |
| Toast | severity,duration | progress / N/A / assertive error |
| Alert | role,severity | progress / N/A / recovery |
| Skeleton | width,height | animated reduced-motion aware / N/A / N/A |
| EmptyState | title,description,action | N/A / primary state / N/A |
| Progress | value,max,label | indeterminate / zero / failed |
| Chart | data,axes,summary | skeleton / no data / text fallback |
| AppShell | nav,header,main | skeleton / onboarding / recovery |

## Šesť vizuálnych smerov
1. Remeselný: teplá ivory, tmavohnedý text, rust akcent, veľké produktové fotografie iba dodané používateľom; karty a pokojný rytmus.
2. Účtovný: biela/ink/modrá, tabuľkové číslice, hustejšie dáta, jasné súčty, minimálny pohyb.
3. Zdravie: chladná svetlá sage, tmavá zelená, vzdušné sekcie, mäkké rádiusy; žiadne medicínske tvrdenia.
4. Editorial: off-white/čierna, serif iba nadpisy, asymetria a silná typografická hierarchia.
5. Technický: graphite/cyan, jemná mriežka, kompaktnejší shell, ostré rádiusy, jasné stavy.
6. Komunitný: svetlé neutrálne pozadie s coral/indigo akcentom, zaoblené sekcie, priateľská ilustrácia iba vlastná; väčšie CTA.
Každý smer má light/dark variant, zdieľané správanie a kontrastné tokeny. Náhodne meniť akcent nestačí: vybrať aj mierku typografie, hustotu, rádius a kompozíciu.

## Porovnanie buildov
NOT TESTED: download npm v P03 skončil ENOTFOUND; Tailwind ani browser sa tu neinštalovali. Nepreberáme 31 ms z v3.
Mac agent použije rovnakú fixture (AppShell, form, table, dialog, chart), rovnaké dáta a JS piny; verzia A vlastné CSS, B Tailwind a rovnaké komponenty. Pripraviť fixture pred meraním, potvrdiť vizuálnu ekvivalenciu pri 390/1280.
V samostatných dočasných A/B priečinkoch s pripnutými lockfiles:
```sh
node --version
npm --version
npm ci --ignore-scripts
npm ls --json
/usr/bin/time -p npm run build
du -sk dist
find dist -type f -name '*.css' -exec wc -c {} +
find dist -type f -name '*.js' -exec wc -c {} +
```
A používa Vite CSS import, B oficiálny Tailwind Vite plugin. Zopakovať sedemkrát; prvý cold samostatne, warm medián/p95 zo zvyšných. Gzip každej JS/CSS položky, celkový HTML artefakt, RSS a browser pageerrors zaznamenať. Rovnaký strom nie dva rozdielne weby. Inštalačný čas reportovať zvlášť. Čísla patria konkrétnemu Macu, nie produkcii.

## Tokenový kontrakt
Do systémových pokynov vložiť iba ID verzie manifestu, 8 semantic tokenov, 27 názvov komponentov a vybraný style ID. Plné API schémy načítať len pre použité komponenty. Návrhový strop +800 input tokenov; presný tokenizer a reálna spotreba NOT TESTED. Neukladať celú dokumentáciu do každého batchu. Súbory základných komponentov pridať deterministicky do scaffold, AI posiela iba odkazy a props. Zmerať zmenu tokens/latency/quality na rovnakom P05 behu pred zavedením.

## Nadviazanie na nový scaffold a meranie
Main `ee6033b91fe030cb8175a61b5e2326c75f4f18f1` obsahuje spoločný [shared/projectConfig.ts:40–67](https://github.com/vorkei/GreenAAA/blob/ee6033b91fe030cb8175a61b5e2326c75f4f18f1/shared/projectConfig.ts#L40) z #12. Tailwind neskôr doplniť kompatibilne s týmto miestom, nie druhým dopĺňačom konfigurácie. Pre porovnanie použiť dáta v2 z P05 vrátane procesov, reloadu a 390px regresií. Produkcia je 1cb0dd8 podľa [STAV.md:9–12](https://github.com/vorkei/GreenAAA/blob/ee6033b91fe030cb8175a61b5e2326c75f4f18f1/docs/STAV.md#L9); zostavenie CSS, tokeny a browser merania zostávajú NOT TESTED.

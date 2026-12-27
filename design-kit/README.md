# Dizajnový základ VORKEI (P06)

Samostatný balík: tokeny, 27 komponentov a 6 vizuálnych smerov, každý v svetlej aj tmavej téme. **Do generátora ani do appky zatiaľ nie je zapojený.**

## Spustenie

    npm ci
    npm run dev
    npm test

- `/?style=remeselny` až `komunitny`: ukážková stránka smeru, `&theme=dark` tmavá téma
- `/?view=components&style=zdravie`: všetky komponenty a ich stavy
- `npm run tokens`: po zmene `src/tokens.json` vygeneruje `src/tokens.css`
- `npm run compare`: porovnanie buildov

Testy potrebujú prehliadače: `npx playwright install chromium webkit`.

## Smery

| ID | Kompozícia | Písmo nadpisov | Hustota | Rohy |
|---|---|---|---|---|
| `remeselny` | zoznam výrobkov s linkami, formulár vedľa textu | pätkové | stredná | 10 / 18 px |
| `uctovny` | bočné menu, tabuľka, pás čísel | bezpätkové | hustá | 4 / 6 px |
| `zdravie` | jeden úzky stĺpec, jeden krok | bezpätkové | vzdušná | 14 / 26 px |
| `editorial` | veľký nadpis, asymetrický text | pätkové | vzdušná | 0 px |
| `technicky` | bočné menu, spojené panely | neproporcionálne | hustá | 2 / 3 px |
| `komunitny` | farebný blok, nerovnako veľké karty | zaoblené | stredná | plné / 28 px |

## Pravidlá

- Farby iba cez tokeny. Pôvodná paleta Tailwindu je vypnutá, `bg-red-500` nič neurobí.
- Základ je HTML prvok (`dialog`, `select`, `input`, `table`). Radix nebol potrebný, dialóg drží fokus sám.
- Texty sú po slovensky v `src/texts.ts`, iný jazyk sa vkladá cez `KitTexts.Provider`. Čeština a angličtina zatiaľ nie sú.
- Písma sú systémové, nič sa nesťahuje.
- Zväčšenie oproti návrhu: pribudol token `accentText`, bez neho sa nedá zaručiť čitateľné tlačidlo.

## Overené (27. 12. 2026, Linux, Chromium build 1248 a WebKit s profilom iPhone 14)

`npm test`: 168 PASS, 2 vynechané. Vynechané sú dva testy klávesy Tab vo WebKite, Safari ňou bez nastavenia neprechádza odkazy ani tlačidlá.

- kontrast všetkých 12 palét: texty aspoň 4,5 : 1, akcent a fokus aspoň 3 : 1
- axe (WCAG 2.2 A a AA) na 12 ukážkach a 12 galériách, 0 nálezov, navyše otvorený panel
- dotykové ciele aspoň 44 px, výnimkou sú odkazy v texte
- žiadne vodorovné posúvanie pri 320, 390, 768 a 1280 px
- hlavička nezakrýva nadpis pri piatich šírkach
- správanie každého komponentu, klávesnica, návrat fokusu, dvojité odoslanie, obmedzený pohyb

## Porovnanie buildov

Rovnaká appka (hlavička, formulár, tabuľka, dialóg, graf), rovnaké dáta a skripty. A je vlastné CSS, B oficiálny Tailwind plugin. Snímky sú zhodné na pixel pri 390 a 1280 px v troch stavoch.

| | A vlastné CSS | B Tailwind 4.3.5 |
|---|---|---|
| Prvý beh | 984 ms | 932 ms |
| Ďalšie behy, medián zo 7 | 900 ms | 956 ms |
| Ďalšie behy, p95 | 947 ms | 986 ms |
| Pamäť procesu, medián | 188 MB | 196 MB |
| CSS, z toho gzip | 7 962 / 2 249 B | 14 951 / 4 115 B |
| JS, z toho gzip | 146 966 / 47 401 B | 148 542 / 47 952 B |

Inštalácia (`npm ci`) trvala 1,2 s s balíkmi vo vyrovnávacej pamäti, 112 MB na disku. Čísla patria tomuto počítaču (2 jadrá, 8 GB), nie Macu ani produkcii. Surové údaje: `compare/results-linux.json`.

**Záver:** Tailwind stojí okolo 60 ms, 8 MB pamäte a 2,4 kB na prenos. To nie je dôvod ho nepoužiť.

## NOT TESTED

- zapojenie do generátora, vplyv na tokeny, cenu a kvalitu výstupu AI
- fyzický telefón, čítačka obrazovky, Mac, Firefox
- publikovaný sandbox bez `allow-same-origin`
- CI: hlavné CI tento priečinok nespúšťa, testy treba spustiť v ňom

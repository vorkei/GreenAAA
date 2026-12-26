# Stav projektu GreenAAA (26. 12. 2026)

## Čo je hotové
- **P01, jedno repo:** engine a mobilná časť sú v `vorkei/GreenAAA`. Zlúčené cez PR #2 (merge `89e3024`). PR #1 bol už skôr zlúčený.
- **P02, odchod od Codestralu:** tabuľka životného cyklu modelov (`server/providers/lifecycle.ts`), vypnuté modely (Codestral, Devstral) sú mimo ponuky a routera, staré voľby sa presmerujú na `mistral-large`. Nová appka ide na veľký model. Zlúčené cez PR #3 (merge `bd0bd3d`).
- **Opravy generovania:** agent sa za neúspešnú kontrolu nevyúčtuje (`verification_failed` vráti kredit), exportované ZIP projekty sa zostavia aj s nepoužitými premennými (TS6133), generátor pravidlo na hlavičku pri 390 px.
- **Nástroj na kontrolu modelov:** `npm run ai:models-check` porovná nastavené modely s oficiálnym katalógom Mistral. Negeneruje a kľúč nevypisuje.

## Čo beží v produkcii
- `https://lov.vorkei.com` beží na commite `1cb0dd8` (nasadené 26. 12. 2026, 19:30 UTC). API, runner aj worker sú z rovnakého commitu. Dôkazy: issue #15.
- Model je `mistral-large-latest` s `MISTRAL_REASONING_EFFORT=low`. Codestral sa už nepoužíva.
- Návrat: verzia `f9319c5` je na serveri pripravená (API obraz `previous`, zastavený runner, worker).

## Ďalší krok
1. Uvoľniť miesto na serveri: po nasadení je voľných 2,4 GB, disk plný na 94 %.
2. Overiť v produkcii prihlásenie, uloženie projektu a čistý build stiahnutého ZIPu.
3. Interný testovací účet, potom P03 (`docs/MASTER-BACKLOG.md`).
4. Kontrola starých vetiev upstream a oprava prekrytého nadpisu v tmavom režime pri 390 px (rozhodnutia v `docs/MASTER-BACKLOG.md`, časť 11).

## Ako projekt spustiť
Potrebuješ Node.js a npm.

```bash
git clone git@github.com:vorkei/GreenAAA.git
cd GreenAAA
npm install
```

Kľúče nájdeš v `server/.env.example`. Skopíruj ho do `.env` v koreni a doplň `MISTRAL_API_KEY`. Samotný súbor s kľúčmi nikdy necommituj.

- Frontend: `npm run dev` (Vite).
- Backend: `npm run server`.
- Typy a testy: `npm run typecheck`, `npm test`, `npm run lint`.
- Kontrola modelov (bez generovania): `npm run ai:models-check`.

## Čo nie je hotové
Tento projekt je beta prototyp, nie produkčne izolovaná multi-user platforma. Úplný zoznam odložených vecí je v `docs/MASTER-BACKLOG.md`.

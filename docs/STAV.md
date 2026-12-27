# Stav projektu GreenAAA (26. 12. 2026)

## Čo je hotové
- **P01, jedno repo:** engine a mobilná časť sú v `vorkei/GreenAAA`. Zlúčené cez PR #2 (merge `89e3024`). PR #1 bol už skôr zlúčený.
- **P02, odchod od Codestralu:** tabuľka životného cyklu modelov (`server/providers/lifecycle.ts`), vypnuté modely (Codestral, Devstral) sú mimo ponuky a routera, staré voľby sa presmerujú na `mistral-large`. Nová appka ide na veľký model. Zlúčené cez PR #3 (merge `bd0bd3d`).
- **Opravy generovania:** agent sa za neúspešnú kontrolu nevyúčtuje (`verification_failed` vráti kredit), exportované ZIP projekty sa zostavia aj s nepoužitými premennými (TS6133), generátor pravidlo na hlavičku pri 390 px.
- **Nástroj na kontrolu modelov:** `npm run ai:models-check` porovná nastavené modely s oficiálnym katalógom Mistral. Negeneruje a kľúč nevypisuje.

## Čo beží v produkcii
- `https://lov.vorkei.com` beží na commite `97c43c4` (nasadené 26. 12. 2026, 23:47 UTC). API, runner aj worker sú z rovnakého commitu. Dôkazy: issue #15.
- Nové oproti `1cb0dd8`: bodkované pozadie (PR #26) a P03, správanie vygenerovaných appiek (PR #25 a #27).
- Model je `mistral-large-latest` s `MISTRAL_REASONING_EFFORT=low`. Codestral sa už nepoužíva.
- Návrat: verzia `1cb0dd8` je na serveri pripravená (obraz `lov-devil-api:rollback-1cb0dd8`, zastavený runner s príponou `-1cb0dd8`, worker, záloha frontendu). Skutočný návrat je `NOT TESTED`.
- `NOT TESTED` v produkcii: prihlásenie a práca s projektom po tomto nasadení, skutočná AI (#31), fyzický iPhone (#32).

## Ďalší krok
1. Overiť v produkcii prihlásenie, projekt a dáta v náhľade.
2. Regresia na skutočnom iPhone (#32).
3. Spoľahlivé ukladanie projektu (#33), potom ZIP s lockfile (#34) a PWA Ready (#35).
4. Upratanie testov a CI (#28, #29), aktualizácia balíkov (#36), runner po reštarte (#37).
5. Oprava prekrytého nadpisu v tmavom režime pri 390 px (rozhodnutia v `docs/MASTER-BACKLOG.md`).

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

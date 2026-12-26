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

## Čo je v `main`, ale ešte nie v produkcii
- Na nasadenie je pripravený commit `97c43c4` (27. 12. 2026): bodkované pozadie (PR #26) a P03, správanie vygenerovaných appiek (PR #25 a #27).
- CI na `97c43c4` je zelené vrátane ručných jobov. Skutočný iPhone (#32) a skutočná AI (#31) sú `NOT TESTED`.

## Ďalší krok
1. Nasadiť `97c43c4` po samostatnom ÁNO vlastníka a potom aktualizovať tento súbor.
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

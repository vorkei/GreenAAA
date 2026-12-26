# Stav projektu GreenAAA (26. 12. 2026)

## Čo je hotové
- **P01, jedno repo:** engine a mobilná časť sú v `vorkei/GreenAAA`. Zlúčené cez PR #2 (merge `89e3024`). PR #1 bol už skôr zlúčený.
- **P02, odchod od Codestralu:** tabuľka životného cyklu modelov (`server/providers/lifecycle.ts`), vypnuté modely (Codestral, Devstral) sú mimo ponuky a routera, staré voľby sa presmerujú na `mistral-large`. Nová appka ide na veľký model. Zlúčené cez PR #3 (merge `bd0bd3d`).
- **Opravy generovania:** agent sa za neúspešnú kontrolu nevyúčtuje (`verification_failed` vráti kredit), exportované ZIP projekty sa zostavia aj s nepoužitými premennými (TS6133), generátor pravidlo na hlavičku pri 390 px.
- **Nástroj na kontrolu modelov:** `npm run ai:models-check` porovná nastavené modely s oficiálnym katalógom Mistral. Negeneruje a kľúč nevypisuje.

## Čo beží v produkcii
- `https://lov.vorkei.com` beží na staršej verzii. Na serveri je stále `MISTRAL_MODEL=codestral-latest`. Codestral sa vypne 31. 12. 2026.
- Nová verzia **zatiaľ nie je nasadená**. Čaká na schválenie vlastníkom (postup v `docs/DEPLOY-RUNBOOK.md`).

## Ďalší krok
1. Pamäť API s kontrolou typov v limite 700 MB je zmeraná (peak 344 MiB, PASS, detail v `docs/PRED-NASADENIM-P02.md`). Zostáva overiť voľné miesto na serveri (obraz 523 MB) a stav `.env` na serveri.
2. Po schválení nasadiť: `MISTRAL_MODEL=mistral-large-latest`, `MISTRAL_REASONING_EFFORT=low`, zálohy pred zmenou, health check, jedna generácia a jedna úprava.
3. Po nasadení: kontrola starých vetiev upstream a oprava prekrytého nadpisu v tmavom režime pri 390 px (rozhodnutia v `docs/MASTER-BACKLOG.md`, časť 11).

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

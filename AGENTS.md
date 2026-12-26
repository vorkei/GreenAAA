# AGENTS.md: pravidlá pre prácu v repe GreenAAA

Toto je jediné pracovné repo projektu VORKEI. Engine `vorkei/LOV-DEVIL-BUILDER-2026` je archív, ktorý sa do tohto repa zlučuje cez `upstream`.
V `vorkei/LOV-DEVIL-BUILDER-2026` sa už nevyvíja: všetka nová práca, PR aj vetvy sú iba v `vorkei/GreenAAA`.

## Štruktúra

- Web: `src/`
- Mobil: `apps/mobile`
- Engine (server, AI, sandbox, publikovanie): `server/`

## Značka a dizajn

- Značka pre používateľa je VORKEI. Interné názvy forge a lov-devil sa nepremenúvajú.
- Pozadie `#171717`, zelený akcent.

## Ako pracovať

- Každá úloha má vlastnú vetvu a PR do `main`. Do `main` nič priamo.
- Najprv test, ktorý zlyhá, potom oprava. Testy sa neoslabujú ani nepreskakujú.
- Stavy výsledkov sú iba `PASS`, `FAIL`, `BLOCKED`, `NOT TESTED`. Vždy s príkazom a výstupom.
- Tajné kľúče sa nečítajú, nevypisujú ani necommitujú. `.env*` nikdy do gitu.
- Produkcia, `.env` na serveri, migrácie na serveri a platené AI volania iba po výslovnom ÁNO v danom okne.
- Nikdy Vercel tím `h4ck3d`. Produkčné poistky v `server/production.ts` sa nevypínajú.
- Vetvy na mobile sa nezlučujú bez kontroly, že `apps/mobile` zostáva bez lokálnych artefaktov (`.env.local`, `.expo`, `node_modules`, `dist-web`).

## Brána pred PR

1. `npm run typecheck`
2. `npm test`
3. `npm run build`
4. Pri UI aj Playwright a pohľad na screenshot pri 390 a 1280 px.

Záverečný report obsahuje: čo sa zmenilo, dôkazy (príkaz a výstup), čo nie je overené a ďalší krok.

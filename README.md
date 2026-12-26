# VORKEI

AI builder aplikácií v slovenčine a češtine: zo zadania vytvorí React appku, zostaví ju, ukáže náhľad a ďalšími zadaniami ju upravuje. Beží na [lov.vorkei.com](https://lov.vorkei.com) v beta verzii.

Interné názvy `forge` a `lov-devil` v kóde sú historické a zámerne sa nepremenúvajú.

## Kde čo je

| Priečinok | Obsah |
|---|---|
| `src/` | web: React 18, Vite, TypeScript, Zustand |
| `server/` | engine: Hono API, AI agent, kontrola a zostavovanie appiek, účty, publikovanie |
| `apps/mobile/` | mobilná appka (Expo), prototyp jednej obrazovky, [návod](apps/mobile/README.md) |
| `shared/` | typy a pravidlá spoločné pre web a server |
| `deploy/` | Docker obrazy, nasadzovací skript a prevádzkové nástroje |
| `scripts/`, `tools/` | diagnostika, reporty a pomocníci pre CI |
| `tests/` | Vitest a Playwright |
| `docs/` | dokumentácia, [rozcestník](docs/README.md) |

## Spustenie

Potrebuješ Node.js 22 alebo novší.

```bash
npm ci
npm run server:mock
```

V druhom termináli:

```bash
npm run dev
```

Otvor `http://localhost:5173`. `server:mock` používa skúšobnú AI, nepotrebuje kľúč a nič nestojí. So skutočnou AI skopíruj `server/.env.example` do `.env`, doplň `MISTRAL_API_KEY` a spusti `npm run server:dev`. Súbor `.env` nikdy necommituj. Do premenných `VITE_*` a `EXPO_PUBLIC_*` nepatria tajné kľúče, sú viditeľné v prehliadači a v appke.

## Kontrola pred PR

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

CI spúšťa tieto kontroly pri každom PR do `main`. Skúšky s PostgreSQL, Dockerom a nasadením sa spúšťajú ručne pred vydaním:

```bash
gh workflow run ci.yml --ref <vetva>
```

## Pravidlá

- Práca iba cez vetvu a PR, podrobnosti v [AGENTS.md](AGENTS.md).
- Aktuálny stav: [docs/STAV.md](docs/STAV.md). Plán: [docs/MASTER-BACKLOG.md](docs/MASTER-BACKLOG.md).
- Nasadenie iba podľa [docs/DEPLOY-RUNBOOK.md](docs/DEPLOY-RUNBOOK.md) a po súhlase vlastníka.

Súkromný repozitár. Všetky práva vyhradené.

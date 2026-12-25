# GreenAAA mobile (VORKEI)

Expo (React Native) klient pre LOV-DEVIL engine z koreňa tohto repa. Prototyp obsahuje jednu
obrazovku: chat, ktorý streamuje plán, súbory a text z `POST /api/agent/generate`
a ďalšími promptmi iteruje nad vygenerovanými súbormi.

Stack: Expo SDK 58 (React Native 0.88), Expo Router, `expo-linear-gradient` pre neónový
rámik composeru. Na Androide a iOS je globálny `fetch` v SDK 58 už `expo/fetch`, takže
streamovanie SSE funguje bez polyfillov.

## Spustenie

```bash
# 1. backend s mock AI (bez API kľúčov), v koreni repa
npm ci
npm run server:mock            # http://127.0.0.1:8787

# 2. appka
cd apps/mobile
npm ci
echo "EXPO_PUBLIC_API_BASE_URL=http://<IP-tvojho-počítača>:8787" > .env.local
npx expo start                 # naskenuj QR v Expo Go, alebo stlač "a" pre emulátor
```

Bez `.env.local` appka volá `http://10.0.2.2:8787`, čo je počítač z pohľadu Android emulátora.
Mock server predvolene počúva len na `127.0.0.1` (emulátoru to stačí). Pre telefón vo Wi-Fi
ho spusti ako `BIND=0.0.0.0 npm run server:mock` a len v dôveryhodnej sieti.

### Spustenie v prehliadači (web)

```bash
# 1. v koreni repa: backend, ktorý povolí origin Expo webu (localhost:8081)
npm run server:mock:web        # http://127.0.0.1:8787

# 2. v apps/mobile: web na porte 8081
cd apps/mobile
EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:8787 npx expo start --web   # http://localhost:8081
```

Prehliadač nemá prístup k `10.0.2.2`, preto treba `EXPO_PUBLIC_API_BASE_URL` nastaviť na
`127.0.0.1` (shell premenná má prednosť pred `.env.local`). Backend na webe musí mať
v `GITHUB_ALLOWED_ORIGINS` origin `http://localhost:8081`; to rieši skript `server:mock:web`.
Bundle pre web vieš zostaviť takto: `npx expo export --platform web --output-dir dist-web`.

## Overenie

```bash
npm run typecheck
npm test                                                   # unit testy streamu a stavu chatu
GREENAAA_API_URL=http://127.0.0.1:8787 npm test            # + test proti bežiacemu backendu
npx expo export --platform android                         # Android bundle sa zostaví
```

## Prihlásenie

`streamAgent` posiela Supabase JWT ako `Authorization: Bearer …`. Backend ho prijíma na
"cloud" routách (`shared/honoBridge.ts`), takže mobil nepotrebuje cookies ani CSRF.
Prihlasovanie v appke ešte nie je. Pred ním treba na backende vyriešiť samoobslužné
prepojenie účtu: dnes `server/auth/linkIdentity.ts` prepája Supabase identitu len ručne
a nový používateľ dostane `401 cloud_identity_unlinked`.

## Ďalej

- História projektov (`GET /api/projects`), výber modelu v bottom sheete (`GET /api/ai-models`),
  nastavenia (`/api/auth/me`, `/api/ai-usage`)
- Náhľad vygenerovanej appky vo WebView (`/api/sandbox/build` alebo zverejnená URL)
- Supabase Auth (`@supabase/supabase-js` + SecureStore) a EAS Build pre Google Play

# [CLAUDE-CHAT] feat/p05-new-apps

Základ `feat/p05-fixtures` (`a3918d1`). Pribudlo 16 prípadov: `edit-23` až `edit-25`, `repair-3` až `repair-15`. Spolu 40 zo 40.

## Kde čo je

- `tools/evals/cases/<id>.ts`: pôvodná appka a riešenia. Riešenia sú presné náhrady voči pôvodnej appke, `patch()` spadne, ak sa miesto nenájde práve raz.
- `tools/evals/browser-checks/<id>.ts`: kontrola podľa viditeľného textu a názvov prvkov. Spoločné kroky sú vo `flow.ts`, kontrast v `contrast.ts`, stiahnutý balíček v `archive.ts`.
- `tools/evals/repair-guard.ts`: REPAIR musí mať chybu v pôvodnej appke, dve rôzne správne opravy a aspoň jednu zlú, ktorá zlyhá.

## Výsledky (Linux, Chromium build 1248)

| Kontrola | Stav | Dôkaz |
|---|---|---|
| Statická kontrola | PASS | `check-fixtures.ts` → `fixtures=40 failures=0 missing=0` |
| Prehliadač, všetky režimy | PASS | `run-browser-checks.ts --case=<id> --all-modes`, 40 prípadov, 546 kontrol, `expectationFailures=0 unjustifiedFailures=0 blocked=0` |
| Buildy nových prípadov | PASS | `build-fixture.ts --all-modes`, 78 z 78 |
| Knižnica ovládania | PASS | `test-controls.ts` 33/33 |
| Unit, typecheck, lint, build | PASS | 2062 unit bez `zipCleanBuild.test.ts`; ten v tomto prostredí visí, lebo sťahuje mimo proxy, overí ho CI |
| Skúšobný beh bez AI | PASS | `run-evals.ts --mode=mock`, model bez zmien má 0 zo 40 |

FAIL a NOT TESTED v prehliadači (97 a 49) sú očakávané: patria pôvodným appkám a zámerne zlým opravám.

## Čo zlé opravy dokazujú

| Prípad | Zlá oprava, ktorú kontrola zachytí |
|---|---|
| edit-23, 24, 25 | nový dobrovoľník vymaže ostatných; reset zmení dĺžku cvičenia; staré odpovede ostanú, za chybné sa označí všetko |
| repair-3 | prestane sa počítať úplne; počíta iba prvý štart |
| repair-4 | väčší pevný odstup; nadpis vytiahnutý nad menu |
| repair-5 | opravená iba svetlá téma; text len mierne tmavší (3,42 : 1) |
| repair-6 | ZIP má všetky súbory, ale build padne; zmenený zdrojový kód |
| repair-7 | kontrola duplicity pred odoslaním; zlúčenie, ktoré zdvojnásobí kusy |
| repair-8 | premenovanie zmaže cenu a stav; uloží sa starý názov |
| repair-9 | tichá nula bez správy; chyba, ktorá nezmizne |
| repair-10 | zásoba orezaná na 0; nedá sa vydať posledný kus |
| repair-11 | duplicity; návrat k pôvodným údajom |
| repair-12 | fokus na iný prvok; klient uložený dvakrát |
| repair-13 | súčet dobrý, daň zlá; daň ako pevná suma |
| repair-14 | bez chybovej správy; neúspešné uloženie sa aj tak pridá |
| repair-15 | tabuľka orezaná; skryté stĺpce |

`repair-14` potreboval druhý pokus: prvá verzia kontroly čítala zoznam skôr, než prišla odpoveď, a zlú opravu pustila. Kontrola teraz čaká na odpoveď.

## Hranice

- `repair-6` inštaluje iba zoznam povolených balíkov, bez inštalačných skriptov a potrebuje npm register. Nedostupný register je BLOCKED, nie chyba AI.
- NOT TESTED: skutočný model, WebKit, beh na Macu.

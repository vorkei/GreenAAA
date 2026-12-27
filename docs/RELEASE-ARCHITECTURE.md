# Architektúra vydaní: jeden build, podpis vlastníka

Stav k 27. 12. 2026: **návrh a prototyp**. V produkcii sa nič z toho nepoužíva. Nadväzuje na S1 (PR #61).

Cieľ: v produkcii beží presne to, čo prešlo CI a čo vlastník osobne schválil.

## 1. Tri oddelené identity

| Identita | Kto ju má | Čo smie | Čo nesmie |
|---|---|---|---|
| **Build** | GitHub Actions | zostaviť obrazy, spísať manifest | schváliť, pripojiť sa na server |
| **Release** | iba vlastník, hardvérový kľúč s PIN a dotykom | podpísať schválenie | – |
| **Deployment** | SSH kľúč, môžu ho použiť aj agenti | nahrať súbory vydania | spustiť príkaz, čítať server, rozhodnúť |

O nasadení rozhoduje brána na serveri. Patrí rootovi a nasadenie ju nesmie prepísať.

```
CI: build ×3 → testy → release.json ──► vlastník: kontrola a podpis ──► nahranie obmedzeným kľúčom
                                                                              │
server:  kontajner podľa digestu ◄── služba pod rootom ◄── brána: podpis, obsah, jednorazovosť
```

## 2. S2: jeden build, nasadenie podľa digestu

### Artefakt

CI zostaví `api.tar`, `runner.tar` a `worker.tar` ako OCI archívy so SBOM (SPDX) a pôvodom. `release.json` ich viaže na commit:

| Pole | Význam |
|---|---|
| `commit`, `run_id`, `run_attempt` | auditovaný commit a beh CI |
| `checks` | výsledok každého povinného jobu; iné než `success` neprejde |
| `images.<rola>.archive_sha256` | presné bajty súboru |
| `images.<rola>.index_digest`, `manifest_digest`, `config_digest` | digesty obrazu |
| `images.<rola>.sbom_digest`, `platform` | SBOM a platforma |

Brána digesty a SBOM neopisuje z manifestu, ale prepočíta ich z archívu. Revíziu každého obrazu porovná s commitom.

### Zistenia z prototypu

- **Docker pozná ten istý obraz pod iným digestom podľa úložiska:** úložisko containerd pod `index_digest`, klasické pod `config_digest`. Manifest preto nesie oba a server použije ten, ktorý patrí k jeho úložisku.
- **Klasické úložisko čistý OCI archív nenačíta** (`does not contain a manifest.json`). CI ho preto doplní pred podpisom. Brána overí, že ukazuje na ten istý obraz, inak by každé úložisko mohlo načítať niečo iné.
- Docker 29 a novší používa pri [novej inštalácii](https://docs.docker.com/engine/storage/containerd/) containerd, po aktualizácii zostáva staré úložisko. Ktoré má produkcia, treba zistiť.

### Preprava: archív, nie registry

| | Archív cez SSH | GHCR |
|---|---|---|
| Prihlasovacie údaje na serveri | žiadne | token na čítanie balíkov |
| Prenos | celý, približne 254 MB | iba nové vrstvy |
| Cena | zdieľané miesto artefaktov | [úložisko aj prenos teraz zadarmo](https://docs.github.com/en/billing/concepts/product-billing/github-packages), zmenu ohlásia mesiac vopred |

Odporúčam archív, kým je server jeden. Formát manifestu sa pri prechode na GHCR nezmení.

### Čo sa zmení na serveri

- Zmizne `docker build` aj `rsync` zdrojového kódu.
- Pomocné skripty (záloha, migrácie) sa nespúšťajú z nahraného priečinka. Dnes `vps-redeploy.sh` spúšťa `backup-database.py` z repa ako root.
- Frontend sa musí stať štvrtou položkou manifestu. Prototyp ho ešte nemá.

### Návrat

- Server drží bežiace a jedno predošlé vydanie.
- Ak nové vydanie nenabehne, obnoví sa predošlé v rámci toho istého nasadenia. Nový podpis netreba.
- Neskorší návrat potrebuje podpis s akciou `rollback` a smie ísť iba na vydanie, ktoré tu úspešne bežalo.
- Migrácie databázy sa návratom nevracajú. Vydanie s nekompatibilnou migráciou sa musí dať spoznať z manifestu. **Prototyp to nerieši.**

## 3. S3: schválenie vlastníkom

### Čo vlastník podpisuje

`approval.json`: účel, akcia, prostredie, ID servera, commit, SHA-256 celého `release.json`, SHA-256 bežiaceho vydania, čas vydania a konca (najviac 24 h), 256-bitový `nonce`. Neznáme alebo zdvojené pole znamená odmietnutie.

### Poradie kontrol

1. Pravidlá a zoznam podpisovateľov patria rootovi a nikto iný ich nemôže meniť.
2. Podpis overí `ssh-keygen -Y verify`, vrátane zoznamu zrušených kľúčov.
3. Podpis je z hardvérového kľúča, s dotykom aj PIN. Brána to číta priamo z podpisu, nezávisí od verzie OpenSSH ani od nastavenia zoznamu.
4. Účel, prostredie, server, čas, jednorazovosť, bežiaca verzia, nie staršie vydanie.
5. Archívy sa skopírujú do priečinka brány a kontroluje sa kópia. Zmena originálu po kontrole nič neovplyvní.
6. `nonce` sa zapíše ako použitý ešte pred zmenou. Po výpadku treba nový podpis.

### Voľba technológie

| | Oddelí vlastníka od agentov | Hodnotenie |
|---|---|---|
| **SSH `ed25519-sk`, PIN a dotyk** | áno | **odporúčam**, na serveri stačí OpenSSH |
| Cosign s hardvérovým kľúčom | áno | nástroj navyše; výhoda až pri registry |
| Cosign bez kľúča | nie, stačí prihlásený prehliadač | identita ide do verejného logu |
| SSH kľúč v súbore | nie, leží na Macu s agentmi | odmietnuté bránou |
| Podpis alebo schválenie na GitHube | nie, agenti používajú ten istý účet | nestačí |

**Mac:** `ssh-keygen` od Apple (OpenSSH 9.0p1 na tomto Macu) hardvérové kľúče nepozná, hlási `unknown or unsupported key type`. Na podpis treba OpenSSH z balíčka alebo iné zariadenie.

**Čo vlastník uvidí:** hardvérový kľúč nemá displej, preto podpíše, čo mu počítač podstrčí. Podpisovať treba na zariadení, kde agenti nebežia. Pred podpisom treba porovnať SHA-256 vydania so stránkou behu na GitHube. Na Macu s agentmi podpis chráni pred samovoľným nasadením, nie pred podvrhnutým obsahom.

### Možnosti GitHubu

| Funkcia pre súkromné repo | Free | Pro | Zdroj |
|---|---|---|---|
| Chránené vetvy | nie | áno | [plány](https://docs.github.com/en/get-started/learning-about-github/githubs-plans) |
| Prostredia a ich tajomstvá | nie | áno | [prostredia](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments) |
| Povinní schvaľovatelia prostredia | nie | nie | [prostredia](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments) |
| Attestations | nie | nie | [attestations](https://docs.github.com/en/actions/concepts/security/artifact-attestations), iba Enterprise Cloud |

Riadok o attestations som overil skôr; dnešné opakované čítanie stránok plán neuvádzalo. Plán účtu sa cez API nedal zistiť.

Žiadny z týchto plánov nenahradí podpis: nastavenia mení účet, ktorý používajú aj agenti. Pro je napriek tomu užitočné, chránený `main` zabráni omylom.

## 4. Threat model

**Chránime:** čo beží v produkcii, `.env`, databázu, podpisový kľúč, stav a audit brány.

**Predpoklad:** agent môže byť oklamaný a má plný prístup k účtu GitHub, k Macu aj k nasadzovaciemu kľúču. Nemá hardvérový kľúč ani jeho PIN.

| # | Hrozba | Ochrana | Stav |
|---|---|---|---|
| T1 | agent nasadí bez súhlasu | podpis | prototyp PASS |
| T2 | zmena obrazu po testoch | SHA-256, prepočet digestov | prototyp PASS |
| T3 | obrazy z rôznych commitov | kontrola revízie každého obrazu | prototyp PASS |
| T4 | opakované použitie schválenia | `nonce`, zámok, bežiaca verzia | prototyp PASS |
| T5 | návrat na starú zraniteľnú verziu | poradie behov, akcia `rollback`, história | prototyp PASS |
| T6 | podpis pre iný server alebo prostredie | polia schválenia | prototyp PASS |
| T7 | výmena súboru počas kontroly | vlastná kópia, zákaz odkazov | prototyp PASS |
| T8 | iný príkaz cez nasadzovací kľúč | `restrict,command=` | prototyp PASS |
| T9 | falošný výsledok CI | brána verí poľu `checks`; pravosť behu overuje vlastník pred podpisom | **čiastočné** |
| T10 | škodlivý kód prejde kontrolou | podpis nepomôže; treba nezávislú kontrolu a chránený `main` | **zostáva** |
| T11 | podvrhnutý obsah na obrazovke pri podpise | oddelené zariadenie | **zostáva** |
| T12 | napadnutý server alebo root | podpis nepomôže; audit mimo servera to iba odhalí | **zostáva** |
| T13 | strata alebo krádež kľúča | PIN, druhý kľúč, zoznam zrušených | návrh |
| T14 | zaplnenie disku cez nasadzovací kľúč | limit súboru, kvóta priečinka | limit v prototype, kvóta návrh |
| T15 | vrátenie stavu brány zo starej zálohy oživí použité schválenie | platnosť 24 h, stav brány mimo obnovy | návrh |

## 5. Ako sa dá brána dnes obísť

Kým platí čo i len jeden riadok, podpis je **iba dohoda, nie ochrana**.

| Cesta | Prečo stačí | Uzavretie |
|---|---|---|
| root SSH kľúč na Macu | úplná kontrola servera | M5 |
| **kópia zálohy na Mac** (`fetch-backup.py`) | používa rootové SSH, dnes iba pri ručnom spustení; hodinová úloha z `deploy/ops/README.md` na Macu nie je nainštalovaná | M2: vlastný kľúč iba na čítanie záloh |
| ručné postupy v runbooku (`docker run`, zmena `.env`) | zmena bez brány | M4 |
| `apply-oauth-env.py` | cez Docker socket vytvorí nový kontajner | M4 |
| skripty, ktoré root spúšťa z nahraného repa | nahranie súboru znamená práva roota | M3 |
| členstvo v skupine `docker` alebo prístup k hlavnému socketu | rovná sa root | overiť v M0 |
| časovače a služby, najmä `lov-devil-staging.timer` | vymieňajú kontajnery bez brány | overiť v M0 |
| konzola, obnova a API token poskytovateľa | reštart do záchranného režimu | dvojfaktor mimo Macu, zrušiť tokeny |
| obnova e-mailu alebo účtu poskytovateľa z Macu | nový prístup do konzoly | druhý faktor na kľúči |

Čo som na serveri nekontroloval, je v tabuľke označené „overiť v M0“.

## 6. Migrácia z root SSH

Každý krok je samostatné ÁNO. Root prístup sa ruší **posledný**.

| Krok | Čo | Návrat | Podmienka ďalej |
|---|---|---|---|
| **M0** | iba čítanie: kľúče, skupina `docker`, časovače, verzia Dockera a OpenSSH, úložisko | netreba | úplný zoznam ciest |
| **M1** | dva hardvérové kľúče, skúška podpisu a prihlásenia na stagingu | netreba | oba fungujú, druhý je uložený inde |
| **M2** | oddelený kľúč iba na čítanie záloh, inštalácia hodinovej úlohy s ním | odstrániť úlohu, sťahovať ručne | 48 h úspešných záloh |
| **M3** | brána, pravidlá a obmedzený kľúč na produkcii, **iba skúšobne** vedľa starej cesty | odstrániť nové súbory | 3 vydania vyhodnotené správne |
| **M4** | nasadenie iba cez bránu; `vps-redeploy.sh` a ručné postupy sa vyradia | stará cesta cez root | 2 nasadenia a 1 skúška návratu |
| **M5** | root iba s hardvérovým kľúčom; odobrať root kľúč z Macu | konzola poskytovateľa | overené z druhého, stále otvoreného spojenia |
| **M6** | mesačná kontrola prístupov a skúška núdzového postupu | – | – |

Pri M5: najprv pridať hardvérový kľúč, otvoriť ním nové spojenie, skontrolovať `sshd -t`, nechať staré spojenie otvorené a overiť vstup cez konzolu. Až potom odobrať starý kľúč. Server po každom kroku dostane automatický návrat konfigurácie po 10 minútach, ak ho vlastník nepotvrdí.

### Obnova a núdzový prístup

| Situácia | Postup |
|---|---|
| strata prvého kľúča | druhý kľúč; starý na zoznam zrušených; kúpiť náhradu |
| strata oboch | konzola poskytovateľa s dvojfaktorom, nové kľúče |
| brána nefunguje a služba beží | nič nenasadzovať, opraviť bránu |
| **služba nebeží** | vlastník sa prihlási ako root hardvérovým kľúčom a spustí posledné overené vydanie |
| podozrenie na napadnutie | odpojiť nasadzovací kľúč, zachovať audit, server obnoviť nanovo |

Núdzový vstup má iba vlastník. Každé použitie sa zapíše mimo servera a do 24 h treba potvrdiť, že beží podpísané vydanie. Kód na obídenie brány zámerne neexistuje.

## 7. Implementačný backlog

| # | Úloha | Závisí od | Hotové, keď |
|---|---|---|---|
| R1 | základné obrazy pripnuté digestom | – | Dockerfile bez pohyblivej značky, aktualizuje Dependabot |
| R2 | job `production-images` vytvorí OCI archívy a `release.json` | R1 | testuje sa presne to, čo sa podpíše |
| R3 | `checks` sa čítajú z výsledkov jobov, nie zo vstupu | R2 | SKIP alebo FAIL nevytvorí manifest |
| R4 | frontend a odtlačok schémy v manifeste | R2 | zmenený frontend neprejde |
| R5 | brána z prototypu ako produkčný kód | S1, R2 | nezávislá bezpečnostná kontrola |
| R6 | nasadzovacia služba: záloha, migrácia, výmena podľa digestu, návrat | R5 | skúška v `deploy-rehearsal` bez `docker build` |
| R7 | nástroj na podpis so zobrazením zmien | R5 | porovná SHA-256 s behom CI |
| R8 | obmedzený kľúč, priečinok a kvóta | R6 | matica prístupov PASS na stagingu |
| R9 | kópia auditu mimo servera | R5 | zmena alebo skrátenie sa zistí |
| R10 | oddelený kľúč na zálohy | M0 | hodinová úloha beží bez rootu |
| R11 | platnosť schválených artefaktov 30 dní, rozpočet miesta | R2 | návrat má z čoho čerpať |
| R12 | migrácia M1 až M6 | R5–R10, staging | podmienky v časti 6 |

## 8. Testovacia matica

| Oblasť | Prípady | Kde | Stav |
|---|---|---|---|
| Podpis | platný; cudzí, zrušený a softvérový kľúč; bez dotyku; bez PIN; dopísaný príznak; iný účel; zmena po podpise; chýbajúci | `release-gate.test.mjs` | PASS |
| Schválenie | účel, prostredie, server, commit, vydanie, bežiaca verzia, čas, nonce, neznáme a zdvojené pole | tamže | PASS |
| Obsah | zmenený archív, manifest, vrstva, revízia, platforma, SBOM, `manifest.json`, odkaz, neúspešná kontrola | tamže | PASS |
| Opakovanie a návrat | druhé použitie, tri súbežné, nedokončené nasadenie, staršie vydanie, návrat na nespustené a neúspešné | tamže | PASS |
| Stav a práva | chýbajúci a poškodený stav, zapisovateľná konfigurácia, audit | tamže | PASS |
| Skutočné obrazy | build so SBOM, brána, načítanie a spustenie podľa digestu v oboch úložiskách | `release-prototype.sh images` | PASS |
| Prístup | 12 pokusov cez skutočné `sshd`, sudo, Docker, zmena kľúčov | `release-prototype.sh access` | PASS |
| Skutočný hardvérový kľúč | podpis, PIN, dotyk, strata | staging | NOT TESTED |
| Celé nasadenie a návrat s databázou | R6 | CI, staging | NOT TESTED |
| Rootless Docker pre worker | načítanie a digest | CI, staging | NOT TESTED |
| Výpadok uprostred brány alebo výmeny | ukončenie procesu v každom kroku | CI | NOT TESTED |
| Núdzový postup a M0 až M6 | skúška nanečisto | staging | NOT TESTED |

Testovací kľúč je softvérová náhrada s rovnakým formátom podpisu. Dokazuje, že brána číta podpis správne, nie že konkrétne zariadenie vyžaduje PIN.

Dôkazy sú v popise PR. Spustenie: `node --test deploy/release/test/release-gate.test.mjs` (Linux), ostatné iba v CI.

## 9. Rozhodnutia vlastníka

| # | Otázka | Odporúčanie |
|---|---|---|
| D1 | Kúpiť dva hardvérové kľúče FIDO2 s podporou PIN? | áno, bez nich S3 nemá zmysel |
| D2 | Na čom sa bude podpisovať? | zariadenie, kde agenti nebežia |
| D3 | Môžem na produkcii spraviť M0, iba čítanie? | áno, až po samostatnom ÁNO |
| D4 | Zrušiť na konci root kľúč na Macu? | áno, ale až v M5 |
| D5 | Kto smie použiť núdzový prístup? | iba vlastník |
| D6 | GitHub Pro kvôli chránenému `main`? | užitočné, nie nutné |
| D7 | Archív alebo GHCR? | archív |
| D8 | Samostatný staging? | áno, bez neho sa M1, M3 a R8 nedajú overiť |

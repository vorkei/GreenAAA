# Rozhodnutia pred vydaním e052cb9

Stav1.1.2027, príprava bez produkčných zmien. Cieľ e052cb9a504cf2a63fba2c05d3700247ff706748. Tento dokument je **návrh rozhodnutí**, nie vyjadrenie Erika ani pokyn inému agentovi. Každé prípadné ÁNO musí prísť priamo v okne vykonávajúceho agenta. Žiadna z nižšie uvedených možností sama osebe nepovoľuje nasadenie.

## D1 — čerstvá záloha

Read-only systemctl show1.1.22:38UTC:

- backup timer enabled/active, posledný trigger1.1.03:03:53UTC, posledná služba Result=success/ExecMainStatus=0;
- ďalší plánovaný štart **2. 1. 2027 03:00:12UTC /04:00:12CET**;
- OnCalendar04:00 Europe/Bratislava, RandomizedDelaySec5min, Persistent=true;
- snapshot 20270101T030353Z: restore_verified=true,31 tabuliek,321637B; hash a kópia600 overené. Čerstvosť už FAIL: pod 12 h bol iba pred1.1.15:03:53UTC;
- server drží14 snapshotov; najstarší pri kontrole20261226T131941Z. Nainštalovaný backup skript má rovnaký SHA-256 ako skontrolovaný zdroj cieľového commitu.

**Odporúčanie D1-A:** využiť najbližší existujúci automatický beh. Po jeho skutočnom úspechu čítaním overiť nový manifest, skopírovať existujúci dump na Mac, overiť hash/server/manifest/Mac a600 a vypočítať hranicu snapshot+12h. Pri snapshotu približne03:00UTC by plánované okno bolo približne do15:00UTC; presný koniec sa NESMIE tvrdiť pred vznikom snapshotu. Bezprostredne pred prípadným nasadením opakovať celý preflight. Aktuálne povolenie už zahŕňa čítanie a kópiu; nejde o žiadosť o nové oprávnenie na tieto kroky. Agent teraz nečaká do rána a nevytvára automatizáciu.

Denný timer s12h limitom prirodzene nepokrýva celý deň. Trvalé zmeny harmonogramu či retencie sú samostatná budúca úloha, nie oprava vykonaná v tejto relácii.

**Alternatíva D1-B iba ak vlastník potrebuje okamžitú čerstvú zálohu:** existujúci skript zapíše dump a manifest, vytvorí izolovanú dočasnú restore DB, obnoví ju, overí tabuľky a odstráni ju. Má aj automatickú rotáciu nad14 snapshotov. Pri súčasnom počte by spustenie odstránilo najstarší snapshot. To nie je read-only a nespĺňa aktuálny zákaz mazania; preto sa teraz NESPUSTILO.

Pred prípadným schválením D1-B musí byť zvolený konkrétny variant: explicitne povolená rotácia presne overeného starého snapshotu, alebo pripravený a samostatne overený no-rotation postup zachovávajúci všetky pôvodné dumpy. No-rotation variant v tejto úlohe nie je implementovaný ani odskúšaný. Nevytvárať neurčitý súhlas „urob zálohu“ a potom doň zahrnúť nepovolené mazanie.

Rozhodnutie na odporúčaný postup: **„Volím D1-A: najbližšiu automatickú zálohu. Potom iba overenie a kópia na Mac, bez nasadenia a bez nových serverových zmien.“**

## D2 — staging musí určiť vlastník

Zdroj [CLAUDE-MAC](https://github.com/vorkei/GreenAAA/issues/15#issuecomment-8119539042): „Prvé skutočné nasadenie na staging nie je PR. Je to samostatný krok po S7 a po ÁNO.“ Tabuľka „Rozhodnutia Erika“ obsahuje „Otázka“ a „Odporúčam“; nie potvrdené rozhodnutia.

Zdroj [REMOTE-CLAUDE](https://github.com/vorkei/GreenAAA/issues/15#issuecomment-8120962383): „DEPLOYMENT SECURITY OPEN · RELEASE AUTHORIZATION OPEN, iba prototyp · STAGING READINESS NO-GO.“ Je to technický záver agenta. [PR#63](https://github.com/vorkei/GreenAAA/pull/63) je stále otvorený návrh/prototyp. Runbook hovorí, že izolovaný staging neexistuje. Môj report ani spoločný účet s OWNER nie sú dôkazom Erikovho rozhodnutia.

V skontrolovaných zdrojoch nie je doložené, že Erik staging určil ako povinnú bránu každého vydania, ani že schválil jeho vynechanie. **Stav rozhodnutia BLOCKED; povinnosť ani výnimka sa nevymýšľa.**

### D2-A — odporúčaná cesta pre prevádzkovú istotu

**„Pre e052cb9 požadujem izolovaný staging pred produkčným nasadením. Teraz povoľujem iba prípravu návrhu a rozpočtu, nie vytvorenie servera ani produkčné zmeny.“**

Minimum: oddelený host a SSH kľúč, oddelená DB/volume/siete, umelé účty a fixtures; nikdy obnova produkčného dumpu na staging. MockAI, billing/e-maily/OAuth vypnuté alebo samostatné testovacie konfigurácie, žiadne produkčné tajomstvá. Preflightidentity a parity, výmena všetkých častí, návrat,15min sledovanie a Chrome/WebKit storage/submit/izolácia. Konkrétny poskytovateľ, kapacita a cena sa vyberajú až po schválení rozpočtu, nič sa teraz neobjednáva.

### D2-B — alternatívne výslovné rozhodnutie pre toto vydanie

**„Pre tento jediný release e052cb9 neurčujem izolovaný staging ako podmienku. Beriem na vedomie absenciu stagingového nácviku. Pred prípadným samostatným súhlasom na produkciu požadujem čerstvú zálohu mimo servera, overený návrat všetkých troch častí, lokálne regresie a presný smoke/rollback plán. Toto nie je súhlas nasadiť.“**

Náhradné kontroly nezaručujú, že zachytia prevádzkové chyby stagingu. Táto možnosť sa nesmie označiť ako už udelená výnimka. Podpisový prototyp ani celá plánovaná architektúra S2/S3 sa bez rozhodnutia vlastníka nevyhlasujú za zavedené povinné brány.

## D3 — runner restart politika

Skutočne unless-stopped; runbook časť6 stanovuje no, pretože automatický Docker restart nečaká na rootless socket. Boot služba chýba, rootless daemon teraz odpovedá a runner ready 200. Ide o nesúlad a riziko obnovy, nie dokázaný aktuálny výpadok. Reštart produkcie NOT TESTED.

Lokálne sa spúšťa skutočný boot skript s falošným Dockerom/systemctl, nie produkčné daemony: `npm test -- tests/unit/runner-boot.test.ts --maxWorkers=1` → **23/23 PASS**. Pokrýva oneskorený/neexistujúci socket, chýbajúci či iný worker, chýbajúce labely, druhý runner, zdravo bežiaci runner, chybu štartu, ready503 a nerozlišovanie neznámeho počtu workerov ako nuly. Token sa nesmie dostať do výstupu a test zakazuje deštruktívne Docker príkazy. To nie je vykonaný systemd/reboot test.

**Odporúčanie:** no **spolu** s pripravenou boot službou; samotné prepnutie na no bez služby nie je prijateľná oprava. Služba čaká na odpoveď rootless daemonu, worker image/parity a ready. Obmedzenie: jednorazová služba nerieši spoľahlivo neskoršie znovuvytvorenie socketu pri reštarte rootless Dockeru; nevykonáva automatický restart zdravého runnera. Nepovažovať túto časť za vyriešenú iba nastavením After=user service.

### Konkrétny budúci postup D3-A — teraz nevykonaný

1. Znova overiť main, revízie, health/ready, idle generácie, správny rootless daemon a kontajner. Uložiť politiku unless-stopped, stav služby, imageID a nevyhnutné parametre bez tajomstiev.
2. Dočasne pripraviť iba skontrolované boot súbory na serveri a overiť jednotku syntaxou. Nezastavovať Docker ani runner. Ak by súbory či jednotka už existovali, STOP a aktualizovať plán, nie prepísať ich.
3. Zaviesť boot skript a jednotku, daemon-reload. Pri stále zdravom bežiacom runneri spustiť iba oneshot službu; musí oznámiť ready 200 bez zmeny runnera. Overiť, že ID/StartedAt/RestartCount runnera zostali rovnaké. Pri chybe zatiaľ nemeníť restart politiku.
4. Až po úspechu služby nastaviť politiku existujúceho runnera na no a povoliť boot jednotku. Znova overiť no, enabled, ready 200 a nezmenený štart kontajnera. Potom minimálne15min sledovanie. Bez zámerného reštartu runnera/daemonu/servera.
5. Pri zlyhaní vrátiť pôvodnú politiku unless-stopped a zakázať novú jednotku; zdravý kontajner nereštartovať. Zachovať súbory na diagnostiku, nič nemažať. Pri neočakávanom zhoršení neskúšať ďalšie zásahy bez hlásenia vlastníkovi.

Presné schválenie na D3-A, ak ho vlastník zvolí: **„ÁNO D3-A: povoľujem zaviesť a overiť opísanú boot službu a nastaviť existujúci runner na restart=no, s návratom politiky pri zlyhaní. Bez výmeny obrazov, nasadenia appky, zmeny .env/DB, mazania a bez reštartu runnera, Docker daemonov alebo servera. Spustenie oneshot služby pri bežiacom zdravom runneri povoľujem len s kontrolou, že kontajner nemení.“**

To nie je udelený súhlas; aktuálne sa nevykonalo install, daemon-reload, systemctl start/enable ani docker update. Reálny restart/reboot test vyžaduje ďalší samostatný súhlas a okno; bez neho zostane NOT TESTED. Vlastník môže D3-A odložiť, ale riziko sa tým nezmení na PASS.

## D4 — nasadenie je vždy osobitné

**Nová lokálna brána nie je zelená:** typecheck, lint, build a23 runner testov PASS; celá sada2329 PASS / 5 FAIL / 237 SKIP. Dátumový problém testu cien je #88; štyri publish-storage zlyhania plnej sady majú samostatný6/6 PASS a sledovanie v #89. Výmena testovacieho dátumu na2026 bola iba diagnostika, nie oprava. Pred novým vydaním tieto výsledky nesmie prekryť odkaz na decembrové zelené CI; opraviť alebo preukázateľne uzavrieť nálezy a zopakovať bránu. Súčasťou tejto dokumentačnej úlohy nie je aplikačná oprava ani oslabenie testov.

Zálohu, stagingové rozhodnutie a runner údržbu neinterpretovať ako súhlas na produkčné vydanie. Pred prípadným ďalším ÁNO opakovať presný main, všetkých 6 CI jobov, lokálne obrazy, kompletný preflight, zálohu<12h a plán všetkých troch rollback častí na5f9dc00. API potrebuje obe siete. Frontend/nginx/konfigurácia majú jedinečné zálohy; predchádzajúce zálohy neprepisovať.

Redeploy má interné rsync --delete, odstraňovanie dočasných/nahradených kontajnerov a zálohu s rotáciou/dočasnou DB. Budúci zákaz mazania alebo DB zápisu sa nesmie obísť spustením tohto skriptu. Konkrétny postup a rozsah súhlasu musia byť zosúladené pred spustením.

Repo je verejné: žiadne IP, prihlasovacieho používateľa servera, dumpy, kľúče alebo osobné e-maily. Lokálny deployment PROMPT.md sa necommituje. #43/#47 ostávajú mimo úlohy. Žiadne zásahy do Booking/fyzioafit alebo cudzích kontajnerov.

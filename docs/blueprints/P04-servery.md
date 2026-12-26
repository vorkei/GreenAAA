# P04 — oddelený build a browser server
26. 12. 2026; návrh, žiadne spojenie na produkciu.
## Fakty a neistoty
Málo RAM, takmer plný disk a rootless Docker na produkcii sú informácie vlastníka z tohto zadania; nezávislé meranie NOT TESTED.
[compose.sandbox.yaml:19–37](https://github.com/vorkei/GreenAAA/blob/f9319c57ee46729fd4a47b17caf997c1a8938cca/deploy/compose.sandbox.yaml#L19) pripája Docker socket, nastavuje limity runnera; default socket v konfigurácii je rootful, komentár žiada rootless. Rootless v produkcii z toho nemožno dokázať.
Lokálna smoke/prod-verification bola podľa upraveného zadania vynechaná. SSH password authentication a TLS 1.0/1.1: **NOT TESTED**, úlohy na overenie schváleným prevádzkovým agentom, nie potvrdené zraniteľnosti.

## Kapacita a cena
Oficiálne cenníky načítané 26. 12. 2026. Ceny sú ponuky, nie objednávka; potvrdiť región EÚ, dostupnosť a konečnú fakturáciu.
| Poskytovateľ / plán | vCPU / RAM / disk | Mesačne | Poznámka |
|---|---|---|---|
| OVH VPS-1 2027 | 2 / 4 GB / 40 GB | od 3,81 € bez DPH | https://www.ovhcloud.com/en-ie/vps/ |
| OVH VPS-2 2027 | 4 / 8 GB / 75 GB | od 7,21 € bez DPH | rovnaký oficiálny cenník; vybrať Poľsko, nie Kanadu |
| Scaleway DEV1-M PAR-1 | 3 / 4 GB / disk navyše | 0,0202 €/h, približne 14,74 €/730 h | https://www.scaleway.com/en/pricing/virtual-instances/ |
| Scaleway DEV1-L PAR-1 | 4 / 8 GB / disk navyše | 0,04284 €/h, približne 31,27 €/730 h | rovnaký cenník; úložisko a IPv4 nie sú zahrnuté |

Scaleway lokálny disk podľa https://www.scaleway.com/en/blog/a-transparent-update-on-scaleway-pricing/ stojí 0,000049 €/GB/h (overené 26. 12. 2026): 80 GB × 730 h = 2,8616 €. DEV1-L + disk = 34,13 € pred prípadnými ďalšími položkami a DPH. IPv4 nepridávať, ak postačí privátne spojenie. OVH konečná cena a zmluvná viazanosť checkout NOT TESTED.
Hetzner https://www.hetzner.com/cloud/cost-optimized/ v čítanom výstupe ukázal CX23 nedostupný a číselné ceny chýbali; nepreberáme cenu z tretej strany.

Odporúčanie: 4 vCPU, 8 GB, aspoň 75 GB SSD, x86_64; začať jednou kontrolou naraz. OVH VPS-2 pri potvrdení ceny a EÚ lokality. Výkon, IOPS a browser RAM NOT TESTED. Návrhový rozpočet 20 €/mesiac pre túto variantu, vrátane rezervy; nie cenová garancia.

## Zapojenie a bezpečnosť
API → privátna šifrovaná sieť → runner → rootless daemon → jednorazový worker. Runner nemá verejný port; firewall povolí iba API peer. Token s rotáciou, žiadny Docker socket v API. Kontajnery: bez siete, read-only root, tmpfs, drop ALL, no-new-privileges, PID/CPU/RAM/deadline. Browser samostatný nedôveryhodný proces, nepripájať ho na control sieť, metadata endpointy ani interné služby.
Počiatočné návrhové limity: worker 2 GB/2 CPU/256 PID/120 s; browser 2 GB, celková súbežnosť 1. Overiť záťažou pred zvýšením. Žiadny npm install používateľských balíkov; image s pinmi a digestom. Disk cache limit 15 GB, TTL artefaktov a bounded logs; čistenie len vlastných expirovaných pracovných dát.

## Presun bez výpadku API a rollback
1. Pripraviť nový server mimo produkčnej cesty, rovnaký commit API/runner/worker a image digest; zaznamenať verzie. Záloha konfigurácie bez hodnôt tajomstiev a skúška obnovy.
2. Na novom runneri prejsť fixture build, browser, timeout, cancellation, pád, plnú frontu a zakázaný network. Všetko teraz NOT TESTED.
3. Starý runner prestane prijímať nové úlohy, rozpracované dokončí. API naďalej odpovedá, nové úlohy ostanú v trvalej bounded fronte. Neodosielať tú istú úlohu dvom runnerom.
4. Prepnúť iba routing nových úloh na nový runner; job lease/idempotency zabráni dvojitému vyúčtovaniu. Kým táto koordinácia nie je dokázaná, bezvýpadkový presun je cieľ, nie garancia.
5. Rollback: zastaviť admission nového runnera, drain alebo timeout, obnoviť starý endpoint a overiť rovnaký commit. Bez dostupnej kapacity vracať pending/NOT TESTED, nikdy falošné done. Starý runner držať 24 h, nie automaticky zmazať.

## Dohľad a upozornenia
Heartbeat 30 s; upozorniť po troch výpadkoch. Fronta: vek najstaršej >120 s/kapacita >80 % 5 min; disk >80 % warning, >90 % stop admission; RAM >85 % 5 min, OOM okamžite; záloha staršia 26 h; mismatch commitu okamžite blokuje prijímanie. Zaznamenať p50/p95 času, chyby a počet reštartov. Externý dohľad mimo oboch serverov. Upozornenie cez existujúci email transport až po implementácii; obsah len job ID a metriky, nikdy zdrojový kód ani tokeny. Obnovu nacvičiť mesačne, alerty deduplikovať a poslať recovery.

## Zohľadnenie aktuálneho nasadenia
Podľa [STAV.md:9–12](https://github.com/vorkei/GreenAAA/blob/ee6033b91fe030cb8175a61b5e2326c75f4f18f1/docs/STAV.md#L9) beží 1cb0dd8 a API/runner/worker sú z rovnakého commitu. Preflight a export presného commitu už riešia #11, #16, #17; zákaz git replace pridal #23 ([deploy/vps-redeploy.sh:17–47](https://github.com/vorkei/GreenAAA/blob/ee6033b91fe030cb8175a61b5e2326c75f4f18f1/deploy/vps-redeploy.sh#L17)). Pri návrhu presunu tieto poistky zachovať, nevytvárať paralelný deploy mechanizmus. Nové serverové meranie touto reláciou NOT TESTED. Prevádzkový disk sa odvtedy čistil podľa issue #15; staršie údaje o voľnom mieste sú časovo viazané pozorovania, nie dnešná sonda.

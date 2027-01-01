# Úzky backlog testovej brány #88 / #89

Základ vetvy: `e052cb9a504cf2a63fba2c05d3700247ff706748`, práca začatá1.1.2027. Nadväzuje na [dokumentačný draft #90](https://github.com/vorkei/GreenAAA/pull/90); jeho celkovú stavovú maticu tento záznam neprepisuje. Zmeny sú iba v testoch a ich fixture, žiadna produkčná logika ani konfigurácia.

## #88 — deterministický čas API testov

- RED: pôvodný smart-router súbor19PASS/1FAIL, API súčet pricedRuns0 namiesto1 po1.1.2027.
- Dôvod: testovacia politika platí v polootvorenom intervale od1.1.2026 do1.1.2027, endpoint číta aktuálny čas. Ide o testovú fixture, nie potvrdenú chybu produkčného cenníka alebo účtovania.
- Oprava: iba Date v skupine API testov sa nastaví na pevný dátum v intervale, po každom teste sa obnoví; ostatné časovače zostávajú reálne.
- Pokrytie: pred začiatkom, presný začiatok,1ms pred koncom, presný koniec,1ms po konci. Pôvodné kontroly súčtov, cache, rate limitu a vstupov zostali.
- Cielený GREEN pred celou bránou:25/25PASS. Platnosť fixture sa nepredlžovala a produkčná kontrola sa nemenila.

## #89 — potvrdená chyba lifecycle fixture

Samotný pôvodný súbor prešiel6/6; to nestačilo na uzavretie. Riadená reprodukcia oneskorí prvý setup za jeho pôvodný10s deadline, ponechá druhý test pripravený a sleduje databázy aj close.

- RED na pôvodnom harness: po timeoute **31 dotazov na už uzavretom prvom spojení** a2 zlyhané scenáre namiesto jediného zámerného setup timeoutu. beforeEach timeout nezruší jeho Promise. Pôvodné suite-level premenné umožnili starému setupu pokračovať aj po cleanup a zasiahnuť nový stav.
- Oprava: každý TestContext vlastní svoju fixture. Jej cleanup zruší nedokončený setup a čaká na jeho ustálenie pred uzavretím spojenia; každý setup dotaz kontroluje zrušenie. Spies sa inštalujú až po poslednom async kroku a kontrole zrušenia.
- Cleanup má finally pre obnovu mockov, close a odstránenie vlastného dočasného adresára aj pri zlyhaní. Nový test overuje obe spojenia uzavreté presne raz,0 neskorých dotazov, presne dva používateľské inserty v druhej fixture a úspech následného scenára.
- Existujúcich6 scenárov aj ich asercie ostali; nezmenili sa setup limity10s/60s, odozva DB1500ms, počet fyzických writerov ani zákaz externého HTTP. Zákaz HTTP overuje aj totožnosť aktuálneho fetch spy.
- Cielený GREEN:32/32 v clock/storage/isolation sade pred celou bránou. Nie je to nový dôkaz produkčnej chyby ani neobmedzená záťažová certifikácia.

## Overenie a stav akceptácie

Mac počas celej lokálnej brány dosiahol load average322; zastavené boli iba vlastné procesné skupiny lint/full-unit. Nedokončené lokálne celé behy sú **BLOCKED**, nie PASS. Cielené RED/GREEN logy zostali zachované. Neoslabili sa limity ani globálna súbežnosť projektu.

Finálna akceptácia vyžaduje zelené automatické CI a všetkých6 jobov samostatného ručného CI na presnom HEAD opravy. Oba test joby spúšťajú celú rovnakú sadu na izolovaných GitHub runneroch; tým sa oddelí zmena testov od extrémnej záťaže zdieľaného Macu. Presné finálne SHA, behy a výsledky sa zaznamenajú do [#15](https://github.com/vorkei/GreenAAA/issues/15) a PR. Skipped nie je PASS, starší výsledok neplatí na nový HEAD.

#88 môže byť po review uzavreté opravou. #89 zostáva otvorené, kým recenzent akceptuje dôkaz lifecycle a rozsah opakovaných behov; zelené CI samo osebe nepreukazuje všetky možné príčiny pomalého DB testu. Dokončenie na vetve neznamená merge ani nasadenie.

Žiadne SSH, produkcia, modelové volania, zmeny.env/DB/služieb ani merge. Backlog sa zosúladí s vlastníkom #90 úzkym odkazom na tento záznam a finálny PR, bez prepisu celkového dokumentu starou kópiou.

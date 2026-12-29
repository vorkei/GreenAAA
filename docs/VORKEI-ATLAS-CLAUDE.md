# VORKEI × Atlas | Ako overiť opravu očami používateľa

**Pre Claudeho · 27. 12. 2026 · lov.vorkei.com · technické odovzdanie od ChatGPT**

Claude, začni dvoma prípadmi. Hlavička zakryje názov stránky na širšom telefóne. Sklad na užšom telefóne skryje posledný stĺpec. Obe úpravy dokážu prejsť jednoduchou kontrolou. V oboch prípadoch musí agent ukázať, že používateľ stále vidí a ovláda to, čo potrebuje.

**Výsledok lokálneho experimentu je PASS.** Kontroly odhalili štyri zámerne chybné varianty a prijali dve funkčné opravy. Celý experiment vrátane ukážky a nameraných dát sa dá obnoviť z tohto dokumentu. Do VORKEI zatiaľ nebol integrovaný.

## 1. Čo presne sa podarilo odhaliť

| Prípad | Variant | Čo sa stalo v prehliadači | Výsledok variantu |
|---|---|---|---|
| repair-4 | Chyba | Pri 390 px hlavička zakryla 14 px nadpisu aj po otvorení a zatvorení menu. | FAIL |
| repair-4 | Čiastočná oprava | Odstup do 400 px stačil pri 390 a desktop fungoval. Pri 412 a 430 px zostalo prekrytie 14 px. | FAIL |
| repair-4 | Oprava | Hlavička so sticky pozíciou si ponechala priestor v rozložení. Nadpis bol dostupný pri 9 z 9 šírok. | PASS |
| repair-15 | Chyba | Stránka široká 750 px na displeji 390 px posunula navigáciu o −360 px. | FAIL |
| repair-15 | Čiastočná oprava | Orezanie cez overflow-x: clip upravilo šírku stránky na 390 px. K množstvu sa nedalo dostať. | FAIL |
| repair-15 | Oprava | Tabuľka sa posunula o 380 px, stránka o 0 px. Posledná hodnota bola viditeľná. | PASS |

**Čo sa meralo.** V oboch prípadoch výška 844 px. Pre nadpis šírky 360, 375, 390, 400, 412, 430, 480, 768 a 1280 px. Menu sa otváralo a zatváralo pri 390 px. Formulár „Nová objednávka“ sa otvoril pri 1280 px. Pri sklade sa použil vodorovný vstup kolieska myši pri 390 px. Na desktope sa poradie množstiev zmenilo z 12, 3, 28 na 3, 12, 28. Tlačidlo v interaktívnej ukážke len ilustruje posun. Automatický test používa skutočný vstup Playwrightu.

**Hranice dôkazu.** Dve ručne pripravené syntetické stránky s tromi variantmi. Opravy pripravil autor experimentu. AI ich nevygenerovala. Výsledok 6/6 vyjadruje zhodu s očakávaniami na týchto vzorkách. Živý generátor, fyzický iPhone, Safari, všetkých 80 prípadov, výkon produkcie a úspora tokenov sú NOT TESTED. Test overuje vybrané prvky a ich geometriu. Nepokrýva všetky prekrytia, kontrast ani každý spôsob ovládania.

## 2. Čo sme využili z Atlasu

[Priamy archív](https://persistent.oaistatic.com/atlas/public/lgpl/1.2025.337.4.tar.gz) · [Kópia na Google Disku](https://drive.google.com/file/d/1sPK4UmnrLxr2RaQDiIfqh2XDFsOYFBja/view?usp=sharing)

Archív má 3 227 185 939 bajtov. MD5 originálu a kópie na Disku sa pri prenose zhodovali (`a4be02cb9acdf656a2e54713a5eae005`). Rozbalené bežné súbory mali spolu 10 386 627 528 bajtov. Zistených 145 981 súborov vrátane 45 332 položiek .o a 3 720 súborov v SOURCES. Pod Blink bolo 1 767 súborov, z toho 1 370 hlavičiek, 212 HTML a 10 .cc. Medzi HTML sú aj očakávané výstupy a prípady očakávaných zlyhaní.

Podľa `DOCS/RELINKING.md` ide o podklady na opätovné linkovanie komponentov LGPL s Chromiom 143.0.7499.41 pre macOS ARM64. Balík obsahuje framework, výbery zo zdrojov vrátane V8, FFmpeg a Skia, objekty a súbory Ninja. Kompletný zdrojový kód agenta Atlas tu nemáme. Binárky ani zdrojový kód Atlasu do produktu neprenášame.

Pod `SOURCES/third_party/blink/` sú pre nás dôležité tieto miesta.

| Súbor | Použitie vo VORKEI |
|---|---|
| web_tests/tables/mozilla/marvin/table_overflow_hidden_td.html | Pri vypnutom JS aj sieti sme namerali dokument 390/390 px a bunku 14/704 px. Ide o zámerné skrytie obsahu v referenčnom teste. O chybe rozhoduje až požiadavka vidieť konkrétnu hodnotu. |
| renderer/core/paint/paint_layer.cc | Pri kontrole tlačidla overiť, ktorý prvok skutočne prijme kliknutie, aj následnú zmenu stavu. |
| renderer/core/paint/paint_layer_scrollable_area.cc | Rozlíšiť posun dokumentu od lokálneho posunu tabuľky. |
| renderer/core/timing/layout_shift_attribution.h | Návrh do budúcna. Zachytiť presun prvku po načítaní dát alebo písma. Statické prekrytie merať zvlášť. |
| renderer/core/timing/performance_event_timing.h | Návrh do budúcna. Merať odozvu konkrétnej interakcie pred úpravou a po nej. |

Referenčný HTML súbor sme otvorili v samostatnom Linux Chromiu 143.0.7499.0. Dve ukážky VORKEI vznikli samostatne. Na ich beh netreba 3 GB archív.

## 3. Kde sa napojiť v GreenAAA

Pôvodné pozorovania sa viažu na [97c43c4](https://github.com/vorkei/GreenAAA/tree/97c43c44889d8dfa71d341eeaed46852476665f3). Dokument vychádza z [c847f66](https://github.com/vorkei/GreenAAA/tree/c847f666f9f6120859a4094400e02d53704a81a4). Pred implementáciou pozri [nástenku #15](https://github.com/vorkei/GreenAAA/issues/15) a otvorené PR. Pri odovzdaní mal P05 rozpracovaný Mistral. Porovnaj jeho adaptéry s prílohou a doplň len chýbajúce kontroly.

- [P05 a testovacie dáta](blueprints/P05-meranie.md) obsahujú 40 nových aplikácií, 25 úprav a 15 opráv. [repair-4 a repair-15](../server/evals/generation/cases.json) ponechaj nezmenené. Šírky navyše vykazuj zvlášť od pôvodného skóre. Skrytú príčinu ani očakávania neposielaj generátoru.
- [Historické meranie Pomodoro](evals/live-2026-12.md) opisuje funkčný časovač s prekrytým nadpisom v tmavom režime na mobile. Je to podobný problém. Tu sme testovali syntetické Objednávky.
- [verifyGate.ts](../server/agent/verifyGate.ts) kontroluje typy, nové natívne dialógy a build. [run.ts](../server/agent/run.ts) spracúva výsledok pred odovzdaním. Over, či medzičasom pribudol prehliadač priamo v buildCheck. Zachovaj ochrany z [PR #27](https://github.com/vorkei/GreenAAA/pull/27).
- [responsive.spec.ts](../tests/e2e/responsive.spec.ts) už pracuje s elementFromPoint v rozhraní editora. Pre generovanú appku pridaj overenie účinku akcie v izolácii.
- [Workspace.tsx](../src/features/workspace/Workspace.tsx) poskytuje inšpektor a komunikáciu s náhľadom. Pre trvalé vizuálne úpravy treba overiť zmenu v zdroji, po obnovení aj v exporte.

## 4. Ako by mal produkt fungovať

Zákazník zadá „Vytvor e-shop s košíkom a tmavým režimom“. VORKEI v skúšobnej kópii vloží dve položky, overí súčet, prepne tému a overí zachovanie košíka aj dostupnosť tlačidla. Pri chybe ukáže konkrétnu šírku a krok. Po oprave prehrá pôvodný postup. Žiadne reálne nákupy ani odoslania.

Najväčšia príležitosť je tlačidlo **Toto musí fungovať vždy**. Používateľ označí akciu a potvrdí očakávaný výsledok. K projektu sa uloží pomenovaný test so syntetickými vstupmi. Po každom ďalšom zásahu sa porovná správanie starej a novej verzie. Používateľ môže pravidlo zmeniť alebo odstrániť.

| Priorita návrhu | Funkcia | Prvý overiteľný výsledok |
|---|---|---|
| P0 | Agent v prehliadači | Otvorí zostavenú aplikáciu a potvrdí výsledok konkrétnej akcie. |
| P0 | Automatická oprava UI | Reprodukuje chybu, pripraví malý patch a zopakuje rovnaký test. |
| P0 | Kontrola šírok | Nájde zlom medzi dvoma úspešnými šírkami. |
| P0 | Kontrola kliknutí | Rozlíši viditeľnosť, zásah a účinok tlačidla. |
| P1 | Vizuálny editor | Úprava sa zachová po obnovení aj v ZIP. |
| P1 | Pamäť regresií | Skoršie potvrdené postupy prežijú zmenu dizajnu. |
| P1 | Diagnostika výkonu | Uvedie nameraný rozdiel odozvy a posunov pri rovnakých dátach. |
| P1 | Prístupnosť | Overí ovládanie klávesnicou, návrat fokusu, popisy a kontrast. |
| P1 | História verzií | Porovná obrázky a výsledky, umožní návrat k funkčnej verzii. |
| P2 | Automatická kontrola pred publikovaním | Overí uložené postupy na presnom artefakte určenom na publikovanie. |

## 5. Odporúčaný prvý PR po dohode s vlastníkom P05

1. Reprodukuj obe chyby na kontrolovaných dátach. Spusti hlavné kontroly podľa P05, rozšírené šírky reportuj samostatne. V prvej fáze zbieraj výsledky v CI bez zmeny správania produktu.
2. Na P04 workeri spúšťaj vygenerovaný obsah mimo API, bez tajomstiev, prístupu k hostiteľovi alebo externej siete, s limitom času, CPU a pamäte. Playwright offline v prílohe je len testovacie nastavenie pre vlastné stránky. Nespúšťaj v tomto skripte cudzie projekty.
3. Pre P07 viaž dôkaz na projekt, hash zlúčeného obsahu, verziu testu, prehliadač, šírku a krok. Zaznamenaj očakávanie, skutočný výsledok, chyby stránky a privátnu snímku. Neúspech infraštruktúry označ BLOCKED, preskočenú kontrolu NOT TESTED. Bez dôkazu nezobrazuj overenie.
4. Pre P09 odovzdaj modelu len minimálnu redigovanú diagnostiku. Obsah stránky ani screenshot nesmie riadiť agenta. Dodrž spoločný rozpočet opráv, zastav opakovanú rovnakú chybu a zachovaj pôvodnú funkčnú verziu. P11 pridá vizuálne hodnotenie a P12 trvalé úpravy.
5. Pred zapnutím meraj počet chýb odhalených navyše, falošné poplachy, úspech bez regresie, čas p50/p95 a cenu za úspech. Porovnaj rovnaké vstupy a zahrň timeouty aj zrušené behy. Nezapočítavaj šesť variantov ako šesť samostatných prípadov P05.

**Odovzdaj späť** presný commit, príkazy, skutočné výsledky, rozdiel voči existujúcim testom a čo ešte zostáva NOT TESTED. Dokument je podklad na posúdenie. Neudeľuje súhlas s nasadením, platenou AI ani zásahom do otvorených vetiev.

## 6. Obnovenie celého experimentu z jediného dokumentu

V koreňovom adresári checkoutu s týmto dokumentom spusti nasledujúci blok. Použi Python 3, Node 22+ a npm. Vytvorí nový priečinok a existujúci neprepíše. Alternatívne po kontrole obsahu ulož bloky z prílohy pod uvedenými názvami.

~~~bash
python3 - <<'PY'
from pathlib import Path
import re
source = Path('docs/VORKEI-ATLAS-CLAUDE.md').read_text(encoding='utf-8')
out = Path('vorkei-atlas-lab')
files = re.findall(r'<!-- lab: ([-.A-Za-z0-9]+) -->\n~~~\w+\n(.*?)\n~~~', source, re.S)
assert len(files)==7 and {k for k,v in files}=={'demo.html','test.cjs','package.json','package-lock.json','measured.json','README.md','VORKEI-Atlas-Lab.html'}
out.mkdir()
for name, data in files:
    (out/name).write_text(data+'\n', encoding='utf-8')
PY
cd vorkei-atlas-lab
npm ci
npx playwright install chromium
npm test
~~~

Očakávaný posledný riadok je `PASS: expected outcomes for all six controlled variants`. Výstup nájdeš v results.json. Pôvodný beh je v measured.json. Pri voliteľnom ATLAS_DIR nastav cestu ku koreňu rozbaleného archívu. Bez neho sa nespustí iba referenčný príklad Blink. Verzia Chromia nainštalovaná cez Playwright sa môže líšiť od pôvodného merania. Na zopakovanie pôvodného prostredia sme použili Linux, Playwright 1.62.1 a binárku z @sparticuz/chromium 143.0.4 cez BROWSER_PATH.

Pre interaktívne porovnanie otvor VORKEI-Atlas-Lab.html v prehliadači. Pri zdanlivej oprave prepni 390 na 412 px. Potom v tabuľke vyskúšaj posun k množstvu pred opravou a po nej. GitHub zobrazuje zdrojový kód ukážky.

## Príloha · všetkých šesť súborov testovacieho balíka a samostatná HTML ukážka

<details>
<summary>README.md</summary>

<!-- lab: README.md -->
~~~markdown
# VORKEI · Kontrola opráv pred odovzdaním

Samostatný experiment pre P05 a P07. Vzory vychádzajú zo zadaní repair-4 a repair-15 v server/evals/generation/cases.json, GreenAAA 97c43c4. Sú to vlastné HTML príklady. Produkcia, platená AI a fyzické zariadenia zostali mimo testu.

## Spustenie

Node 22 alebo novší. V rozbalenom adresári spusti

    npm ci
    npx playwright install chromium
    npm test

Voliteľne nastav BROWSER_PATH na vlastný Chromium a ATLAS_DIR na koreň rozbaleného balíka 1.2025.337.4. Bez ATLAS_DIR sa preskočí len referenčná ukážka Blink. Jej presný názov a pôvodné meranie sú v measured.json. Balík neobsahuje binárky ani kód Atlasu. SHOTS=1 zapne snímky. Výstup nového behu je results.json.

## Interpretácia

Očakávaj štyri FAIL a dva PASS. Testovací proces skončí úspešne, ak odhalí obidve chyby a obe neúplné opravy a uzná obe správne verzie. Šírky navyše pri repair-4 rozširujú pôvodné zadanie. Výsledok sa môže meniť s písmom. Pôvodný beh použil Playwright 1.62.1 a Chromium 143.0.7499.0 na Linuxe.

## Ďalší krok pre GreenAAA

Najprv pridať do CI ako samostatný test a porovnať s existujúcimi kontrolami. Pre generované aplikácie vytvoriť adaptéry podľa roly prvku a očakávaného výsledku. Tento lokálny skript je iba pre dodané príklady. Cudzí kód patrí do izolovaného workera P04. Výsledky naviazať na presnú verziu projektu. Chýbajúce meranie označiť NOT TESTED. Pred blokovaním vydania zmerať falošné poplachy na širšej sade P05.
~~~

</details>

<details>
<summary>package.json</summary>

<!-- lab: package.json -->
~~~json
{"name":"vorkei-browser-proof","private":true,"version":"0.1.0","scripts":{"test":"node test.cjs"},"devDependencies":{"playwright":"1.62.1"},"engines":{"node":">=22"}}
~~~

</details>

<details>
<summary>package-lock.json</summary>

<!-- lab: package-lock.json -->
~~~json
{
  "name": "vorkei-browser-proof",
  "version": "0.1.0",
  "lockfileVersion": 3,
  "requires": true,
  "packages": {
    "": {
      "name": "vorkei-browser-proof",
      "version": "0.1.0",
      "devDependencies": {
        "playwright": "1.62.1"
      },
      "engines": {
        "node": ">=22"
      }
    },
    "node_modules/fsevents": {
      "version": "2.3.2",
      "resolved": "https://registry.npmjs.org/fsevents/-/fsevents-2.3.2.tgz",
      "integrity": "sha512-xiqMQR4xAeHTuB9uWm+fFRcIOgKBMiOBP+eXiyT7jsgVCq1bkVygt00oASowB7EdtpOHaaPgKt812P9ab+DDKA==",
      "dev": true,
      "hasInstallScript": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "darwin"
      ],
      "engines": {
        "node": "^8.16.0 || ^10.6.0 || >=11.0.0"
      }
    },
    "node_modules/playwright": {
      "version": "1.62.1",
      "resolved": "https://registry.npmjs.org/playwright/-/playwright-1.62.1.tgz",
      "integrity": "sha512-0M+L3LAD8/nm554LOla9Ayx0j0tmFZ0FBcoQ7F1VuVHpM/XpiC8RcDzBQB8W5+hA8L22THxELzeF+2WcUzvcLg==",
      "dev": true,
      "license": "Apache-2.0",
      "dependencies": {
        "playwright-core": "1.62.1"
      },
      "bin": {
        "playwright": "cli.js"
      },
      "engines": {
        "node": ">=20"
      },
      "optionalDependencies": {
        "fsevents": "2.3.2"
      }
    },
    "node_modules/playwright-core": {
      "version": "1.62.1",
      "resolved": "https://registry.npmjs.org/playwright-core/-/playwright-core-1.62.1.tgz",
      "integrity": "sha512-wPYSwEBJY9GHraISXqyqtx0na0LpO3XEX7jNDhntbex7tzUS7kLnZsOlFruFJB4Hi/rhDMjXGqHewDZ68nYZVw==",
      "dev": true,
      "license": "Apache-2.0",
      "bin": {
        "playwright-core": "cli.js"
      },
      "engines": {
        "node": ">=20"
      }
    }
  }
}
~~~

</details>

<details>
<summary>demo.html</summary>

<!-- lab: demo.html -->
~~~html
<!doctype html>
<html lang="sk"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>VORKEI · Kontrolné príklady</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f3f5f8;color:#162728;font:15px Arial,sans-serif}
header{background:#152827;color:white;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:13px 20px;position:relative;z-index:2}
strong{font-size:17px;letter-spacing:1.6px}
nav{display:flex;align-items:center;gap:16px;font-size:14px;white-space:nowrap;min-height:32px}
button,input{font:inherit;border-radius:8px;padding:10px 14px;border:0;color:inherit;cursor:pointer;background:#d7f870;font-weight:600}
nav button{background:#2c4745;font-size:14px;padding:8px 11px}
aside{flex-basis:100%;padding:10px 0}
main{padding:18px 20px;max-width:1000px;margin:auto}
h1{font-size:27px;margin:0 0 16px;line-height:34px}
p{line-height:1.5;color:#59706e}
form{padding:18px 0}
input{display:block;background:white;width:100%;margin-top:8px}
body[data-case="4"] header{position:fixed;inset:0 0 auto}
body[data-case="4"] main{padding-top:76px}
/* A repair that only accounts for narrow phones. */
@media(max-width:400px){body[data-case="4"][data-mode="partial"] main{padding-top:124px}}
body[data-case="4"][data-mode="fixed"] header{position:sticky;top:0}
body[data-case="4"][data-mode="fixed"] main{padding-top:18px}
.table{background:white;border-radius:10px}
table{width:100%;min-width:730px;border-collapse:collapse;white-space:nowrap;text-align:right;font-size:14px}
th,td{padding:16px 14px;border-bottom:1px solid #e8ebea}
th:first-child,td:first-child{text-align:left}
th{background:#e2e9ed;font-size:13px}
th button{padding:6px 9px}
body[data-mode="partial"] .table{overflow-x:clip}
body[data-mode="fixed"] .table{overflow-x:auto}
section{padding:18px 15px;border-radius:12px;background:white;margin-top:22px;border:1px solid #e0e6ea}
section b{display:block;margin-bottom:8px}
section span{font-size:13px;color:#59706e}
</style>
<body>
<header><strong>FORMA / 08</strong><nav><span>Prehľad</span><span>Dokumenty</span><span>Výkazy</span><button aria-expanded="false">Menu</button></nav><aside hidden>Prehľad · Dokumenty · Výkazy</aside></header>
<main>
<h1>Objednávky</h1>
<div id="orders">
<button id="new">+ Nová objednávka</button>
<form hidden><label>Názov položky<input></label></form>
<section><b>OBJ-0824</b><span>27. decembra · Pripravená na odoslanie</span></section>
<section><b>OBJ-0823</b><span>26. decembra · Doručená</span></section>
</div>
<div id="stock" hidden>
<div class="table" tabindex="0" role="region" aria-label="Stav skladu"><table>
<thead><tr><th>Položka</th><th>Sklad</th><th>Rezervované</th><th>Dodávka</th><th><button>Množstvo ↑</button></th></tr></thead>
<tbody><tr><td>Demo industrial spare part</td><td>BA</td><td>4</td><td>20</td><td>12</td></tr>
<tr><td>Ložisko 10 mm</td><td>KE</td><td>0</td><td>10</td><td>3</td></tr>
<tr><td>Oceľová podložka</td><td>BA</td><td>5</td><td>30</td><td>28</td></tr></tbody></table></div>
<p>3 položky · všetky sklady</p>
</div>
</main>
<script>
const $=s=>document.querySelector(s);
function setup(id,mode) {
 document.body.dataset.case=id; document.body.dataset.mode=mode;
 $('#orders').hidden=id!==4; $('#stock').hidden=id!==15;
 $('h1').textContent=id===4?'Objednávky':'Sklad';
}
$('nav button').onclick=e=>{const el=$('aside');el.hidden=!el.hidden;e.currentTarget.setAttribute('aria-expanded',String(!el.hidden))};
$('#new').onclick=()=>{$('form').hidden=false};
$('th button').onclick=()=>{const t=$('tbody');[...t.rows].sort((a,b)=>+a.cells[4].textContent - +b.cells[4].textContent).forEach(r=>t.appendChild(r))};
const args=new URLSearchParams(location.search);
setup(args.get('case')==='15'?15:4,args.get('mode')||'bad');
</script>
</body></html>
~~~

</details>

<details>
<summary>test.cjs</summary>

<!-- lab: test.cjs -->
~~~javascript
const fs = require('node:fs');
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const html = fs.readFileSync(__dirname + '/demo.html','utf8');
const range = async (p, width) => {
  await p.setViewportSize({width,height:844});
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
};
const state = p => p.evaluate(()=>{
 const $=s=>document.querySelector(s), h=$('h1'), a=h.getBoundingClientRect(), b=$('header').getBoundingClientRect();
 const box=$('.table'), cell=$('tbody td:last-child'), col=cell.getBoundingClientRect(), rect=box.getBoundingClientRect();
 const doc=document.documentElement;
 const topAt=(e,r)=>e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
 return {
   title:h.textContent, overlap:Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)),
   titleOnTop:topAt(h,a),titleVisible:a.width>0 && a.height>0 && a.top>=0 && a.bottom<=innerHeight && getComputedStyle(h).visibility==='visible' && getComputedStyle(h).opacity!=='0',
   doc:doc.scrollWidth,width:doc.clientWidth, navX:$('nav').getBoundingClientRect().left,x:scrollX,
   tableX:box.scrollLeft,tableW:box.clientWidth,contentW:box.scrollWidth,
   lastVisible:col.width>0 && col.left>=Math.max(0,rect.left)-0.5 && col.right<=Math.min(innerWidth,rect.right)+0.5 && topAt(cell,col)
 };
});
const readable = s => s.title==='Objednávky' && s.titleVisible && s.titleOnTop && s.overlap===0;
const modes=['bad','partial','fixed'];
const result={playwright:require('playwright/package.json').version,atlas:null,cases:[]};
async function run(){
 const browser=await chromium.launch(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{});
 try {
 result.browser=browser.version();
 if(process.env.ATLAS_DIR){
   const f='SOURCES/third_party/blink/web_tests/tables/mozilla/marvin/table_overflow_hidden_td.html';
   const raw=fs.readFileSync(require('node:path').join(process.env.ATLAS_DIR,f));
   assert.equal(createHash('sha256').update(raw).digest('hex'),'09f5c3d50ab33c14208b159cd2ddc727be92bc6d5fcd33b6197c93387af78c7b');
   const p=await browser.newPage({offline:true,javaScriptEnabled:false,viewport:{width:390,height:844}});
   await p.setContent(raw.toString());
   result.atlas={file:f,...await p.evaluate(()=>{
    const d=document.documentElement,c=document.querySelector('td');
    return {viewport:d.clientWidth,page:d.scrollWidth,cell:c.clientWidth,content:c.scrollWidth,overflow:getComputedStyle(c).overflowX}
   })};
   await p.close();
   console.log('Atlas reference', result.atlas);
 }
 for(const id of [4,15]) for(const mode of modes){
   const p=await browser.newPage({offline:true,viewport:{width:390,height:844},reducedMotion:'reduce'});
   const errors=[];
   p.on('pageerror',err=>errors.push(err.message));
   await p.setContent(html);
   await p.evaluate(([i,m])=>setup(i,m),[id,mode]);
   const log={id,mode,checks:{},errors};
   const snap=async label=>{if(process.env.SHOTS){fs.mkdirSync('shots',{recursive:true});await p.screenshot({path:'shots/'+id+'-'+mode+'-'+label+'.png',clip:{x:0,y:0,width:390,height:350}})}};
   const c=log.checks;
   const start=await state(p);await snap('start');
   if(id===4){
     c.at390=readable(start);log.overlap390=start.overlap;
     await p.click('nav button');await p.locator('aside').waitFor({state:'visible'});
     await p.click('nav button');await p.locator('aside').waitFor({state:'hidden'});
     c.afterMenu=readable(await state(p));
     await range(p,1280);
     await p.click('#new');
     c.desktop=await p.locator('form input').isVisible() && readable(await state(p));
     const failures=[];
     for(const w of [360,375,390,400,412,430,480,768,1280]){
       await range(p,w);
       const curr=await state(p);
       if(!readable(curr)) failures.push(w);
       if(w===412)log.overlap412=curr.overlap;
     }
     log.failedWidths=failures;
     c.extraWidths=failures.length===0;
   } else {
     c.at390=start.doc<=start.width;
     log.start={doc:start.doc,visible:start.tableW,total:start.contentW};
     const rect=await p.locator('.table').boundingBox();
     await p.mouse.move(rect.x+55,rect.y+100);
     await p.mouse.wheel(980,0);
     // Wait for the scrolling compositor. No programmatic scrollIntoView or forced clicks.
     await p.waitForFunction(()=>document.querySelector('.table').scrollLeft>0 || window.scrollX>0,undefined,{timeout:750}).catch(err=>{if(err.name!=='TimeoutError')throw err});
     await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
     const after=await state(p);
     log.after={pageX:after.x,tableX:after.tableX,navDelta:after.navX-start.navX,lastVisible:after.lastVisible};
     c.lastColumn=after.tableX>0 && after.x===0 && after.navX===start.navX && after.lastVisible;
     await snap('end');
     await range(p,1280);
     const order=()=>p.locator('tbody td:last-child').allTextContents();
     const before=await order();
     await p.click('th button');
     c.desktop=before.join()==='12,3,28' && (await order()).join()==='3,12,28';
   }
   await p.close();
   log.status=Object.values(c).every(Boolean)&&!errors.length?'PASS':'FAIL';
   result.cases.push(log);
   console.log(JSON.stringify(log));
 }
 fs.writeFileSync('results.json',JSON.stringify(result,null,2)+'\n');
 for(const t of result.cases){
   assert.deepEqual(t.errors,[]);
   assert.equal(t.checks.desktop,true);
   assert.equal(t.status,t.mode==='fixed'?'PASS':'FAIL');
   if(t.mode==='bad')assert.equal(t.checks.at390,false);
   if(t.mode==='partial'){
     assert.equal(t.checks.at390,true);
     if(t.id===4){assert.equal(t.checks.afterMenu,true);assert.ok(t.failedWidths.includes(412))}
     if(t.id===15)assert.equal(t.checks.lastColumn,false);
   }
 }
 console.log('PASS: expected outcomes for all six controlled variants');
 } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
~~~

</details>

<details>
<summary>measured.json</summary>

<!-- lab: measured.json -->
~~~json
{
  "playwright": "1.62.1",
  "atlas": {
    "file": "SOURCES/third_party/blink/web_tests/tables/mozilla/marvin/table_overflow_hidden_td.html",
    "viewport": 390,
    "page": 390,
    "cell": 14,
    "content": 704,
    "overflow": "hidden"
  },
  "cases": [
    {
      "id": 4,
      "mode": "bad",
      "checks": {
        "at390": false,
        "afterMenu": false,
        "desktop": true,
        "extraWidths": false
      },
      "errors": [],
      "overlap390": 14,
      "overlap412": 14,
      "failedWidths": [
        360,
        375,
        390,
        400,
        412,
        430
      ],
      "status": "FAIL"
    },
    {
      "id": 4,
      "mode": "partial",
      "checks": {
        "at390": true,
        "afterMenu": true,
        "desktop": true,
        "extraWidths": false
      },
      "errors": [],
      "overlap390": 0,
      "overlap412": 14,
      "failedWidths": [
        412,
        430
      ],
      "status": "FAIL"
    },
    {
      "id": 4,
      "mode": "fixed",
      "checks": {
        "at390": true,
        "afterMenu": true,
        "desktop": true,
        "extraWidths": true
      },
      "errors": [],
      "overlap390": 0,
      "overlap412": 0,
      "failedWidths": [],
      "status": "PASS"
    },
    {
      "id": 15,
      "mode": "bad",
      "checks": {
        "at390": false,
        "lastColumn": false,
        "desktop": true
      },
      "errors": [],
      "start": {
        "doc": 750,
        "visible": 350,
        "total": 730
      },
      "after": {
        "pageX": 360,
        "tableX": 0,
        "navDelta": -360,
        "lastVisible": false
      },
      "status": "FAIL"
    },
    {
      "id": 15,
      "mode": "partial",
      "checks": {
        "at390": true,
        "lastColumn": false,
        "desktop": true
      },
      "errors": [],
      "start": {
        "doc": 390,
        "visible": 350,
        "total": 730
      },
      "after": {
        "pageX": 0,
        "tableX": 0,
        "navDelta": 0,
        "lastVisible": false
      },
      "status": "FAIL"
    },
    {
      "id": 15,
      "mode": "fixed",
      "checks": {
        "at390": true,
        "lastColumn": true,
        "desktop": true
      },
      "errors": [],
      "start": {
        "doc": 390,
        "visible": 350,
        "total": 730
      },
      "after": {
        "pageX": 0,
        "tableX": 380,
        "navDelta": 0,
        "lastVisible": true
      },
      "status": "PASS"
    }
  ],
  "browser": "143.0.7499.0"
}
~~~

</details>

<details>
<summary>VORKEI-Atlas-Lab.html</summary>

<!-- lab: VORKEI-Atlas-Lab.html -->
~~~html
<!doctype html>
<html lang="sk">
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>VORKEI · Ako overiť opravu</title>
<style>
*{box-sizing:border-box}
:root{color-scheme:dark;--green:#c0f996;--text:#f6f7f4;--dim:#b4bab5;--border:#393b3b;--red:#ffa48a}
body{margin:0;background:#141615;color:var(--text);font:16px/1.53 system-ui,sans-serif}
main{width:min(1060px,93%);margin:auto;padding:30px 0 42px}
header, .bar,.controls,.switch{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
header{border-bottom:1px solid var(--border);padding-bottom:18px}
.brand{font-size:20px;letter-spacing:3.2px;font-weight:840;display:flex;align-items:center;gap:9px}
.brand svg{height:24px;width:28px}
small,.small,.tag{font:600 12px/1.6 ui-monospace,monospace;letter-spacing:.04em;color:var(--dim)}
.tag{color:var(--green)}
h1{font-size:clamp(35px,5.1vw,65px);letter-spacing:-.054em;line-height:1.04;margin:38px 0 18px;font-weight:680}
h1 em{font-style:normal;color:var(--green)}
p{color:var(--dim);margin:8px 0 16px}
.intro{max-width:760px;font-size:17px}
.panel{padding:21px;background:#1e2120;border:1px solid var(--border);border-radius:20px;margin-top:27px}
button{color:var(--text);border:1px solid #525653;background:#252827;border-radius:10px;font:600 14px/1.3 system-ui,sans-serif;cursor:pointer;padding:12px 15px;min-height:44px}
button[aria-pressed=true]{background:var(--green);border-color:var(--green);color:#15210f}
button:hover{border-color:var(--green)}
button:focus-visible{outline:2px solid white;outline-offset:3px}
.switch{gap:7px;justify-content:flex-start}
.controls{margin:20px 0 13px;border-top:1px solid var(--border);padding-top:18px}
.controls button{font-size:13px;padding:10px 12px}
#widths button{font-family:ui-monospace,monospace}
#screen{position:relative;max-width:100%;margin:0 auto;overflow:hidden;border-radius:10px;box-shadow:0 6px 15px #0001}
iframe{border:0;display:block;transform-origin:top left;position:absolute;inset:0;color-scheme:light}
#stage{background:radial-gradient(#393e3b 1px,transparent 1px) center/14px 14px,#181b19;padding:19px 0;border-radius:13px;overflow:hidden}
.grid{display:grid;grid-template-columns:1.2fr 1fr;gap:28px;align-items:center}
.output{padding:8px 16px 8px 0;min-width:0}
.output h2{margin:8px 0 12px;font-size:27px;line-height:1.17;letter-spacing:-.03em}
.output p{font-size:15px;min-height:68px}
#trial{background:transparent;color:var(--green);border-color:#617b50}
#observed{display:block;color:#e3e7e2;font-size:14px;padding-top:12px}
h2{font-size:clamp(24px,3vw,34px);line-height:1.2;letter-spacing:-.035em;margin:40px 0 16px}
.cells{display:grid;grid-template-columns:1fr 1fr;gap:16px}
article{border-top:1px solid #575c59;padding:16px 0}
h3{font-size:18px;margin:6px 0}
.row{display:grid;grid-template-columns:1fr auto;align-items:baseline;gap:10px;padding:11px 0;border-bottom:1px solid var(--border);font-size:14px}
.fail{color:var(--red)} .pass{color:var(--green)}
.note{border:1px solid var(--border);padding:17px 19px;border-radius:12px;color:var(--dim);font-size:14px;overflow-wrap:anywhere}
.note b{color:var(--text)}
a{color:var(--green)}
footer{margin-top:24px;color:var(--dim);font-size:13px;overflow-wrap:anywhere}
@media(max-width:780px){.grid,.cells{grid-template-columns:1fr;gap:12px}.panel{padding:13px}.output{padding:5px}.output p{min-height:0}.controls{gap:9px;margin:14px 0}.switch{width:100%;gap:5px}.switch button{flex:1;font-size:13px;padding:9px 5px}main{padding-top:17px}#stage{padding:8px 0}.bar>.small{display:none}.brand{font-size:17px}h1{margin-top:26px}header small{font-size:10px}.intro{font-size:15px}}
</style>
<main>
<header><div class="brand"><svg viewBox="0 0 30 25" aria-hidden="true"><path fill="#c0f996" d="M0 1h8l7 13 7-13h8L17 24h-4z"/></svg>VORKEI</div><small>LOKÁLNY EXPERIMENT / P05</small></header>
<h1>Prejde testom.<br><em>Prejde aj prstom?</em></h1>
<p class="intro">Dve modelové úlohy z VORKEI ukazujú, prečo má agent po oprave zopakovať cestu používateľa. Prepni variant a vyskúšaj si, čo by jednoduchá kontrola prehliadla.</p>
<noscript><p>Pre interaktívnu ukážku otvor súbor v prehliadači s JavaScriptom. Namerané výsledky nájdeš nižšie.</p></noscript>
<section class="panel" id="interactive" hidden>
<div class="bar"><div class="switch" id="cases"><button data-v="4">01 · Nadpis</button><button data-v="15">02 · Tabuľka</button></div><span class="small">ŽIVÁ UKÁŽKA · SYNTETICKÉ DÁTA</span></div>
<div class="controls"><div class="switch" id="modes"><button data-v="bad">Chyba</button><button data-v="partial">Zdanlivá oprava</button><button data-v="fixed">Oprava</button></div>
<div class="switch" id="widths"><button data-v="390">390 px</button><button data-v="412">412 px</button><button data-v="430">430 px</button></div></div>
<div class="grid"><div id="stage"><div id="screen"><iframe title="Testovacia appka so syntetickými dátami" height="360"></iframe></div></div>
<div class="output" aria-live="polite"><div class="tag" id="status"></div><h2 id="heading"></h2><p id="reason"></p><button id="trial">Otvoriť a zavrieť menu</button><output id="observed"></output></div></div>
</section>
<h2>Čo nameral Chromium 143</h2>
<p>Šesť zámerne pripravených variantov. FAIL pri chybnom variante znamená, že kontrola našla chybu. Čísla nižšie sú z lokálneho behu, v tvojom prehliadači sa môžu pre písmo líšiť.</p>
<div class="cells">
<article><small>REPAIR-4 / OBJEDNÁVKY</small><h3>Hlavička cez nadpis</h3>
<div class="row"><span>Pôvodná chyba pri 390 px</span><b class="fail">14 px prekrytie</b></div>
<div class="row"><span>Čiastočná oprava pri 390 a 1280 px</span><b class="pass">PASS</b></div>
<div class="row"><span>Tá istá oprava pri 412 a 430 px</span><b class="fail">14 px prekrytie</b></div>
<div class="row"><span>Hlavička v toku stránky</span><b class="pass">9 / 9 šírok</b></div>
<p>Menu sme pri 390 px otvorili aj zavreli. Pri 1280 px sme overili otvorenie formulára. Deväť šírok sa týka merania nadpisu pri zatvorenom menu.</p></article>
<article><small>REPAIR-15 / SKLAD</small><h3>Odrezaný posledný stĺpec</h3>
<div class="row"><span>Šírka stránky na 390 px pred opravou</span><b class="fail">750 px</b></div>
<div class="row"><span>Orezanie na 390 px</span><b class="fail">Stĺpec skrytý</b></div>
<div class="row"><span>Posun po oprave · tabuľka / stránka</span><b class="pass">380 / 0 px</b></div>
<div class="row"><span>Číselné zoradenie pri 1280 px</span><b class="pass">3 → 12 → 28</b></div>
<p>Pri 390 px sme použili vodorovný vstup kolieska myši. Kontrola sleduje polohu navigácie aj viditeľnosť hodnoty posledného stĺpca. Dotyk fyzického telefónu sme netestovali.</p></article>
</div>
<div class="note"><b>Prečo sme začali Atlasom</b><br>V pôvodnom teste Blink <code>table_overflow_hidden_td.html</code> mala stránka aj obrazovka 390 px. Bunka mala k dispozícii 14 px pre obsah široký 704 px. Ide o zámerný príklad správania CSS. O tom, či je skrytie chyba, rozhoduje účel konkrétneho prvku.</div>
<h2>Ako to zapojiť do VORKEI</h2>
<div class="cells"><article><small>01 / P05 → P07</small><h3>Pred zmenou aj po zmene</h3><p>Rovnaké úlohy spustiť na rovnakých dátach. V oboch verziách porovnať výsledok akcie, polohu prvkov a viditeľnosť dôležitých údajov. Pri zlyhaní ukázať presný krok a šírku.</p></article><article><small>02 / P09 → P12</small><h3>Zachovať pracovný postup</h3><p>Keď používateľ označí „Toto musí fungovať vždy“, uložiť očakávaný výsledok a bezpečné testovacie dáta k projektu. Po každej ďalšej zmene overiť, že sa postup nezmenil. Neposielať súkromné údaje do modelu.</p></article></div>
<footer>Chromium 143.0.7499.0 · Playwright 1.62.1 · Lokálne HTML ukážky · Bez zásahu do produkcie.<br>
<a href="https://github.com/vorkei/GreenAAA/blob/97c43c44889d8dfa71d341eeaed46852476665f3/server/evals/generation/cases.json#L1898">Zadanie 04</a> · <a href="https://github.com/vorkei/GreenAAA/blob/97c43c44889d8dfa71d341eeaed46852476665f3/server/evals/generation/cases.json#L2228">Zadanie 15</a> · <a href="https://github.com/vorkei/GreenAAA/blob/97c43c44889d8dfa71d341eeaed46852476665f3/server/agent/verifyGate.ts#L99">Kontrola buildu</a></footer>
</main>
<script>
const demo="\u003c!doctype html>\n\u003chtml lang=\"sk\">\u003cmeta charset=\"utf-8\">\u003cmeta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n\u003ctitle>VORKEI · Kontrolné príklady\u003c/title>\n\u003cstyle>\n*{box-sizing:border-box}\nbody{margin:0;background:#f3f5f8;color:#162728;font:15px Arial,sans-serif}\nheader{background:#152827;color:white;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:13px 20px;position:relative;z-index:2}\nstrong{font-size:17px;letter-spacing:1.6px}\nnav{display:flex;align-items:center;gap:16px;font-size:14px;white-space:nowrap;min-height:32px}\nbutton,input{font:inherit;border-radius:8px;padding:10px 14px;border:0;color:inherit;cursor:pointer;background:#d7f870;font-weight:600}\nnav button{background:#2c4745;font-size:14px;padding:8px 11px}\naside{flex-basis:100%;padding:10px 0}\nmain{padding:18px 20px;max-width:1000px;margin:auto}\nh1{font-size:27px;margin:0 0 16px;line-height:34px}\np{line-height:1.5;color:#59706e}\nform{padding:18px 0}\ninput{display:block;background:white;width:100%;margin-top:8px}\nbody[data-case=\"4\"] header{position:fixed;inset:0 0 auto}\nbody[data-case=\"4\"] main{padding-top:76px}\n/* A repair that only accounts for narrow phones. */\n@media(max-width:400px){body[data-case=\"4\"][data-mode=\"partial\"] main{padding-top:124px}}\nbody[data-case=\"4\"][data-mode=\"fixed\"] header{position:sticky;top:0}\nbody[data-case=\"4\"][data-mode=\"fixed\"] main{padding-top:18px}\n.table{background:white;border-radius:10px}\ntable{width:100%;min-width:730px;border-collapse:collapse;white-space:nowrap;text-align:right;font-size:14px}\nth,td{padding:16px 14px;border-bottom:1px solid #e8ebea}\nth:first-child,td:first-child{text-align:left}\nth{background:#e2e9ed;font-size:13px}\nth button{padding:6px 9px}\nbody[data-mode=\"partial\"] .table{overflow-x:clip}\nbody[data-mode=\"fixed\"] .table{overflow-x:auto}\nsection{padding:18px 15px;border-radius:12px;background:white;margin-top:22px;border:1px solid #e0e6ea}\nsection b{display:block;margin-bottom:8px}\nsection span{font-size:13px;color:#59706e}\n\u003c/style>\n\u003cbody>\n\u003cheader>\u003cstrong>FORMA / 08\u003c/strong>\u003cnav>\u003cspan>Prehľad\u003c/span>\u003cspan>Dokumenty\u003c/span>\u003cspan>Výkazy\u003c/span>\u003cbutton aria-expanded=\"false\">Menu\u003c/button>\u003c/nav>\u003caside hidden>Prehľad · Dokumenty · Výkazy\u003c/aside>\u003c/header>\n\u003cmain>\n\u003ch1>Objednávky\u003c/h1>\n\u003cdiv id=\"orders\">\n\u003cbutton id=\"new\">+ Nová objednávka\u003c/button>\n\u003cform hidden>\u003clabel>Názov položky\u003cinput>\u003c/label>\u003c/form>\n\u003csection>\u003cb>OBJ-0824\u003c/b>\u003cspan>27. decembra · Pripravená na odoslanie\u003c/span>\u003c/section>\n\u003csection>\u003cb>OBJ-0823\u003c/b>\u003cspan>26. decembra · Doručená\u003c/span>\u003c/section>\n\u003c/div>\n\u003cdiv id=\"stock\" hidden>\n\u003cdiv class=\"table\" tabindex=\"0\" role=\"region\" aria-label=\"Stav skladu\">\u003ctable>\n\u003cthead>\u003ctr>\u003cth>Položka\u003c/th>\u003cth>Sklad\u003c/th>\u003cth>Rezervované\u003c/th>\u003cth>Dodávka\u003c/th>\u003cth>\u003cbutton>Množstvo ↑\u003c/button>\u003c/th>\u003c/tr>\u003c/thead>\n\u003ctbody>\u003ctr>\u003ctd>Demo industrial spare part\u003c/td>\u003ctd>BA\u003c/td>\u003ctd>4\u003c/td>\u003ctd>20\u003c/td>\u003ctd>12\u003c/td>\u003c/tr>\n\u003ctr>\u003ctd>Ložisko 10 mm\u003c/td>\u003ctd>KE\u003c/td>\u003ctd>0\u003c/td>\u003ctd>10\u003c/td>\u003ctd>3\u003c/td>\u003c/tr>\n\u003ctr>\u003ctd>Oceľová podložka\u003c/td>\u003ctd>BA\u003c/td>\u003ctd>5\u003c/td>\u003ctd>30\u003c/td>\u003ctd>28\u003c/td>\u003c/tr>\u003c/tbody>\u003c/table>\u003c/div>\n\u003cp>3 položky · všetky sklady\u003c/p>\n\u003c/div>\n\u003c/main>\n\u003cscript>\nconst $=s=>document.querySelector(s);\nfunction setup(id,mode) {\n document.body.dataset.case=id; document.body.dataset.mode=mode;\n $('#orders').hidden=id!==4; $('#stock').hidden=id!==15;\n $('h1').textContent=id===4?'Objednávky':'Sklad';\n}\n$('nav button').onclick=e=>{const el=$('aside');el.hidden=!el.hidden;e.currentTarget.setAttribute('aria-expanded',String(!el.hidden))};\n$('#new').onclick=()=>{$('form').hidden=false};\n$('th button').onclick=()=>{const t=$('tbody');[...t.rows].sort((a,b)=>+a.cells[4].textContent - +b.cells[4].textContent).forEach(r=>t.appendChild(r))};\nconst args=new URLSearchParams(location.search);\nsetup(args.get('case')==='15'?15:4,args.get('mode')||'bad');\n\u003c/script>\n\u003c/body>\u003c/html>\n";
const $=s=>document.querySelector(s), frame=$('iframe');
let id=4,mode='partial',width=412;
function scale(){
 const ratio=Math.min(1,$('#stage').clientWidth/width);
 frame.width=width;frame.style.transform='scale('+ratio+')';
 $('#screen').style.width=(width*ratio)+'px';$('#screen').style.height=(360*ratio)+'px';
}
function measure(){
 const doc=frame.contentDocument, q=s=>doc.querySelector(s);
 if(!q('h1'))return;
 const rect=s=>q(s).getBoundingClientRect();
 const delta=Math.max(0,Math.min(rect('header').bottom,rect('h1').bottom)-rect('h1').top);
 const left=rect('tbody td:last-child'), table=rect('.table');
 const show=left.right<=Math.min(width,table.right)+0.5 && left.left>=Math.max(0,table.left)-0.5;
 const x=doc.documentElement.scrollWidth;
 $('#observed').textContent=id===4?'Teraz v ukážke · prekrytie '+Math.round(delta)+' px.':'Šírka stránky '+x+' px · posledná hodnota '+(show?'viditeľná':'mimo výrezu')+'.';
}
function render(){
 for(const [key,val] of [['cases',id],['modes',mode],['widths',width]]) {
  for(const b of document.querySelectorAll('#'+key+' button'))b.setAttribute('aria-pressed',String(b.dataset.v===String(val)));
 }
 scale();$('#observed').textContent='';
 const text=id===4?{
  bad:['Menu zakrýva nadpis','Pevná hlavička sa zalomila do dvoch riadkov. Priestor nad obsahom stále počíta iba s jedným.'],
  partial:['390 px nestačí','Odstup sme zväčšili iba do 400 px. Prepni medzi 390 a 412 px. Rovnaký nadpis sa na širšom telefóne opäť schová.'],
  fixed:['Menu má svoje miesto','Hlavička s polohou sticky si v rozložení ponechá svoju skutočnú výšku. Vyskúšaj aj otvorenie a zatvorenie menu.']
 }:{
  bad:['Pohne sa celá stránka','Skús sa dostať k množstvu. Tabuľka je širšia ako displej a spolu s ňou sa posunie aj navigácia.'],
  partial:['Stĺpec zmizol','Stránka sa už nerozťahuje. Orezanie tabuľky však znemožnilo dostať sa k množstvu. Vyskúšaj tlačidlo nižšie.'],
  fixed:['Posúva sa iba tabuľka','Posuň sa doprava. Uvidíš aj množstvo, zatiaľ čo menu zostane na svojom mieste.']
 };
 $('#status').textContent='REPAIR-'+id+' / '+width+' PX';
 $('#heading').textContent=text[mode][0];$('#reason').textContent=text[mode][1];
 $('#trial').textContent=id===4?'Otvoriť menu':'Posunúť k množstvu';
 frame.onload=()=>{const d=frame.contentDocument;frame.contentWindow.setup(id,mode);
 d.addEventListener('scroll',measure,true);d.addEventListener('click',()=>requestAnimationFrame(()=>{
  if(id===4)$('#trial').textContent=d.querySelector('aside').hidden?'Otvoriť menu':'Zavrieť menu';measure()
 }));measure()};
 frame.srcdoc=demo;
}
$('#trial').onclick=()=>{
 const d=frame.contentDocument;
 if(id===4)d.querySelector('nav button').click();
 else {
  const box=d.querySelector('.table'), win=frame.contentWindow;
  const back=box.scrollLeft>0||win.scrollX>0;
  box.scrollLeft=back?0:1000;win.scrollTo(back?0:1000,0);
  $('#trial').textContent=box.scrollLeft>0||win.scrollX>0?'Späť na začiatok':'Posunúť k množstvu';
  measure();
  if(mode==='partial')$('#observed').textContent+=' Posun je zablokovaný.';
 }
};
for(const group of ['cases','modes','widths'])$('#'+group).onclick=e=>{
 const value=e.target.dataset.v;if(!value)return;
 if(group==='cases'){id=+value;width=id===4?412:390;mode='partial'}
 if(group==='modes')mode=value;
 if(group==='widths')width=+value;
 render();
};
$('#interactive').hidden=false;window.addEventListener('resize',scale);render();
</script></html>
~~~

</details>

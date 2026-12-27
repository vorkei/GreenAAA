import { useId, useMemo, useState, type ReactNode } from 'react';
import {
  Alert, Button, Card, Chart, Checkbox, DateField, Dialog, Drawer, EmptyState, Form, IconButton, Link, NumberField, Pagination, Progress,
  RadioGroup, Search, Select, Skeleton, Stat, Switch, Table, Tabs, Textarea, TextField, Toast, ToastRegion,
} from '../index';

function Part({ name, children, wide = false }: { name: string; children: ReactNode; wide?: boolean }) {
  const id = useId();
  return <section aria-labelledby={id} className="grid min-w-0 content-start gap-3"><h2 id={id}>{name}</h2><div className={wide ? 'grid min-w-0 gap-4 md:grid-cols-3' : 'grid min-w-0 gap-3'}>{children}</div></section>;
}
const wait = (ms: number) => new Promise(resolve => window.setTimeout(resolve, ms));
const nothing = () => undefined;
const people = [
  { id: 'Ľubica', city: 'Žilina', visits: 12 }, { id: 'Štefan', city: 'Košice', visits: 3 }, { id: 'Cyril', city: 'Banská Bystrica', visits: 40 },
];
const collator = new Intl.Collator('sk');

export function Gallery() {
  const [name, setName] = useState('');
  const [open, setOpen] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [clicks, setClicks] = useState(0);
  const [note, setNote] = useState('Dobrý deň');
  const [service, setService] = useState('');
  const [agree, setAgree] = useState(false);
  const [time, setTime] = useState('rano');
  const [mail, setMail] = useState(true);
  const [date, setDate] = useState('2027-01-08');
  const [count, setCount] = useState<number | null>(2);
  const [sort, setSort] = useState<{ key: string; direction: 'ascending' | 'descending' }>();
  const [chosen, setChosen] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [searches, setSearches] = useState(0);
  const [tab, setTab] = useState('info');
  const [toast, setToast] = useState<'success' | 'error' | null>(null);
  const [sent, setSent] = useState(0);
  const [tries, setTries] = useState(0);
  const rows = useMemo(() => !sort ? people : [...people].sort((a, b) => (sort.direction === 'ascending' ? 1 : -1) * (sort.key === 'visits' ? a.visits - b.visits : collator.compare(a.id, b.id))), [sort]);
  const found = people.filter(person => person.id.toLocaleLowerCase('sk').includes(query.toLocaleLowerCase('sk')));

  return (
    <main className="mx-auto grid max-w-[1200px] gap-10 px-4 py-8">
      <h1>Komponenty</h1>
      <Part name="Button">
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setClicks(clicks + 1)}>Uložiť zmeny</Button>
          <Button variant="secondary" icon="plus">Pridať položku</Button>
          <Button variant="ghost">Zobraziť viac</Button>
          <Button variant="danger" icon="trash">Vymazať</Button>
          <Button loading onClick={() => setClicks(clicks + 100)}>Ukladá sa</Button>
          <Button disabled>Neaktívne</Button>
          <Button failed>Odoslať</Button>
        </div>
        <p role="status">Počet kliknutí: {clicks}</p>
      </Part>
      <Part name="IconButton"><div className="flex gap-3"><IconButton icon="calendar" label="Otvoriť kalendár" /><IconButton icon="trash" label="Odstrániť" loading /><IconButton icon="plus" label="Pridať" disabled /></div></Part>
      <Part name="Link"><p>Viac nájdeš <Link href="#pomoc">v pomoci</Link>, <Link href="https://www.w3.org/TR/WCAG22/" external>v pravidlách WCAG</Link> alebo <Link href="#stare" unavailable>v starom návode</Link>.</p></Part>
      <Part name="TextField" wide>
        <TextField label="Meno a priezvisko" value={name} onChange={setName} placeholder="Žofia Kováčová" hint="Tak, ako ho uvidí zákazník." required />
        <TextField label="E-mail" type="email" value="zofia@" onChange={nothing} error="Zadaj celú e-mailovú adresu." />
        <TextField label="IČO" value="12 345 678" onChange={nothing} disabled />
      </Part>
      <Part name="Textarea" wide>
        <Textarea label="Správa" value={note} onChange={setNote} maxLength={200} rows={3} />
        <Textarea label="Dôvod" value="" onChange={nothing} error="Napíš aspoň jednu vetu." rows={3} />
        <Textarea label="Interná poznámka" value="Iba na čítanie" onChange={nothing} disabled rows={3} />
      </Part>
      <Part name="Select" wide>
        <Select label="Služba" value={service} onChange={setService} placeholder="Vyber službu" options={[{ value: 'strih', label: 'Strihanie' }, { value: 'farba', label: 'Farbenie' }]} />
        <Select label="Pobočka" value="" onChange={nothing} options={[]} loading />
        <Select label="Zamestnanec" value="" onChange={nothing} options={[]} />
        <Select label="Mesto" value="" onChange={nothing} options={[{ value: 'ke', label: 'Košice' }]} error="Zoznam miest sa nenačítal celý." onRetry={() => setTries(tries + 1)} />
      </Part>
      <Part name="Checkbox" wide>
        <Checkbox label="Súhlasím s podmienkami" checked={agree} onChange={setAgree} error={agree ? undefined : 'Bez súhlasu sa nedá pokračovať.'} />
        <Checkbox label="Všetky pobočky" note="Vybrané sú 2 z 5" checked={false} indeterminate onChange={nothing} />
        <Checkbox label="Archivované" checked onChange={nothing} disabled />
      </Part>
      <Part name="RadioGroup" wide>
        <RadioGroup label="Čas návštevy" value={time} onChange={setTime} options={[{ value: 'rano', label: 'Ráno', note: '8.00 až 12.00' }, { value: 'poobede', label: 'Popoludní' }, { value: 'vecer', label: 'Večer', disabled: true }]} />
        <RadioGroup label="Platba" value="" onChange={nothing} required error="Vyber spôsob platby." options={[{ value: 'karta', label: 'Kartou' }, { value: 'hotovost', label: 'V hotovosti' }]} />
        <RadioGroup label="Doprava" value="" onChange={nothing} options={[]} />
      </Part>
      <Part name="Switch" wide>
        <Switch label="Potvrdenie e-mailom" note="Pošle sa hneď po rezervácii" checked={mail} onChange={async next => { await wait(150); setMail(next); }} />
        <Switch label="Pripomienka deň vopred" checked={false} onChange={async () => { await wait(150); throw new Error('offline'); }} />
        <Switch label="SMS správy" checked={false} onChange={nothing} disabled />
      </Part>
      <Part name="DateField" wide>
        <DateField label="Deň návštevy" value={date} onChange={setDate} min="2027-01-01" max="2027-12-31" />
        <DateField label="Dátum narodenia" value="" onChange={nothing} />
        <DateField label="Koniec akcie" value="2026-12-01" onChange={nothing} error="Koniec musí byť po začiatku." />
      </Part>
      <Part name="NumberField" wide>
        <NumberField label="Počet osôb" value={count} onChange={setCount} min={1} max={4} />
        <NumberField label="Cena v eurách" value={null} onChange={nothing} step={0.5} error="Zadaj cenu." />
        <NumberField label="Kapacita" value={20} onChange={nothing} disabled />
      </Part>
      <Part name="Form">
        <div className="max-w-xl">
          <Form idPrefix="objednavka" initial={{ meno: '', kusy: 1 as number | null }} submitLabel="Odoslať objednávku" failureText="Objednávku sa nepodarilo odoslať. Údaje zostali vyplnené."
            schema={{ meno: { label: 'Zákazník', check: value => value.trim() ? undefined : 'zadaj meno' }, kusy: { label: 'Počet kusov', check: value => value && value > 0 ? undefined : 'zadaj aspoň 1' } }}
            onSubmit={async values => { await wait(200); if (values.meno === 'Chyba' && sent === 0) { setSent(-1); throw new Error('offline'); } setSent(current => Math.max(0, current) + 1); }}>
            {({ values, set, errors, id }) => <>
              <TextField id={id('meno')} label="Zákazník" value={values.meno} onChange={value => set('meno', value)} error={errors.meno} required />
              <NumberField id={id('kusy')} label="Počet kusov" value={values.kusy} onChange={value => set('kusy', value)} error={errors.kusy} min={0} />
            </>}
          </Form>
          <p role="status">Odoslané objednávky: {Math.max(0, sent)}</p>
        </div>
      </Part>
      <Part name="Card" wide>
        <Card title="Dnešný plán" level={3} actions={<IconButton icon="plus" label="Pridať do plánu" />}>Tri rezervácie, prvá o 9.00.</Card>
        <Card title="Zákazníci" level={3} loading />
        <Card title="Faktúry" level={3} empty emptyText="Zatiaľ žiadna faktúra" emptyAction={<Button variant="secondary">Vytvoriť faktúru</Button>} />
        <Card title="Sklad" level={3} error="Sklad sa nepodarilo načítať." onRetry={() => setTries(tries + 1)} />
      </Part>
      <Part name="Stat">
        <dl className="m-0 grid grid-cols-2 gap-5 md:grid-cols-5">
          <Stat label="Rezervácie" value="24" trend={{ direction: 'up', text: 'o 4 viac ako včera' }} />
          <Stat label="Zrušené" value="2" trend={{ direction: 'same', text: 'rovnako ako včera' }} />
          <Stat label="Tržba" loading /><Stat label="Hodnotenie" /><Stat label="Návštevy" unavailable />
        </dl>
      </Part>
      <Part name="Table">
        <Table caption="Zákazníci podľa návštev" rows={rows} rowId={person => person.id} sort={sort} onSort={setSort} selected={chosen} onSelect={setChosen}
          columns={[{ key: 'id', label: 'Meno', cell: person => person.id, sortable: true }, { key: 'city', label: 'Mesto', cell: person => person.city }, { key: 'visits', label: 'Návštevy', cell: person => person.visits, sortable: true, numeric: true }]} />
        <p role="status">Vybrané: {chosen.join(', ') || 'nič'}</p>
        <div className="grid gap-4 md:grid-cols-3">
          <Table caption="Načítava sa" rows={people} rowId={person => person.id} columns={[]} loading />
          <Table caption="Prázdna" rows={[] as typeof people} rowId={person => person.id} columns={[]} emptyText="Žiadni zákazníci" />
          <Table caption="S chybou" rows={people} rowId={person => person.id} columns={[]} error="Tabuľku sa nepodarilo načítať." onRetry={() => setTries(tries + 1)} />
        </div>
      </Part>
      <Part name="Pagination"><Pagination page={page} total={3} onChange={setPage} /><Pagination page={1} total={1} onChange={nothing} /></Part>
      <Part name="Search" wide>
        <div><Search label="Hľadať zákazníka" onSearch={value => { setQuery(value); setSearches(searches + 1); }} results={found.length} /><p>Počet hľadaní: {searches}</p></div>
        <Search label="Hľadať faktúru" onSearch={nothing} pending />
        <Search label="Hľadať produkt" onSearch={nothing} error="Hľadanie teraz nefunguje." />
      </Part>
      <Part name="Tabs">
        <Tabs label="Podrobnosti zákazníka" value={tab} onChange={setTab} items={[
          { value: 'info', label: 'Údaje', content: <p>Ľubica Žiaková, Žilina</p> }, { value: 'historia', label: 'História', empty: true, emptyText: 'Bez návštev' },
          { value: 'subory', label: 'Súbory', loading: true }, { value: 'platby', label: 'Platby', error: 'Platby sa nenačítali.' }]} />
      </Part>
      <Part name="Dialog">
        <Button variant="secondary" className="justify-self-start" onClick={() => setOpen(true)}>Otvoriť dialóg</Button>
        <Dialog open={open} onClose={() => setOpen(false)} title="Zrušiť rezerváciu?" description="Zákazníkovi pošleme správu o zrušení."
          actions={<><Button variant="secondary" onClick={() => setOpen(false)}>Ponechať</Button><Button variant="danger" onClick={() => setOpen(false)}>Zrušiť rezerváciu</Button></>} />
      </Part>
      <Part name="Drawer">
        <Button variant="secondary" className="justify-self-start" onClick={() => setDrawer(true)}>Otvoriť filter</Button>
        <Drawer open={drawer} onClose={() => setDrawer(false)} title="Filter" error="Posledný filter sa neuložil."><Checkbox label="Iba dnešné" checked={false} onChange={nothing} /></Drawer>
      </Part>
      <Part name="Toast"><div className="flex flex-wrap gap-3"><Button variant="secondary" onClick={() => setToast('success')}>Ukázať úspech</Button><Button variant="secondary" onClick={() => setToast('error')}>Ukázať chybu</Button></div></Part>
      <Part name="Alert">
        <Alert>Zmeny sa prejavia zajtra.</Alert><Alert severity="success" title="Uložené" /><Alert severity="warning" title="Skúšobná verzia končí o 3 dni" />
        <Alert severity="error" title="Platba neprešla" action={<Button variant="secondary">Skúsiť znova</Button>}>Karta bola zamietnutá.</Alert><Alert severity="progress">Nahráva sa 12 súborov.</Alert>
      </Part>
      <Part name="Skeleton"><Skeleton lines={3} width="min(100%, 24rem)" /></Part>
      <Part name="EmptyState"><EmptyState title="Zatiaľ žiadne rezervácie" description="Prvú pridáš ručne alebo pošleš zákazníkom odkaz." action={<Button icon="plus">Pridať rezerváciu</Button>} /></Part>
      <Part name="Progress" wide><Progress label="Nahrávanie" value={40} /><Progress label="Príprava" /><Progress label="Export" value={70} failed /><Progress label="Úlohy" value={0} /></Part>
      <Part name="Chart" wide>
        <Chart title="Rezervácie podľa dňa" axisLabel="Počet rezervácií" summary="Najviac rezervácií bolo v piatok." data={[['Po', 8], ['Ut', 12], ['St', 9], ['Št', 15], ['Pi', 21]].map(([label, value]) => ({ label: String(label), value: Number(value) }))} />
        <Chart title="Tržby" axisLabel="Eurá" summary="Čaká sa na údaje." data={[]} loading />
        <Chart title="Hodnotenia" axisLabel="Počet" summary="Zatiaľ bez hodnotení." data={[]} />
      </Part>
      <p role="status">Opakované pokusy: {tries}</p>
      <ToastRegion>{toast && <Toast key={toast} severity={toast} duration={1500} onClose={() => setToast(null)}>{toast === 'success' ? 'Zmeny sú uložené.' : 'Zmeny sa neuložili.'}</Toast>}</ToastRegion>
    </main>
  );
}

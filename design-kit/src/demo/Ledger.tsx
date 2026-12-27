import { useState } from 'react';
import { AppShell, Button, Chart, Pagination, Search, Select, Stat, Table } from '../index';

const euro = new Intl.NumberFormat('sk-SK', { style: 'currency', currency: 'EUR' });
const day = new Intl.DateTimeFormat('sk-SK', { day: 'numeric', month: 'numeric', year: 'numeric' });
const invoices = [
  ['2027014', 'Tlačiareň Ruža', '2027-01-04', 1240.5, 'Uhradená'], ['2027015', 'Pekáreň u Žofie', '2027-01-05', 318, 'Po splatnosti'], ['2027016', 'Stolárstvo Čierny', '2027-01-07', 2960, 'Odoslaná'],
  ['2027017', 'Kvetinárstvo Púčik', '2027-01-08', 86.4, 'Uhradená'], ['2027018', 'Autoservis Kľúč', '2027-01-11', 742.9, 'Odoslaná'],
].map(([id, client, date, total, status]) => ({ id: String(id), client: String(client), date: String(date), total: Number(total), status: String(status) }));

export function Ledger() {
  const [sort, setSort] = useState<{ key: string; direction: 'ascending' | 'descending' }>({ key: 'date', direction: 'ascending' });
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const rows = invoices.filter(item => (!status || item.status === status) && (item.client + item.id).toLocaleLowerCase('sk').includes(query.toLocaleLowerCase('sk')))
    .sort((a, b) => (sort.direction === 'ascending' ? 1 : -1) * (sort.key === 'total' ? a.total - b.total : sort.key === 'client' ? a.client.localeCompare(b.client, 'sk') : a.date.localeCompare(b.date)));
  return (
    <AppShell layout="side" brand="Účtovník" nav={[{ href: '#faktury', label: 'Faktúry', current: true }, { href: '#naklady', label: 'Náklady' }, { href: '#banka', label: 'Banka' }, { href: '#dph', label: 'DPH' }]} footer="Ukážková stránka s vymyslenými údajmi.">
      <div className="grid gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><h1>Faktúry</h1><Button icon="plus">Nová faktúra</Button></div>
        <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-border py-4 md:grid-cols-4">
          <Stat label="Vystavené v januári" value={euro.format(5347.8)} /><Stat label="Uhradené" value={euro.format(1326.9)} />
          <Stat label="Po splatnosti" value={euro.format(318)} trend={{ direction: 'up', text: '1 faktúra, 6 dní' }} /><Stat label="Priemerná úhrada" value="11 dní" trend={{ direction: 'down', text: 'o 2 dni rýchlejšie' }} />
        </dl>
        <section aria-label="Zoznam faktúr" className="grid gap-3 rounded-card border border-border bg-surface p-4">
          <div className="grid gap-3 md:grid-cols-[2fr_1fr_auto]">
            <Search label="Hľadať podľa klienta alebo čísla" onSearch={setQuery} results={rows.length} />
            <Select label="Stav" placeholder="Všetky" value={status} onChange={setStatus} options={['Uhradená', 'Odoslaná', 'Po splatnosti'].map(value => ({ value, label: value }))} />
            <Button variant="secondary" className="self-start md:mt-7" disabled={!selected.length}>Poslať upomienku{selected.length ? ` (${selected.length})` : ''}</Button>
          </div>
          <Table caption="Faktúry za január" rows={rows} rowId={row => row.id} sort={sort} onSort={setSort} selected={selected} onSelect={setSelected} emptyText="Tomuto filtru nezodpovedá žiadna faktúra."
            columns={[{ key: 'id', label: 'Číslo', cell: row => row.id }, { key: 'client', label: 'Klient', cell: row => row.client, sortable: true }, { key: 'date', label: 'Vystavená', cell: row => day.format(new Date(row.date)), sortable: true }, { key: 'status', label: 'Stav', cell: row => <span className={row.status === 'Po splatnosti' ? 'font-semibold text-danger' : ''}>{row.status}</span> }, { key: 'total', label: 'Suma', cell: row => euro.format(row.total), sortable: true, numeric: true }]} />
          <Pagination page={page} total={4} onChange={setPage} />
        </section>
        <Chart title="Príjmy za posledných 6 mesiacov" axisLabel="Tisíce eur" summary="Najsilnejší bol december." data={[['aug.', 6.2], ['sept.', 7.4], ['okt.', 7.1], ['nov.', 8.8], ['dec.', 11.6], ['jan.', 5.3]].map(([label, value]) => ({ label: String(label), value: Number(value) }))} />
      </div>
    </AppShell>
  );
}

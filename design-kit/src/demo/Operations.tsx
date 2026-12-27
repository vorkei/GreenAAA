import { useState } from 'react';
import { Alert, AppShell, Button, Chart, IconButton, Progress, Stat, Switch, Table, Toast, ToastRegion } from '../index';

const services = [
  { name: 'api-objednavky', region: 'Bratislava', delay: 84, state: 'Beží' }, { name: 'platby', region: 'Frankfurt', delay: 312, state: 'Pomalé' },
  { name: 'e-maily', region: 'Bratislava', delay: 0, state: 'Stojí' }, { name: 'obrázky', region: 'Praha', delay: 45, state: 'Beží' },
];
const mark: Record<string, string> = { Beží: '●', Pomalé: '▲', Stojí: '■' };

export function Operations() {
  const [auto, setAuto] = useState(true);
  const [toast, setToast] = useState(false);
  const [sort, setSort] = useState<{ key: string; direction: 'ascending' | 'descending' }>({ key: 'delay', direction: 'descending' });
  const rows = [...services].sort((a, b) => (sort.direction === 'ascending' ? 1 : -1) * (sort.key === 'name' ? a.name.localeCompare(b.name, 'sk') : a.delay - b.delay));
  return (
    <AppShell layout="side" brand="prevádzka/01" nav={[{ href: '#sluzby', label: 'Služby', current: true }, { href: '#nasadenia', label: 'Nasadenia' }, { href: '#zaznamy', label: 'Záznamy' }, { href: '#zalohy', label: 'Zálohy' }]} footer="Ukážková stránka s vymyslenými údajmi.">
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><h1>Stav služieb</h1><IconButton icon="refresh" label="Obnoviť stav" onClick={() => setToast(true)} /></div>
        <Alert severity="error" title="e-maily stoja 14 minút" action={<Button variant="secondary">Reštartovať</Button>}>Vo fronte čaká 38 správ, žiadna sa nestratila.</Alert>
        <div className="grid gap-px overflow-hidden rounded-card border border-border bg-border xl:grid-cols-[2fr_1fr]">
          <section aria-labelledby="sluzby" className="min-w-0 bg-surface p-4"><h2 id="sluzby" className="pb-2">Služby</h2>
            <Table caption="Služby a odozva" rows={rows} rowId={row => row.name} sort={sort} onSort={setSort}
              columns={[{ key: 'name', label: 'Názov', cell: row => <span className="whitespace-nowrap font-heading">{row.name}</span>, sortable: true }, { key: 'state', label: 'Stav', cell: row => <span className={`whitespace-nowrap ${row.state === 'Stojí' ? 'font-semibold text-danger' : ''}`}><span aria-hidden="true">{mark[row.state]} </span>{row.state}</span> }, { key: 'region', label: 'Miesto', cell: row => row.region }, { key: 'delay', label: 'Odozva', cell: row => row.delay ? `${row.delay} ms` : '–', sortable: true, numeric: true }]} />
          </section>
          <section aria-labelledby="zataz" className="grid min-w-0 content-start gap-4 bg-surface p-4"><h2 id="zataz">Záťaž</h2><Progress label="Disk" value={88} /><Progress label="Pamäť" value={61} /><Progress label="Záloha databázy" value={72} /><Switch label="Automatický reštart" checked={auto} onChange={setAuto} /></section>
          <section aria-label="Požiadavky" className="min-w-0 bg-surface p-4"><Chart title="Požiadavky za hodinu" axisLabel="Tisíce" summary="Špička bola o 11. hodine." data={[4, 7, 12, 18, 16, 11, 9, 6].map((value, index) => ({ label: `${8 + index}.`, value }))} /></section>
          <section aria-label="Dnes" className="min-w-0 bg-surface p-4"><dl className="m-0 grid grid-cols-2 gap-5 xl:grid-cols-1"><Stat label="Nasadenia dnes" value="3" /><Stat label="Chybné požiadavky" value="0,4 %" trend={{ direction: 'up', text: 'o 0,1 bodu za hodinu' }} /></dl></section>
        </div>
      </div>
      <ToastRegion>{toast && <Toast onClose={() => setToast(false)}>Stav je aktuálny.</Toast>}</ToastRegion>
    </AppShell>
  );
}

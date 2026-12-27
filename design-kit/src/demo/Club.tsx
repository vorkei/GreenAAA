import { useState } from 'react';
import { AppShell, Button, Checkbox, Drawer, Pagination, Progress, Skeleton, TextField } from '../index';

const runs = [
  { when: 'Utorok 18.00', title: 'Pomaly okolo jazera', where: 'Stretneme sa pri moste', free: 4, size: 20 },
  { when: 'Štvrtok 6.30', title: 'Ranná päťka', where: 'Hlavný vchod do parku', free: 11, size: 15 },
  { when: 'Sobota 9.00', title: 'Výbeh na Kojšovku', where: 'Autobus odchádza o 8.10', free: 0, size: 30 },
];

export function Club() {
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState(runs[0]);
  const [page, setPage] = useState(1);
  const [name, setName] = useState('');
  const [first, setFirst] = useState(true);
  return (
    <AppShell brand="Bežci bez hodiniek" actions={<span className="hidden sm:block"><Button onClick={() => setOpen(true)}>Pridať sa</Button></span>} nav={[{ href: '#behy', label: 'Behy', current: true }, { href: '#ludia', label: 'Ľudia' }, { href: '#otazky', label: 'Otázky' }]} footer="Ukážková stránka s vymyslenými údajmi.">
      <div className="grid gap-8">
        <div className="grid gap-5 rounded-card bg-accent p-7 text-on-accent md:grid-cols-[3fr_2fr] md:items-end md:p-12">
          <h1>Bežíme tak rýchlo, ako sa vládzeme rozprávať</h1>
          <div className="grid justify-items-start gap-4"><p className="text-[1.125em]">Trikrát týždenne, bez poplatkov a bez merania času. Prvýkrát ťa niekto počká pri štarte.</p><Button variant="secondary" size="lg" onClick={() => setOpen(true)}>Prísť na prvý beh</Button></div>
        </div>
        <section aria-labelledby="behy" className="grid gap-4">
          <h2 id="behy">Najbližšie behy</h2>
          <ul className="grid gap-4 md:grid-cols-6">
            {runs.map((run, index) => (
              <li key={run.title} className={`grid content-between gap-5 rounded-card border-2 border-border bg-surface p-6 ${index === 2 ? 'md:col-span-6 md:grid-cols-[2fr_1fr] md:items-center' : 'md:col-span-3'}`}>
                <div><p className="font-semibold text-accent">{run.when}</p><h3 className="text-[1.375em]!">{run.title}</h3><p className="text-muted">{run.where}</p></div>
                <div className="grid gap-4"><Progress label={run.free ? `Voľné miesta: ${run.free}` : 'Obsadené'} value={run.size - run.free} max={run.size} />
                  <Button variant={run.free ? 'primary' : 'secondary'} onClick={() => { setChosen(run); setOpen(true); }}>{run.free ? 'Idem' : 'Zapísať sa ako náhradník'}</Button></div>
              </li>
            ))}
          </ul>
          <Pagination page={page} total={3} onChange={setPage} />
        </section>
        <section aria-labelledby="fotky" className="grid gap-3 rounded-card bg-surface p-6"><h2 id="fotky">Fotky z posledného behu</h2><Skeleton lines={2} /></section>
      </div>
      <Drawer open={open} onClose={() => setOpen(false)} title={chosen.title} description={`${chosen.when}. ${chosen.where}.`} actions={<Button onClick={() => setOpen(false)}>Potvrdiť účasť</Button>}>
        <TextField label="Ako ťa voláme" autoComplete="nickname" value={name} onChange={setName} /><Checkbox label="Idem prvýkrát" note="Niekto ťa počká pri štarte." checked={first} onChange={setFirst} />
      </Drawer>
    </AppShell>
  );
}

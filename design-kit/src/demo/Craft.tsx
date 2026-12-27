import { AppShell, Button, Form, Link, NumberField, Select, TextField } from '../index';

const pots = [
  { name: 'Miska Hron', note: 'Biela glazúra, 14 cm', price: 24, path: 'M10 34h80c-2 26-16 40-32 40H42C26 74 12 60 10 34zM38 74h24v6H38z' },
  { name: 'Džbán Muráň', note: 'Neglazovaný povrch, 1,2 l', price: 58, path: 'M34 12h28l4 6-6 10c14 8 18 20 18 32 0 14-8 22-14 24H36c-8-4-14-12-14-24 0-12 6-24 16-32l-4-10zM74 36c14-2 16 22 2 26' },
  { name: 'Hrnček Slaná', note: 'Popolová glazúra, 3 dl', price: 19, path: 'M22 24h46v44c0 8-6 12-12 12H34c-8 0-12-6-12-12zM68 34c18-4 20 28 0 28' },
];

export function Craft() {
  return (
    <AppShell brand="Hlina a oheň" nav={[{ href: '#ponuka', label: 'Ponuka', current: true }, { href: '#dielna', label: 'Dielňa' }, { href: '#kurzy', label: 'Kurzy' }]} footer="Ukážková stránka s vymyslenými údajmi.">
      <div className="grid gap-12">
        <div className="grid gap-8 md:grid-cols-[3fr_2fr] md:items-end">
          <h1>Keramika točená na kruhu v&nbsp;malej dielni</h1>
          <p className="max-w-[46ch] text-[1.125em]">Každý kus vypaľujeme dvakrát, preto objednávka trvá tri týždne. Farbu glazúry vyberieme spolu.</p>
        </div>
        <section aria-labelledby="ponuka">
          <h2 id="ponuka" className="border-b border-border pb-3">Čo práve točíme</h2>
          <ul>
            {pots.map(pot => (
              <li key={pot.name} className="grid grid-cols-[5rem_minmax(0,1fr)_auto] items-center gap-5 border-b border-border py-4 md:grid-cols-[9rem_minmax(0,1fr)_auto_auto]">
                <svg viewBox="0 0 100 92" aria-hidden="true" className="w-full rounded-card bg-surface p-2 text-accent"><path d={pot.path} fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" /></svg>
                <div className="min-w-0"><h3>{pot.name}</h3><p className="text-muted">{pot.note}</p></div>
                <p className="whitespace-nowrap font-semibold">{pot.price} €</p>
                <Button variant="secondary" className="col-span-3 md:col-span-1">Objednať</Button>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="zakazka" className="grid gap-8 md:grid-cols-[2fr_3fr]">
          <div className="grid content-start gap-3"><h2 id="zakazka">Na mieru</h2><p>Napíš, čo potrebuješ. Ozveme sa s náčrtom a cenou. Radšej prídeš osobne? <Link href="#dielna">Pozri otváracie hodiny</Link>.</p></div>
          <Form idPrefix="zakazka" initial={{ meno: '', druh: '', kusy: 6 as number | null }} submitLabel="Poslať dopyt" onSubmit={() => undefined}
            schema={{ meno: { label: 'Meno', check: value => value.trim() ? undefined : 'zadaj meno' }, druh: { label: 'Čo vyrobíme', check: value => value ? undefined : 'vyber druh' } }}>
            {({ values, set, errors, id }) => <div className="grid gap-4 md:grid-cols-2">
              <TextField id={id('meno')} label="Meno" autoComplete="name" value={values.meno} onChange={value => set('meno', value)} error={errors.meno} required />
              <Select id={id('druh')} label="Čo vyrobíme" placeholder="Vyber druh" value={values.druh} onChange={value => set('druh', value)} error={errors.druh} required options={[{ value: 'riad', label: 'Sada riadu' }, { value: 'vaza', label: 'Váza' }, { value: 'ine', label: 'Niečo iné' }]} />
              <NumberField id={id('kusy')} label="Počet kusov" value={values.kusy} onChange={value => set('kusy', value)} min={1} max={60} />
            </div>}
          </Form>
        </section>
      </div>
    </AppShell>
  );
}

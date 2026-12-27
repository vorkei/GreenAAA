import { useState } from 'react';
import { Alert, AppShell, Button, Card, Checkbox, DateField, Dialog, Link, RadioGroup, Textarea } from '../index';
import { formatDate } from '../components/DateField';

export function Clinic() {
  const [date, setDate] = useState('2027-01-14');
  const [time, setTime] = useState('9.30');
  const [note, setNote] = useState('');
  const [lenses, setLenses] = useState(false);
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <AppShell brand="Očná ambulancia Lipa" nav={[{ href: '#termin', label: 'Objednať sa', current: true }, { href: '#ordinacne', label: 'Ordinačné hodiny' }, { href: '#kontakt', label: 'Kontakt' }]} footer="Ukážková stránka s vymyslenými údajmi. Neposkytuje zdravotné rady.">
      <div className="mx-auto grid max-w-3xl gap-8 md:py-6">
        <div className="grid gap-3"><h1>Vyber si čas prehliadky</h1><p className="text-[1.125em] text-muted">Prehliadka trvá asi 30 minút. Termín môžeš zrušiť najneskôr deň vopred.</p></div>
        {done && <Alert severity="success" title="Termín je rezervovaný">{formatDate(date, 'sk-SK')} o {time}. Potvrdenie sme poslali e-mailom.</Alert>}
        <Card>
          <div className="grid gap-7 md:p-3">
            <DateField label="Deň" value={date} onChange={setDate} min="2027-01-11" max="2027-03-31" />
            <RadioGroup label="Čas" value={time} onChange={setTime} options={[{ value: '8.00', label: '8.00' }, { value: '9.30', label: '9.30' }, { value: '11.00', label: '11.00', disabled: true, note: 'Obsadené' }, { value: '13.30', label: '13.30' }]} />
            <Checkbox label="Nosím kontaktné šošovky" note="Deň pred vyšetrením si ich, prosím, nenasadzuj." checked={lenses} onChange={setLenses} />
            <Textarea label="Čo máme vedieť vopred" hint="Nepovinné." maxLength={300} rows={3} value={note} onChange={setNote} />
            <Button size="lg" onClick={() => setOpen(true)}>Pokračovať</Button>
          </div>
        </Card>
        <p className="text-muted">Potrebuješ pomoc hneď? <Link href="#kontakt">Zavolaj do ambulancie</Link>.</p>
      </div>
      <Dialog open={open} onClose={() => setOpen(false)} title="Potvrdiť termín?" description={`${formatDate(date, 'sk-SK') ?? 'Bez dátumu'} o ${time}`}
        actions={<><Button variant="secondary" onClick={() => setOpen(false)}>Zmeniť</Button><Button onClick={() => { setOpen(false); setDone(true); }}>Potvrdiť</Button></>} />
    </AppShell>
  );
}

import { useState } from 'react';
import { Button } from '../components/Button';
import { Dialog } from '../components/Dialog';
import { TextField } from '../components/TextField';

export function Gallery() {
  const [name, setName] = useState('');
  const [open, setOpen] = useState(false);
  const [clicks, setClicks] = useState(0);
  return (
    <main className="mx-auto grid max-w-[1200px] gap-8 px-4 py-8">
      <h1>Komponenty</h1>
      <section aria-labelledby="g-button" className="grid gap-3">
        <h2 id="g-button">Button</h2>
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
      </section>
      <section aria-labelledby="g-textfield" className="grid gap-3">
        <h2 id="g-textfield">TextField</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <TextField label="Meno a priezvisko" value={name} onChange={setName} placeholder="Žofia Kováčová" hint="Tak, ako ho uvidí zákazník." required />
          <TextField label="E-mail" type="email" value="zofia@" onChange={() => undefined} error="Zadaj celú e-mailovú adresu." />
          <TextField label="IČO" value="12 345 678" onChange={() => undefined} disabled />
        </div>
      </section>
      <section aria-labelledby="g-dialog" className="grid justify-items-start gap-3">
        <h2 id="g-dialog">Dialog</h2>
        <Button variant="secondary" onClick={() => setOpen(true)}>Otvoriť dialóg</Button>
        <Dialog open={open} onClose={() => setOpen(false)} title="Zrušiť rezerváciu?" description="Zákazníkovi pošleme správu o zrušení."
          actions={<><Button variant="secondary" onClick={() => setOpen(false)}>Ponechať</Button><Button variant="danger" onClick={() => setOpen(false)}>Zrušiť rezerváciu</Button></>} />
      </section>
    </main>
  );
}

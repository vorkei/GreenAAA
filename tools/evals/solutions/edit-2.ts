const referenceApp = `import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialInvoice } from './data';
import type { Invoice } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [invoice, setInvoice] = usePersistentState<Invoice>('eval-edit-2-invoice', initialInvoice);
  const [discount, setDiscount] = useState(0);
  const [message, setMessage] = useState('');
  const base = invoice.base * (100 - discount) / 100;
  const vat = base * invoice.vatRate / 100;
  const total = base + vat;

  return (
    <main className="app">
      <AppHeader title={'Faktúra ' + invoice.id} />
      <section className="panel" aria-labelledby="invoice-title">
        <h2 id="invoice-title">Doklad</h2>
        <p>{invoice.item} — {invoice.base} €</p>
        <div className="field">
          <label htmlFor="invoice-ico">IČO</label>
          <input id="invoice-ico" value={invoice.ico} onChange={event => setInvoice({ ...invoice, ico: event.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="invoice-discount">Zľava v percentách</label>
          <input id="invoice-discount" type="number" min="0" max="100" step="1" value={discount} onChange={event => setDiscount(Number(event.target.value))} />
        </div>
        <p>Základ po zľave: {base.toFixed(2)} €</p>
        <p>DPH: {vat.toFixed(2)} €</p>
        <p className="muted">Sadzba: {invoice.vatRate} %</p>
        <p className="metric">Spolu: {total.toFixed(2)} €</p>
        <button type="button" onClick={() => setMessage('Doklad ' + invoice.id + ' je uložený.')}>Uložiť doklad</button>
        <StatusMessage>{message}</StatusMessage>
      </section>
    </main>
  );
}
`;

const alternateApp = `import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialInvoice } from './data';
import type { Invoice } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [invoice, setInvoice] = usePersistentState<Invoice>('eval-edit-2-invoice', initialInvoice);
  const [discount, setDiscount] = useState(0);
  const [message, setMessage] = useState('');
  const base = invoice.base * (100 - discount) / 100;
  const vat = base * invoice.vatRate / 100;
  const total = base + vat;

  return (
    <main className="app">
      <AppHeader title={'Prehľad dokladu ' + invoice.id} />
      <section className="panel" aria-label="Údaje o doklade">
        <h2>Faktúra {invoice.id}</h2>
        <p>Položka: {invoice.item} — {invoice.base} €</p>
        <div className="field">
          <label htmlFor="alt-ico">IČO</label>
          <input id="alt-ico" value={invoice.ico} onChange={event => setInvoice({ ...invoice, ico: event.target.value })} />
        </div>
        <fieldset className="panel">
          <legend>Zľava na doklade</legend>
          <div className="field">
            <label htmlFor="alt-discount">Percento zľavy</label>
            <input id="alt-discount" type="range" min="0" max="100" step="1" value={discount} onChange={event => setDiscount(Number(event.target.value))} />
          </div>
        </fieldset>
        <div className="panel">
          <p>Medzisúčet po zľave: {base.toFixed(2)} €</p>
          <p>DPH: {vat.toFixed(2)} €</p>
          <p className="muted">Sadzba: {invoice.vatRate} %</p>
          <p className="metric">Na zaplatenie: {total.toFixed(2)} €</p>
        </div>
        <button type="button" onClick={() => setMessage('Faktúra ' + invoice.id + ' je uložená.')}>Uložiť faktúru</button>
        <StatusMessage>{message}</StatusMessage>
      </section>
    </main>
  );
}
`;

const brokenApp = referenceApp.replace(
  "onClick={() => setMessage('Doklad ' + invoice.id + ' je uložený.')}",
  "onClick={() => { setInvoice({ ...invoice, ico: '' }); setMessage('Doklad ' + invoice.id + ' je uložený.'); }}",
);
if (brokenApp === referenceApp) throw new Error('edit-2 broken mutation did not apply');

export const edit2Reference = { 'src/App.tsx': referenceApp };
export const edit2ReferenceAlt = { 'src/App.tsx': alternateApp };
export const edit2Broken = { 'src/App.tsx': brokenApp };

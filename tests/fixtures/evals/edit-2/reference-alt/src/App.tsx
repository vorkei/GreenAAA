import { useState } from 'react';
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

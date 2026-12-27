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
        <button type="button" onClick={() => { setInvoice({ ...invoice, ico: '' }); setMessage('Doklad ' + invoice.id + ' je uložený.'); }}>Uložiť doklad</button>
        <StatusMessage>{message}</StatusMessage>
      </section>
    </main>
  );
}

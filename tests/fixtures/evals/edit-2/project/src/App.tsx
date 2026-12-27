import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialInvoice } from './data';
import type { Invoice } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [invoice, setInvoice] = usePersistentState<Invoice>('eval-edit-2-invoice', initialInvoice);
  const [message, setMessage] = useState('');
  const vat = invoice.base * invoice.vatRate / 100;
  const total = invoice.base + vat;

  return (
    <main className="app">
      <AppHeader title={'Faktúra ' + invoice.id} />
      <section className="panel" aria-labelledby="invoice-title">
        <h2 id="invoice-title">Doklad</h2>
        <p>{invoice.item} — 100 €</p>
        <div className="field"><label htmlFor="invoice-ico">IČO</label><input id="invoice-ico" value={invoice.ico} onChange={event => setInvoice({ ...invoice, ico: event.target.value })} /></div>
        <dl>
          <div><dt>Základ</dt><dd>{invoice.base.toFixed(2)} €</dd></div>
          <div><dt>DPH {invoice.vatRate} %</dt><dd>{vat.toFixed(2)} €</dd></div>
          <div><dt>Spolu</dt><dd className="metric">{total.toFixed(2)} €</dd></div>
        </dl>
        <button type="button" onClick={() => setMessage('Doklad F1 je uložený.')}>Uložiť doklad</button>
        <StatusMessage>{message}</StatusMessage>
      </section>
    </main>
  );
}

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
    <main className="app" data-testid="app-ready">
      <AppHeader title={'Faktúra ' + invoice.id} />
      <section className="panel" aria-labelledby="invoice-title">
        <h2 id="invoice-title">Doklad</h2>
        <p data-testid="invoice-item">{invoice.item} — 100 €</p>
        <div className="field"><label htmlFor="invoice-ico">IČO</label><input id="invoice-ico" data-testid="invoice-ico" value={invoice.ico} onChange={event => setInvoice({ ...invoice, ico: event.target.value })} /></div>
        <dl>
          <div><dt>Základ</dt><dd data-testid="invoice-base">{invoice.base.toFixed(2)} €</dd></div>
          <div><dt>DPH {invoice.vatRate} %</dt><dd data-testid="invoice-vat">{vat.toFixed(2)} €</dd></div>
          <div><dt>Spolu</dt><dd className="metric" data-testid="invoice-total">{total.toFixed(2)} €</dd></div>
        </dl>
        <button data-testid="save-invoice" type="button" onClick={() => setMessage('Doklad F1 je uložený.')}>Uložiť doklad</button>
        <StatusMessage>{message}</StatusMessage>
      </section>
    </main>
  );
}

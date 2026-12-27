import { AppHeader } from './components/AppHeader';
import { initialInvoice } from './data';
import { invoiceTotals } from './invoiceTotals';
import type { Invoice } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [invoice, setInvoice] = usePersistentState<Invoice>('eval-repair-13-invoice', initialInvoice);
  const totals = invoiceTotals(invoice);

  return (
    <main className="app">
      <AppHeader title={'Invoice ' + invoice.id} />
      <section className="panel" aria-label="Invoice item">
        <h2>{invoice.item}</h2>
        <p>Unit price: {invoice.unitPrice}</p>
        <div className="row">
          <div className="field">
            <label htmlFor="quantity">Item quantity</label>
            <input id="quantity" type="number" min="1" value={invoice.quantity} onChange={event => setInvoice({ ...invoice, quantity: Number(event.target.value) })} />
          </div>
          <div className="field">
            <label htmlFor="rate">Test tax rate in percent</label>
            <input id="rate" type="number" min="0" max="100" value={invoice.taxRate} onChange={event => setInvoice({ ...invoice, taxRate: Number(event.target.value) })} />
          </div>
        </div>
      </section>
      <section className="panel" aria-label="Summary">
        <p>Base: {totals.base.toFixed(2)}</p>
        <p>Tax ({invoice.taxRate} %): {totals.tax.toFixed(2)}</p>
        <p className="metric">Total: {totals.total.toFixed(2)}</p>
      </section>
    </main>
  );
}

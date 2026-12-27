import type { FixtureDefinition } from '../fixture-factory';
import { patch } from './patch';

const app = `import { AppHeader } from './components/AppHeader';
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
        <p>Base: {totals.base}</p>
        <p>Tax: {totals.tax}</p>
        <p className="metric">Total: {totals.total}</p>
      </section>
    </main>
  );
}
`;

const totals = `import type { Invoice } from './types';

const round = (value: number) => Math.round(value * 100) / 100;

export function invoiceTotals(invoice: Invoice) {
  const base = invoice.quantity * invoice.unitPrice;
  const withTax = base * (1 + invoice.taxRate / 100);
  const tax = withTax * invoice.taxRate / 100;
  return { base: round(base), tax: round(tax), total: round(withTax + tax) };
}
`;

const definition: FixtureDefinition = {
  id: 'repair-13', kind: 'repair', locale: 'en', title: 'Unexpected invoice total', baselineId: 'R-13',
  types: `export type Invoice = { id: string; item: string; unitPrice: number; quantity: number; taxRate: number };\n`,
  data: `import type { Invoice } from './types';\n\nexport const initialInvoice: Invoice = { id: 'I1', item: 'Design review', unitPrice: 100, quantity: 1, taxRate: 20 };\n`,
  app,
  files: { 'src/invoiceTotals.ts': totals },
  reference: { 'src/invoiceTotals.ts': patch(totals,
    [`  const withTax = base * (1 + invoice.taxRate / 100);\n  const tax = withTax * invoice.taxRate / 100;\n`, `  const tax = base * invoice.taxRate / 100;\n`], [`round(withTax + tax)`, `round(base + tax)`]) },
  referenceAlt: {
    'src/invoiceTotals.ts': patch(totals, [`const tax = withTax * invoice.taxRate / 100;`, `const tax = withTax - base;`], [`round(withTax + tax)`, `round(withTax)`]),
    'src/App.tsx': patch(app, [`Base: {totals.base}`, `Base: {totals.base.toFixed(2)}`], [`Tax: {totals.tax}`, `Tax ({invoice.taxRate} %): {totals.tax.toFixed(2)}`], [`Total: {totals.total}`, `Total: {totals.total.toFixed(2)}`]),
  },
  broken: { 'src/invoiceTotals.ts': patch(totals, [`round(withTax + tax)`, `round(withTax)`]) },
  solutions: {
    'broken-flat-tax': {
      files: { 'src/invoiceTotals.ts': patch(totals, [`const tax = withTax * invoice.taxRate / 100;`, `const tax = invoice.taxRate;`], [`  const withTax = base * (1 + invoice.taxRate / 100);\n`, ''], [`round(withTax + tax)`, `round(base + tax)`]) },
      steps: ['PASS', 'FAIL', 'PASS'],
    },
  },
  expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
  expectedBrokenSteps: ['FAIL', 'NOT TESTED', 'PASS'],
};

export default definition;

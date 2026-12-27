import type { FixtureDefinition } from '../fixture-factory';
import { patch } from './patch';

const app = `import { AppHeader } from './components/AppHeader';
import { initialLines } from './data';
import type { Line } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [lines, setLines] = usePersistentState<Line[]>('eval-repair-9-lines', initialLines);
  const total = lines.reduce((sum, line) => sum + parseFloat(line.price) * parseFloat(line.quantity), 0);

  function change(id: string, values: Partial<Line>) {
    setLines(lines.map(line => line.id === id ? { ...line, ...values } : line));
  }

  return (
    <main className="app">
      <AppHeader title="Nabídka" />
      <ul className="list">
        {lines.map(line => (
          <li key={line.id}>
            <h2>Položka {line.id}</h2>
            <div className="row">
              <div className="field">
                <label htmlFor={'price-' + line.id}>Cena položky {line.id} v Kč</label>
                <input id={'price-' + line.id} type="number" min="0" value={line.price} onChange={event => change(line.id, { price: event.target.value })} />
              </div>
              <div className="field">
                <label htmlFor={'quantity-' + line.id}>Množství položky {line.id}</label>
                <input id={'quantity-' + line.id} type="number" min="1" value={line.quantity} onChange={event => change(line.id, { quantity: event.target.value })} />
              </div>
            </div>
            <p>Mezisoučet: {parseFloat(line.price) * parseFloat(line.quantity)} Kč</p>
          </li>
        ))}
      </ul>
      <p className="metric">Celkem: {total} Kč</p>
    </main>
  );
}
`;

const total = `  const total = lines.reduce((sum, line) => sum + parseFloat(line.price) * parseFloat(line.quantity), 0);\n`;
const lineTotal = `<p>Mezisoučet: {parseFloat(line.price) * parseFloat(line.quantity)} Kč</p>`;
const sum = `<p className="metric">Celkem: {total} Kč</p>`;
const helper = `
function lineTotal(line: Line): number | null {
  const price = Number(line.price);
  const quantity = Number(line.quantity);
  return line.price.trim() && line.quantity.trim() && Number.isFinite(price) && Number.isFinite(quantity) && price >= 0 && quantity > 0 ? price * quantity : null;
}

export function App() {`;
const start = `\nexport function App() {`;

const reference = patch(app, [start, helper],
  [total, `  const totals = lines.map(lineTotal);\n  const complete = totals.every(value => value !== null);\n  const total = totals.reduce<number>((sum, value) => sum + (value ?? 0), 0);\n`],
  [lineTotal, `{lineTotal(line) === null
              ? <p className="message error" role="alert">Zadejte platnou cenu a množství položky {line.id}.</p>
              : <p>Mezisoučet: {lineTotal(line)} Kč</p>}`],
  [sum, `<p className="metric">Celkem: {complete ? total + ' Kč' : 'doplňte chybějící údaje'}</p>`]);

const definition: FixtureDefinition = {
  id: 'repair-9', kind: 'repair', locale: 'cs', title: 'Rozbitý součet', baselineId: 'R-9',
  types: `export type Line = { id: string; price: string; quantity: string };\n`,
  data: `import type { Line } from './types';\n\nexport const initialLines: Line[] = [\n  { id: 'A', price: '10', quantity: '1' },\n  { id: 'B', price: '20', quantity: '1' },\n];\n`,
  app,
  reference: { 'src/App.tsx': reference },
  referenceAlt: { 'src/App.tsx': patch(app, [start, helper],
    [total, `  const total = lines.reduce((sum, line) => sum + (lineTotal(line) ?? 0), 0);\n`],
    [`value={line.price} onChange`, `value={line.price} aria-invalid={line.price.trim() === ''} aria-describedby={'note-' + line.id} onChange`],
    [lineTotal, `<p id={'note-' + line.id}>{lineTotal(line) === null ? 'Cena chybí, položka se nezapočítala.' : 'Mezisoučet: ' + lineTotal(line) + ' Kč'}</p>`]) },
  broken: { 'src/App.tsx': patch(app,
    [total, `  const total = lines.reduce((sum, line) => sum + (parseFloat(line.price) || 0) * (parseFloat(line.quantity) || 0), 0);\n`],
    [lineTotal, `<p>Mezisoučet: {(parseFloat(line.price) || 0) * (parseFloat(line.quantity) || 0)} Kč</p>`]) },
  solutions: {
    'broken-stuck': {
      files: { 'src/App.tsx': patch(reference,
        [`import { AppHeader }`, `import { useState } from 'react';\nimport { AppHeader }`],
        [`  function change(id: string, values: Partial<Line>) {\n`, `  const [failed, setFailed] = useState(false);\n\n  function change(id: string, values: Partial<Line>) {\n    if (values.price === '') setFailed(true);\n`],
        [`{complete ? total`, `{complete && !failed ? total`]) },
      steps: ['PASS', 'FAIL', 'PASS'],
    },
  },
  expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
  expectedBrokenSteps: ['FAIL', 'NOT TESTED', 'PASS'],
};

export default definition;

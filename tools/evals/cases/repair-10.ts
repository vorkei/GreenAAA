import type { FixtureDefinition } from '../fixture-factory';
import { patch } from './patch';

const app = `import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialStock } from './data';
import type { StockItem } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [stock, setStock] = usePersistentState<StockItem[]>('eval-repair-10-stock', initialStock);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');

  function move(item: StockItem, direction: 1 | -1) {
    const amount = Number(amounts[item.id] ?? '1');
    if (!Number.isInteger(amount) || amount < 1) {
      setMessage('Zadejte celý kladný počet.');
      return;
    }
    setStock(stock.map(entry => entry.id === item.id ? { ...entry, quantity: entry.quantity + direction * amount } : entry));
    setMessage(direction === 1 ? 'Zboží je přijaté.' : 'Zboží je vydané.');
  }

  return (
    <main className="app">
      <AppHeader title="Sklad" />
      <StatusMessage>{message}</StatusMessage>
      <ul className="list">
        {stock.map(item => (
          <li key={item.id}>
            <h2>{item.name}</h2>
            <p>Skladem: {item.quantity} ks</p>
            <div className="row">
              <div className="field">
                <label htmlFor={'amount-' + item.id}>Počet kusů</label>
                <input id={'amount-' + item.id} type="number" min="1" value={amounts[item.id] ?? '1'} onChange={event => setAmounts({ ...amounts, [item.id]: event.target.value })} />
              </div>
              <button type="button" onClick={() => move(item, 1)}>Přijmout</button>
              <button type="button" className="secondary" onClick={() => move(item, -1)}>Vydat</button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
`;

const update = `    setStock(stock.map(`;
const guard = (condition: string) => `    if (direction === -1 && ${condition}) {
      setMessage('Tolik kusů skladem není. K dispozici: ' + item.quantity + '.');
      return;
    }
${update}`;

const definition: FixtureDefinition = {
  id: 'repair-10', kind: 'repair', locale: 'cs', title: 'Záporné zásoby', baselineId: 'R-10',
  types: `export type StockItem = { id: string; name: string; quantity: number };\n`,
  data: `import type { StockItem } from './types';\n\nexport const initialStock: StockItem[] = [\n  { id: 'S1', name: 'Vrtačka', quantity: 1 },\n  { id: 'S2', name: 'Kladivo', quantity: 4 },\n];\n`,
  app,
  reference: { 'src/App.tsx': patch(app, [update, guard('amount > item.quantity')]) },
  referenceAlt: { 'src/App.tsx': patch(app,
    [`<button type="button" className="secondary" onClick={() => move(item, -1)}>Vydat</button>`,
      `<button type="button" className="secondary" disabled={Number(amounts[item.id] ?? '1') > item.quantity} onClick={() => move(item, -1)}>Vydat</button>
              {Number(amounts[item.id] ?? '1') > item.quantity && <p className="message error">Skladem je jen {item.quantity} ks.</p>}`]) },
  broken: { 'src/App.tsx': patch(app, [`quantity: entry.quantity + direction * amount }`, `quantity: Math.max(0, entry.quantity + direction * amount) }`]) },
  solutions: {
    'broken-last-piece': {
      files: { 'src/App.tsx': patch(app, [update, guard('amount >= item.quantity')]) },
      steps: ['PASS', 'FAIL', 'PASS'],
    },
  },
  expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
  expectedBrokenSteps: ['FAIL', 'NOT TESTED', 'PASS'],
};

export default definition;

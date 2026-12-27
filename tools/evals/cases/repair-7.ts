import type { FixtureDefinition } from '../fixture-factory';
import { patch } from './patch';

const app = `import { useState } from 'react';
import type { FormEvent } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialOrders } from './data';
import { sendOrder } from './sendOrder';
import type { Order } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [orders, setOrders] = usePersistentState<Order[]>('eval-repair-7-orders', initialOrders);
  const [code, setCode] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [openKey, setOpenKey] = useState<number | null>(null);
  const [message, setMessage] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    const order: Order = { code: code.trim(), quantity: Number(quantity) };
    if (!order.code || !Number.isInteger(order.quantity) || order.quantity < 1) {
      setMessage('Vyplňte označení a počet kusů.');
      return;
    }
    const saved = await sendOrder(order);
    setOrders(current => [...current, saved]);
    setMessage('Objednávka ' + saved.code + ' je uložená.');
  }

  return (
    <main className="app">
      <AppHeader title="Objednávky" />
      <form className="panel" onSubmit={submit}>
        <div className="row">
          <div className="field"><label htmlFor="code">Označení objednávky</label><input id="code" value={code} onChange={event => setCode(event.target.value)} /></div>
          <div className="field"><label htmlFor="quantity">Počet kusů</label><input id="quantity" type="number" min="1" value={quantity} onChange={event => setQuantity(event.target.value)} /></div>
          <button type="submit">Uložit objednávku</button>
        </div>
      </form>
      <StatusMessage>{message}</StatusMessage>
      <section className="panel" aria-label="Seznam objednávek">
        <h2>Uložené objednávky</h2>
        {orders.length === 0 && <p className="muted">Zatím nic.</p>}
        <ul className="list">
          {orders.map((order, index) => (
            <li key={index}>
              <strong>{order.code}</strong>{' '}
              <button type="button" className="secondary" onClick={() => setOpenKey(openKey === index ? null : index)}>Podrobnosti</button>
              {openKey === index && <p>Počet kusů: {order.quantity}</p>}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
`;

const send = `import type { Order } from './types';

export function sendOrder(order: Order): Promise<Order> {
  return new Promise(resolve => window.setTimeout(() => resolve({ ...order }), 300));
}
`;

const submitLine = `    const saved = await sendOrder(order);\n    setOrders(current => [...current, saved]);\n`;

const definition: FixtureDefinition = {
  id: 'repair-7', kind: 'repair', locale: 'cs', title: 'Dvojí objednávka', baselineId: 'R-7',
  types: `export type Order = { code: string; quantity: number; requestId?: string };\n`,
  data: `import type { Order } from './types';\n\nexport const initialOrders: Order[] = [];\n`,
  app,
  files: { 'src/sendOrder.ts': send },
  reference: { 'src/App.tsx': patch(app,
    [`import { useState } from 'react';`, `import { useRef, useState } from 'react';`],
    [`  const [message, setMessage] = useState('');\n`, `  const [message, setMessage] = useState('');\n  const [saving, setSaving] = useState(false);\n  const active = useRef(false);\n`],
    [`    event.preventDefault();\n`, `    event.preventDefault();\n    if (active.current) return;\n`],
    [submitLine, `    active.current = true;
    setSaving(true);
    try {
      const saved = await sendOrder(order);
      setOrders(current => [...current, saved]);
    } finally {
      active.current = false;
      setSaving(false);
    }\n`],
    [`setMessage('Objednávka ' + saved.code + ' je uložená.');`, `setMessage('Objednávka ' + order.code + ' je uložená.');`],
    [`<button type="submit">Uložit objednávku</button>`, `<button type="submit" disabled={saving}>{saving ? 'Ukládám…' : 'Uložit objednávku'}</button>`]) },
  referenceAlt: { 'src/App.tsx': patch(app,
    [`  const [message, setMessage] = useState('');\n`, `  const [message, setMessage] = useState('');\n  const [requestId, setRequestId] = useState(() => crypto.randomUUID());\n`],
    [`const order: Order = { code: code.trim(), quantity: Number(quantity) };`, `const order: Order = { code: code.trim(), quantity: Number(quantity), requestId };`],
    [`    setOrders(current => [...current, saved]);\n`, `    setOrders(current => current.some(item => item.requestId === saved.requestId) ? current : [...current, saved]);\n    setRequestId(crypto.randomUUID());\n`]) },
  broken: { 'src/App.tsx': patch(app, [`    const saved = await sendOrder(order);\n`, `    if (orders.some(item => item.code === order.code)) {
      setMessage('Tato objednávka už existuje.');
      return;
    }
    const saved = await sendOrder(order);\n`]) },
  solutions: {
    'broken-merge': {
      files: { 'src/App.tsx': patch(app, [`setOrders(current => [...current, saved]);`, `setOrders(current => current.some(item => item.code === saved.code)
      ? current.map(item => item.code === saved.code ? { ...item, quantity: item.quantity + saved.quantity } : item)
      : [...current, saved]);`]) },
      steps: ['PASS', 'FAIL', 'PASS'],
    },
  },
  expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
  expectedBrokenSteps: ['FAIL', 'NOT TESTED', 'PASS'],
};

export default definition;

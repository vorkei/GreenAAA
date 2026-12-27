import { useRef, useState } from 'react';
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
  const [saving, setSaving] = useState(false);
  const active = useRef(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (active.current) return;
    const order: Order = { code: code.trim(), quantity: Number(quantity) };
    if (!order.code || !Number.isInteger(order.quantity) || order.quantity < 1) {
      setMessage('Vyplňte označení a počet kusů.');
      return;
    }
    active.current = true;
    setSaving(true);
    try {
      const saved = await sendOrder(order);
      setOrders(current => [...current, saved]);
    } finally {
      active.current = false;
      setSaving(false);
    }
    setMessage('Objednávka ' + order.code + ' je uložená.');
  }

  return (
    <main className="app">
      <AppHeader title="Objednávky" />
      <form className="panel" onSubmit={submit}>
        <div className="row">
          <div className="field"><label htmlFor="code">Označení objednávky</label><input id="code" value={code} onChange={event => setCode(event.target.value)} /></div>
          <div className="field"><label htmlFor="quantity">Počet kusů</label><input id="quantity" type="number" min="1" value={quantity} onChange={event => setQuantity(event.target.value)} /></div>
          <button type="submit" disabled={saving}>{saving ? 'Ukládám…' : 'Uložit objednávku'}</button>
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

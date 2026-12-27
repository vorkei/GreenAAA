import { useState } from 'react';
import type { FormEvent } from 'react';
import { TopMenu } from './components/TopMenu';
import { StatusMessage } from './components/StatusMessage';
import { initialOrders } from './data';
import type { Order } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [orders, setOrders] = usePersistentState<Order[]>('eval-repair-4-orders', initialOrders);
  const [creating, setCreating] = useState(false);
  const [customer, setCustomer] = useState('');
  const [message, setMessage] = useState('');

  function save(event: FormEvent) {
    event.preventDefault();
    if (!customer.trim()) return setMessage('Zadaj zákazníka.');
    setOrders([...orders, { id: 'O' + (orders.length + 1), customer: customer.trim() }]);
    setCustomer('');
    setCreating(false);
    setMessage('Objednávka je uložená.');
  }

  return (
    <>
      <TopMenu />
      <main className="page">
        <h1>Objednávky</h1>
        <button type="button" onClick={() => setCreating(true)}>Nová objednávka</button>
        {creating && (
          <form className="panel" aria-label="Nová objednávka" onSubmit={save}>
            <div className="field">
              <label htmlFor="customer">Zákazník</label>
              <input id="customer" value={customer} onChange={event => setCustomer(event.target.value)} />
            </div>
            <button type="submit">Uložiť</button>
          </form>
        )}
        <StatusMessage>{message}</StatusMessage>
        <ul className="list">
          {orders.map(order => <li key={order.id}>{order.id} · {order.customer}</li>)}
        </ul>
      </main>
    </>
  );
}

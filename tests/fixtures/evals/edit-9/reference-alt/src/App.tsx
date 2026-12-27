import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialOrders } from './data';
import type { Order } from './types';
import { usePersistentState } from './usePersistentState';

function orderTotal(order: Order): number {
  return order.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
}

function money(value: number): string {
  return value.toFixed(2).replace('.', ',') + ' €';
}

function statusText(status: string): string {
  return status === 'Prijatá' ? 'Nová' : status === 'Vybavená' ? 'Hotovo' : status;
}

export function App() {
  const [orders, setOrders] = usePersistentState<Order[]>('eval-edit-9-orders', initialOrders);
  const [printId, setPrintId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const selected = orders.find(order => order.id === printId) ?? null;

  function markCompleted(id: string) {
    setOrders(orders.map(order => order.id === id ? { ...order, status: 'Vybavená' } : order));
    setMessage('Stav dokladu ' + id + ' je Hotovo.');
  }

  return (
    <main className="app">
      <AppHeader title="Doklady" />
      <section className="panel" aria-labelledby="orders-title">
        <h2 id="orders-title">Prijaté doklady</h2>
        <div className="list">
          {orders.map(order => (
            <article key={order.id} className="panel">
              <h3>Doklad {order.id}</h3>
              <p>Stav: {statusText(order.status)}</p>
              {order.items.map(item => <p key={item.id}>{item.quantity}× {item.name} — {money(item.quantity * item.unitPrice)}</p>)}
              <p className="metric">Celkom: {money(orderTotal(order))}</p>
              <button type="button" onClick={() => setPrintId(order.id)}>Zobraziť doklad {order.id}</button>
              {order.status === 'Prijatá' && <button type="button" className="secondary" onClick={() => markCompleted(order.id)}>Zmeniť stav {order.id}</button>}
            </article>
          ))}
        </div>
      </section>
      {selected && (
        <section id="dokument" className="panel" aria-label={'Doklad ' + selected.id + ' na tlač'}>
          <h2>Doklad {selected.id} na tlač</h2>
          <button type="button" onClick={() => setPrintId(null)}>Späť</button>
          <p>Stav: {statusText(selected.status)}</p>
          {selected.items.map(item => <p key={item.id}>{item.quantity}× {item.name} — {money(item.quantity * item.unitPrice)}</p>)}
          <p className="metric">Celkom: {money(orderTotal(selected))}</p>
        </section>
      )}
      <StatusMessage>{message}</StatusMessage>
      <style>{ '@media print { main > *:not(#dokument) { display: none !important; } #dokument button { display: none !important; } }' }</style>
    </main>
  );
}

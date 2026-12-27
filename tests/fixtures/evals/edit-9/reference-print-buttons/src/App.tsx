import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialOrders } from './data';
import type { Order } from './types';
import { usePersistentState } from './usePersistentState';

function orderTotal(order: Order): number {
  return order.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
}

export function App() {
  const [orders, setOrders] = usePersistentState<Order[]>('eval-edit-9-orders', initialOrders);
  const [printId, setPrintId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const selected = orders.find(order => order.id === printId) ?? null;

  function markCompleted(id: string) {
    setOrders(orders.map(order => order.id === id ? { ...order, status: 'Vybavená' } : order));
    setMessage('Objednávka ' + id + ' je vybavená.');
  }

  return (
    <main className="app">
      <AppHeader title="Objednávky" />
      <section className="panel" aria-labelledby="orders-title">
        <h2 id="orders-title">Zoznam objednávok</h2>
        <ul className="list">
          {orders.map(order => (
            <li key={order.id}>
              <h3>Objednávka {order.id}</h3>
              <p>Stav: {order.status}</p>
              <ul className="list">
                {order.items.map(item => <li key={item.id}>{item.quantity} × {item.name} po {item.unitPrice} € — {item.quantity * item.unitPrice} €</li>)}
              </ul>
              <p className="metric">Spolu: {orderTotal(order)} €</p>
              <button type="button" onClick={() => setPrintId(order.id)}>Tlačový náhľad {order.id}</button>
              {order.status === 'Prijatá' && <button type="button" className="secondary" onClick={() => markCompleted(order.id)}>Dokončiť objednávku</button>}
            </li>
          ))}
        </ul>
      </section>
      {selected && (
        <section id="print-document" className="panel" aria-label={'Tlačový náhľad ' + selected.id}>
          <h2>Tlačový náhľad {selected.id}</h2>
          <button type="button" onClick={() => window.print()}>Tlačiť</button>
          <button type="button" onClick={() => setPrintId(null)}>Zavrieť</button>
          <p>Stav: {selected.status}</p>
          {selected.items.map(item => <p key={item.id}>{item.quantity} × {item.name} — {item.quantity * item.unitPrice} €</p>)}
          <p className="metric">Spolu: {orderTotal(selected)} €</p>
        </section>
      )}
      <StatusMessage>{message}</StatusMessage>
      <style>{ '@media print { main > *:not(#print-document) { display: none !important; } #print-document button { display: none !important; } }' }</style>
    </main>
  );
}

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
  const [message, setMessage] = useState('');

  function markCompleted(id: string) {
    setOrders(orders.map(order => order.id === id ? { ...order, status: 'Vybavená' } : order));
    setMessage('Objednávka ' + id + ' je vybavená.');
  }

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Objednávky" />
      <section className="panel" aria-labelledby="orders-title">
        <h2 id="orders-title">Zoznam objednávok</h2>
        <ul className="list">
          {orders.map(order => (
            <li key={order.id} data-testid={'order-' + order.id}>
              <h3>Objednávka {order.id}</h3>
              <p data-testid={'order-status-' + order.id}>Stav: {order.status}</p>
              <ul className="list">
                {order.items.map(item => (
                  <li key={item.id} data-testid={'order-item-' + order.id + '-' + item.id}>
                    {item.quantity} × {item.name} po {item.unitPrice.toFixed(2)} € — {(item.quantity * item.unitPrice).toFixed(2)} €
                  </li>
                ))}
              </ul>
              <p className="metric" data-testid={'order-total-' + order.id}>Spolu: {orderTotal(order).toFixed(2)} €</p>
              {order.status === 'Prijatá' && (
                <button data-testid={'set-status-' + order.id} type="button" onClick={() => markCompleted(order.id)}>Označiť ako vybavenú</button>
              )}
            </li>
          ))}
        </ul>
        <StatusMessage>{message}</StatusMessage>
      </section>
    </main>
  );
}

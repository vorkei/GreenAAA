import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialDeliveries } from './data';
import type { Delivery } from './types';
import { usePersistentState } from './usePersistentState';

function lunchText(count: number): string {
  if (count === 1) return '1 obed';
  if (count >= 2 && count <= 4) return count + ' obedy';
  return count + ' obedov';
}

export function App() {
  const [deliveries, setDeliveries] = usePersistentState<Delivery[]>('eval-edit-8-deliveries', initialDeliveries);
  const [message, setMessage] = useState('');

  function markDelivered(id: string) {
    setDeliveries(deliveries.map(item => item.id === id ? { ...item, status: 'Doručená' } : item));
    setMessage('Objednávka ' + id + ' je doručená.');
  }

  const total = deliveries.reduce((sum, item) => sum + item.lunches, 0);

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Rozvoz obedov" />
      <section className="panel" aria-labelledby="deliveries-title">
        <h2 id="deliveries-title">Rozvozy</h2>
        <ul className="list">
          {deliveries.map(item => (
            <li key={item.id} data-testid={'delivery-' + item.id}>
              <p>{item.id} — zóna {item.zone} — {lunchText(item.lunches)} — {item.status}</p>
              {item.status === 'Čakajúca' && (
                <button data-testid={'deliver-' + item.id} type="button" onClick={() => markDelivered(item.id)}>Označiť za doručenú</button>
              )}
            </li>
          ))}
        </ul>
        <p className="metric" data-testid="delivery-total">Spolu: {lunchText(total)}</p>
        <StatusMessage>{message}</StatusMessage>
      </section>
    </main>
  );
}

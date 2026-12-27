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
  const [filter, setFilter] = useState('all');
  const [message, setMessage] = useState('');
  const visible = filter === 'all' ? deliveries : deliveries.filter(item => item.zone === filter);
  const total = visible.reduce((sum, item) => sum + item.lunches, 0);

  function markDelivered(id: string) {
    setDeliveries(deliveries.map(item => item.id === id ? { ...item, status: 'Doručená' } : item));
    setMessage('Objednávka ' + id + ' je doručená.');
  }

  return (
    <main className="app">
      <AppHeader title="Rozvoz obedov" />
      <section className="panel" aria-label="Filter rozvozu">
        <div className="field">
          <label htmlFor="zone-filter">Filter podľa zóny</label>
          <select id="zone-filter" value={filter} onChange={event => setFilter(event.target.value)}>
            <option value="all">Všetky zóny</option>
            <option value="A">A</option>
            <option value="B">B</option>
          </select>
        </div>
      </section>
      <section className="panel" aria-labelledby="deliveries-title">
        <h2 id="deliveries-title">Rozvozy</h2>
        <ul className="list">
          {visible.map(item => (
            <li key={item.id}>
              <p>{item.id} — zóna {item.zone} — {lunchText(item.lunches)} — {item.status}</p>
              {item.status === 'Čakajúca' && <button type="button" onClick={() => markDelivered(item.id)}>Označiť za doručenú</button>}
            </li>
          ))}
        </ul>
        <p className="metric">Spolu: {lunchText(total)}</p>
        <StatusMessage>{message}</StatusMessage>
      </section>
    </main>
  );
}

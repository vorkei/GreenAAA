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

function statusText(status: string): string {
  return status === 'Čakajúca' ? 'Čaká' : status === 'Doručená' ? 'Doručené' : status;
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
      <AppHeader title="Zásielky obedov" />
      <fieldset className="panel">
        <legend>Zóna zásielky</legend>
        <div className="row">
          <label><input type="radio" name="zone" value="all" checked={filter === 'all'} onChange={() => setFilter('all')} /> Všetky</label>
          <label><input type="radio" name="zone" value="A" checked={filter === 'A'} onChange={() => setFilter('A')} /> A</label>
          <label><input type="radio" name="zone" value="B" checked={filter === 'B'} onChange={() => setFilter('B')} /> B</label>
        </div>
      </fieldset>
      <section className="panel" aria-labelledby="deliveries-title">
        <h2 id="deliveries-title">Zásielky podľa zón</h2>
        <ul className="list">
          {visible.map(item => (
            <li key={item.id}>
              <p>{item.id} — zóna {item.zone} — {lunchText(item.lunches)} — {statusText(item.status)}</p>
              {item.status === 'Čakajúca' && <button type="button" onClick={() => markDelivered(item.id)}>Dorúčiť zásielku</button>}
            </li>
          ))}
        </ul>
        <p className="metric">Obedy celkom: {lunchText(total)}</p>
        <StatusMessage>{message}</StatusMessage>
      </section>
    </main>
  );
}

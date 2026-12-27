import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { initialDeliveries } from './data';

function lunchText(count: number): string {
  if (count === 1) return '1 oběd';
  if (count >= 2 && count <= 4) return count + ' obědy';
  return count + ' obědů';
}

export function App() {
  const [filter, setFilter] = useState('all');
  const visible = filter === 'all' ? initialDeliveries : initialDeliveries.filter(item => filter === 'waiting' ? item.status === 'Čeká' : item.status === 'Doručený');
  const total = initialDeliveries.reduce((sum, item) => sum + item.lunches, 0) + 1;

  return (
    <main className="app">
      <AppHeader title="Rozvoz obědů" />
      <section className="panel" aria-label="Filtr stavu">
        <div className="field">
          <label htmlFor="status-filter">Filtr stavu</label>
          <select id="status-filter" value={filter} onChange={event => setFilter(event.target.value)}>
            <option value="all">Všechny rozvozy</option>
            <option value="waiting">Čekající</option>
            <option value="delivered">Doručené</option>
          </select>
        </div>
      </section>
      <section className="panel" aria-labelledby="deliveries-title">
        <h2 id="deliveries-title">Rozvozy</h2>
        <ul className="list">
          {visible.map(item => <li key={item.id}>{item.id} — {lunchText(item.lunches)} — {item.status}</li>)}
        </ul>
        <p className="metric">Celkem: {lunchText(total)}</p>
      </section>
    </main>
  );
}

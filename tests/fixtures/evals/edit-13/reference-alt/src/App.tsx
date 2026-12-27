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
  const total = initialDeliveries.reduce((sum, item) => sum + item.lunches, 0);

  return (
    <main className="app">
      <AppHeader title="Přehled rozvozů" />
      <fieldset className="panel">
        <legend>Stav rozvozu</legend>
        <div className="row">
          <label><input type="radio" name="status" checked={filter === 'all'} onChange={() => setFilter('all')} /> Všechny</label>
          <label><input type="radio" name="status" checked={filter === 'waiting'} onChange={() => setFilter('waiting')} /> Čekají</label>
          <label><input type="radio" name="status" checked={filter === 'delivered'} onChange={() => setFilter('delivered')} /> Doručeno</label>
        </div>
      </fieldset>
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

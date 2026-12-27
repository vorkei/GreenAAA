const referenceApp = `import { useState } from 'react';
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
`;

const filterSection = `      <section className="panel" aria-label="Filtr stavu">
        <div className="field">
          <label htmlFor="status-filter">Filtr stavu</label>
          <select id="status-filter" value={filter} onChange={event => setFilter(event.target.value)}>
            <option value="all">Všechny rozvozy</option>
            <option value="waiting">Čekající</option>
            <option value="delivered">Doručené</option>
          </select>
        </div>
      </section>`;

const alternateApp = referenceApp
  .replace('<AppHeader title="Rozvoz obědů" />', '<AppHeader title="Přehled rozvozů" />')
  .replace(filterSection, `      <fieldset className="panel">
        <legend>Stav rozvozu</legend>
        <div className="row">
          <label><input type="radio" name="status" checked={filter === 'all'} onChange={() => setFilter('all')} /> Všechny</label>
          <label><input type="radio" name="status" checked={filter === 'waiting'} onChange={() => setFilter('waiting')} /> Čekají</label>
          <label><input type="radio" name="status" checked={filter === 'delivered'} onChange={() => setFilter('delivered')} /> Doručeno</label>
        </div>
      </fieldset>`);

if (alternateApp === referenceApp || !alternateApp.includes('type="radio"')) throw new Error('edit-13 alternate mutation did not apply');

const brokenApp = referenceApp.replace(
  'const total = initialDeliveries.reduce((sum, item) => sum + item.lunches, 0);',
  'const total = initialDeliveries.reduce((sum, item) => sum + item.lunches, 0) + 1;',
);
if (brokenApp === referenceApp) throw new Error('edit-13 broken mutation did not apply');

export const edit13Reference = { 'src/App.tsx': referenceApp };
export const edit13ReferenceAlt = { 'src/App.tsx': alternateApp };
export const edit13Broken = { 'src/App.tsx': brokenApp };

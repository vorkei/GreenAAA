const referenceApp = `import { useState } from 'react';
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
`;

const filterSection = `      <section className="panel" aria-label="Filter rozvozu">
        <div className="field">
          <label htmlFor="zone-filter">Filter podľa zóny</label>
          <select id="zone-filter" value={filter} onChange={event => setFilter(event.target.value)}>
            <option value="all">Všetky zóny</option>
            <option value="A">A</option>
            <option value="B">B</option>
          </select>
        </div>
      </section>`;

const alternateApp = referenceApp
  .replace('<AppHeader title="Rozvoz obedov" />', '<AppHeader title="Zásielky obedov" />')
  .replace('<h2 id="deliveries-title">Rozvozy</h2>', '<h2 id="deliveries-title">Zásielky podľa zón</h2>')
  .replace('Spolu: {lunchText(total)}', 'Obedy celkom: {lunchText(total)}')
  .replace('>Označiť za doručenú</button>', '>Dorúčiť zásielku</button>')
  .replace('{item.status}</p>', '{statusText(item.status)}</p>')
  .replace('export function App() {', `function statusText(status: string): string {
  return status === 'Čakajúca' ? 'Čaká' : status === 'Doručená' ? 'Doručené' : status;
}

export function App() {`)
  .replace(filterSection, `      <fieldset className="panel">
        <legend>Zóna zásielky</legend>
        <div className="row">
          <label><input type="radio" name="zone" value="all" checked={filter === 'all'} onChange={() => setFilter('all')} /> Všetky</label>
          <label><input type="radio" name="zone" value="A" checked={filter === 'A'} onChange={() => setFilter('A')} /> A</label>
          <label><input type="radio" name="zone" value="B" checked={filter === 'B'} onChange={() => setFilter('B')} /> B</label>
        </div>
      </fieldset>`);

if (alternateApp === referenceApp || !alternateApp.includes('type="radio"')) throw new Error('edit-8 alternate mutation did not apply');

const brokenApp = referenceApp.replace(
  "setDeliveries(deliveries.map(item => item.id === id ? { ...item, status: 'Doručená' } : item));",
  "setDeliveries(deliveries.map(item => ({ ...item, status: 'Doručená' })));",
);
if (brokenApp === referenceApp) throw new Error('edit-8 broken mutation did not apply');

export const edit8Reference = { 'src/App.tsx': referenceApp };
export const edit8ReferenceAlt = { 'src/App.tsx': alternateApp };
export const edit8Broken = { 'src/App.tsx': brokenApp };

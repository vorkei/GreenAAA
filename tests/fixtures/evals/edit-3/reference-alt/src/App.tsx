import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialStock } from './data';
import type { StockItem } from './types';
import { usePersistentState } from './usePersistentState';

const ERRORS = ['Na sklade nie je dostatok kusov.', 'Zadaj kladné celé množstvo.'];

export function App() {
  const [items, setItems] = usePersistentState<StockItem[]>('eval-edit-3-stock', initialStock);
  const [limits, setLimits] = useState<Record<string, number>>({});
  const [itemId, setItemId] = useState('skrutky');
  const [amount, setAmount] = useState('1');
  const [message, setMessage] = useState('');

  function parsedAmount(): number | null {
    const value = Number(amount);
    return Number.isInteger(value) && value > 0 ? value : null;
  }

  function receive() {
    const value = parsedAmount();
    if (value === null) {
      setMessage('Zadaj kladné celé množstvo.');
      return;
    }
    setItems(items.map(item => item.id === itemId ? { ...item, count: item.count + value } : item));
    setMessage('Príjem ' + value + ' ks je evidovaný.');
  }

  function issue() {
    const value = parsedAmount();
    if (value === null) {
      setMessage('Zadaj kladné celé množstvo.');
      return;
    }
    const target = items.find(item => item.id === itemId);
    if (!target || value > target.count) {
      setMessage('Na sklade nie je dostatok kusov.');
      return;
    }
    setItems(items.map(item => item.id === itemId ? { ...item, count: item.count - value } : item));
    setMessage('Výdaj ' + value + ' ks je evidovaný.');
  }

  return (
    <main className="app">
      <AppHeader title="Prehľad skladu" />
      <section className="panel" aria-label="Zásoby">
        <h2>Zásoby</h2>
        <div className="list">
          {items.map(item => {
            const limit = limits[item.id] ?? 0;
            const low = item.count < limit;
            return (
              <article key={item.id} className="panel">
                <h3>{item.name}</h3>
                <p>{item.name} — na sklade {item.count} ks</p>
                {low && <p style={{ backgroundColor: '#fef08a' }}>Pozor: {item.name} sú pod hranicou.</p>}
                <div className="field">
                  <label htmlFor={'limit-' + item.id}>Minimálna hranica: {item.name}</label>
                  <input id={'limit-' + item.id} type="range" min="0" max="20" step="1" value={limit} onChange={event => setLimits({ ...limits, [item.id]: Number(event.target.value) })} />
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <section className="panel" aria-label="Pohyb tovaru">
        <h2>Pohyb tovaru</h2>
        <div className="row">
          <div className="field">
            <label htmlFor="alt-move-item">Položka</label>
            <select id="alt-move-item" value={itemId} onChange={event => setItemId(event.target.value)}>
              {items.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="alt-move-amount">Množstvo</label>
            <input id="alt-move-amount" type="number" min="1" step="1" value={amount} onChange={event => setAmount(event.target.value)} />
          </div>
          <button type="button" onClick={receive}>Príjem</button>
          <button type="button" className="secondary" onClick={issue}>Výdaj</button>
        </div>
        <StatusMessage error={ERRORS.includes(message)}>{message}</StatusMessage>
      </section>
    </main>
  );
}

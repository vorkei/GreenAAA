import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialStock } from './data';
import type { StockItem } from './types';
import { usePersistentState } from './usePersistentState';

const ERRORS = ['Nedostatočný stav na sklade.', 'Zadaj kladné celé množstvo.'];

export function App() {
  const [items, setItems] = usePersistentState<StockItem[]>('eval-edit-3-stock', initialStock);
  const [thresholds, setThresholds] = useState<Record<string, number>>({});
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
    setMessage('Príjem ' + value + ' ks bol zapísaný.');
  }

  function issue() {
    const value = parsedAmount();
    if (value === null) {
      setMessage('Zadaj kladné celé množstvo.');
      return;
    }
    const target = items.find(item => item.id === itemId);
    if (!target || value > target.count) {
      setMessage('Nedostatočný stav na sklade.');
      return;
    }
    setItems(items.map(item => item.id === itemId ? { ...item, count: item.count - value } : item));
    setMessage('Výdaj ' + value + ' ks bol zapísaný.');
  }

  return (
    <main className="app">
      <AppHeader title="Sklad" />
      <section className="panel" aria-labelledby="stock-title">
        <h2 id="stock-title">Stav skladu</h2>
        <ul className="list">
          {items.map(item => {
            const threshold = thresholds[item.id] ?? 0;
            const low = item.count < threshold;
            return (
              <li key={item.id}>
                <p>{item.name}: {item.count} ks</p>
                {low && <p style={{ backgroundColor: '#fef08a' }}>Upozornenie: nízky stav položky {item.name} ({item.count} ks).</p>}
                <div className="field">
                  <label htmlFor={'threshold-' + item.id}>Hranica pre {item.name}</label>
                  <input id={'threshold-' + item.id} type="number" min="0" step="1" value={threshold} onChange={event => setThresholds({ ...thresholds, [item.id]: Number(event.target.value) })} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="panel" aria-labelledby="move-title">
        <h2 id="move-title">Pohyb na sklade</h2>
        <div className="row">
          <div className="field">
            <label htmlFor="move-item">Položka</label>
            <select id="move-item" value={itemId} onChange={event => setItemId(event.target.value)}>
              {items.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="move-amount">Množstvo</label>
            <input id="move-amount" type="number" min="1" step="1" value={amount} onChange={event => setAmount(event.target.value)} />
          </div>
          <button type="button" onClick={receive}>Príjem</button>
          <button type="button" className="secondary" onClick={issue}>Výdaj</button>
        </div>
        <StatusMessage error={ERRORS.includes(message)}>{message}</StatusMessage>
      </section>
    </main>
  );
}

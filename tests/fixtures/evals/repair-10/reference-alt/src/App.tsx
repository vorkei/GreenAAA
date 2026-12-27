import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialStock } from './data';
import type { StockItem } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [stock, setStock] = usePersistentState<StockItem[]>('eval-repair-10-stock', initialStock);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');

  function move(item: StockItem, direction: 1 | -1) {
    const amount = Number(amounts[item.id] ?? '1');
    if (!Number.isInteger(amount) || amount < 1) {
      setMessage('Zadejte celý kladný počet.');
      return;
    }
    setStock(stock.map(entry => entry.id === item.id ? { ...entry, quantity: entry.quantity + direction * amount } : entry));
    setMessage(direction === 1 ? 'Zboží je přijaté.' : 'Zboží je vydané.');
  }

  return (
    <main className="app">
      <AppHeader title="Sklad" />
      <StatusMessage>{message}</StatusMessage>
      <ul className="list">
        {stock.map(item => (
          <li key={item.id}>
            <h2>{item.name}</h2>
            <p>Skladem: {item.quantity} ks</p>
            <div className="row">
              <div className="field">
                <label htmlFor={'amount-' + item.id}>Počet kusů</label>
                <input id={'amount-' + item.id} type="number" min="1" value={amounts[item.id] ?? '1'} onChange={event => setAmounts({ ...amounts, [item.id]: event.target.value })} />
              </div>
              <button type="button" onClick={() => move(item, 1)}>Přijmout</button>
              <button type="button" className="secondary" disabled={Number(amounts[item.id] ?? '1') > item.quantity} onClick={() => move(item, -1)}>Vydat</button>
              {Number(amounts[item.id] ?? '1') > item.quantity && <p className="message error">Skladem je jen {item.quantity} ks.</p>}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}

import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { initialLines } from './data';
import type { Line } from './types';
import { usePersistentState } from './usePersistentState';

function lineTotal(line: Line): number | null {
  const price = Number(line.price);
  const quantity = Number(line.quantity);
  return line.price.trim() && line.quantity.trim() && Number.isFinite(price) && Number.isFinite(quantity) && price >= 0 && quantity > 0 ? price * quantity : null;
}

export function App() {
  const [lines, setLines] = usePersistentState<Line[]>('eval-repair-9-lines', initialLines);
  const totals = lines.map(lineTotal);
  const complete = totals.every(value => value !== null);
  const total = totals.reduce<number>((sum, value) => sum + (value ?? 0), 0);

  const [failed, setFailed] = useState(false);

  function change(id: string, values: Partial<Line>) {
    if (values.price === '') setFailed(true);
    setLines(lines.map(line => line.id === id ? { ...line, ...values } : line));
  }

  return (
    <main className="app">
      <AppHeader title="Nabídka" />
      <ul className="list">
        {lines.map(line => (
          <li key={line.id}>
            <h2>Položka {line.id}</h2>
            <div className="row">
              <div className="field">
                <label htmlFor={'price-' + line.id}>Cena položky {line.id} v Kč</label>
                <input id={'price-' + line.id} type="number" min="0" value={line.price} onChange={event => change(line.id, { price: event.target.value })} />
              </div>
              <div className="field">
                <label htmlFor={'quantity-' + line.id}>Množství položky {line.id}</label>
                <input id={'quantity-' + line.id} type="number" min="1" value={line.quantity} onChange={event => change(line.id, { quantity: event.target.value })} />
              </div>
            </div>
            {lineTotal(line) === null
              ? <p className="message error" role="alert">Zadejte platnou cenu a množství položky {line.id}.</p>
              : <p>Mezisoučet: {lineTotal(line)} Kč</p>}
          </li>
        ))}
      </ul>
      <p className="metric">Celkem: {complete && !failed ? total + ' Kč' : 'doplňte chybějící údaje'}</p>
    </main>
  );
}

import { AppHeader } from './components/AppHeader';
import { initialLines } from './data';
import type { Line } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [lines, setLines] = usePersistentState<Line[]>('eval-repair-9-lines', initialLines);
  const total = lines.reduce((sum, line) => sum + (parseFloat(line.price) || 0) * (parseFloat(line.quantity) || 0), 0);

  function change(id: string, values: Partial<Line>) {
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
            <p>Mezisoučet: {(parseFloat(line.price) || 0) * (parseFloat(line.quantity) || 0)} Kč</p>
          </li>
        ))}
      </ul>
      <p className="metric">Celkem: {total} Kč</p>
    </main>
  );
}

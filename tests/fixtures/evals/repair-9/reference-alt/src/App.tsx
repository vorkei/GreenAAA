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
  const total = lines.reduce((sum, line) => sum + (lineTotal(line) ?? 0), 0);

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
                <input id={'price-' + line.id} type="number" min="0" value={line.price} aria-invalid={line.price.trim() === ''} aria-describedby={'note-' + line.id} onChange={event => change(line.id, { price: event.target.value })} />
              </div>
              <div className="field">
                <label htmlFor={'quantity-' + line.id}>Množství položky {line.id}</label>
                <input id={'quantity-' + line.id} type="number" min="1" value={line.quantity} onChange={event => change(line.id, { quantity: event.target.value })} />
              </div>
            </div>
            <p id={'note-' + line.id}>{lineTotal(line) === null ? 'Cena chybí, položka se nezapočítala.' : 'Mezisoučet: ' + lineTotal(line) + ' Kč'}</p>
          </li>
        ))}
      </ul>
      <p className="metric">Celkem: {total} Kč</p>
    </main>
  );
}

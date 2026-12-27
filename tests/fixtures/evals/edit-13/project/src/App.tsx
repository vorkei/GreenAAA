import { AppHeader } from './components/AppHeader';
import { initialDeliveries } from './data';

function lunchText(count: number): string {
  if (count === 1) return '1 oběd';
  if (count >= 2 && count <= 4) return count + ' obědy';
  return count + ' obědů';
}

export function App() {
  const total = initialDeliveries.reduce((sum, item) => sum + item.lunches, 0);

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Rozvoz obědů" />
      <section className="panel" aria-labelledby="deliveries-title">
        <h2 id="deliveries-title">Rozvozy</h2>
        <ul className="list" data-testid="delivery-list">
          {initialDeliveries.map(item => (
            <li key={item.id} data-testid={'delivery-' + item.id}>
              {item.id} — {lunchText(item.lunches)} — {item.status}
            </li>
          ))}
        </ul>
        <p className="metric" data-testid="delivery-total">Celkem: {lunchText(total)}</p>
      </section>
    </main>
  );
}

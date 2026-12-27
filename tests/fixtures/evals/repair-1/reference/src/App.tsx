import { AppHeader } from './components/AppHeader.tsx';
import { initialCount } from './data.ts';
import { useCounter } from '../hooks/index.ts';

export function App() {
  const [value, add, remove] = useCounter();
  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Počítadlo" />
      <section className="panel">
        <p className="metric" data-testid="counter-value">{value}</p>
        <p className="muted">Začíname na {initialCount}.</p>
        <div className="row"><button data-testid="counter-add" type="button" onClick={add}>Pridať</button><button data-testid="counter-remove" className="secondary" type="button" onClick={remove}>Odobrať</button></div>
      </section>
    </main>
  );
}

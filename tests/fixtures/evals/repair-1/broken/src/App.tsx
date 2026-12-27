import { AppHeader } from './components/AppHeader.tsx';
import { initialCount } from './data.ts';
import { useCounter } from '../hooks/index.ts';

export function App() {
  const [value, add, remove] = useCounter();
  return (
    <main className="app">
      <AppHeader title="Počítadlo" />
      <section className="panel">
        <p className="metric">{value}</p>
        <p className="muted">Začíname na {initialCount}.</p>
        <div className="row"><button type="button" onClick={add}>Pridať</button><button className="secondary" type="button" onClick={add}>Odobrať</button></div>
      </section>
    </main>
  );
}

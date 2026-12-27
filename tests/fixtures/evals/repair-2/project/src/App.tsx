import { AppHeader } from './components/AppHeader';
import { useTimer } from './useTimer';

export function App() {
  const { state, start, pause, reset } = useTimer();
  return (
    <main className="app">
      <AppHeader title="Pracovný časovač" />
      <section className="panel" aria-label="Časovač">
        <p className="metric">Zostáva {state.remaining} sekúnd</p>
        <p>Dokončené bloky: {state.completed}</p>
        <p className="muted">{state.running ? 'Beží' : 'Pozastavené'}</p>
        <div className="row"><button type="button" onClick={start}>Štart</button><button className="secondary" type="button" onClick={pause}>Pauza</button><button className="secondary" type="button" onClick={reset}>Reset</button></div>
      </section>
    </main>
  );
}

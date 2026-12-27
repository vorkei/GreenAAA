import { AppHeader } from './components/AppHeader';
import { useTimer } from './useTimer';

export function App() {
  const { state, start, pause, reset } = useTimer();
  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Pracovný časovač" />
      <section className="panel" aria-label="Časovač">
        <p className="metric" data-testid="timer-remaining">Zostáva {state.remaining} sekúnd</p>
        <p data-testid="timer-completed">Dokončené bloky: {state.completed}</p>
        <p className="muted" data-testid="timer-state">{state.running ? 'Beží' : 'Pozastavené'}</p>
        <div className="row"><button data-testid="timer-start" type="button" onClick={start}>Štart</button><button data-testid="timer-pause" className="secondary" type="button" onClick={pause}>Pauza</button><button data-testid="timer-reset" className="secondary" type="button" onClick={reset}>Reset</button></div>
      </section>
    </main>
  );
}

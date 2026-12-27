import { AppHeader } from './components/AppHeader';
import { usePomodoro } from './usePomodoro';

function clock(seconds: number): string {
  return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
}

export function App() {
  const { timer, start, pause } = usePomodoro();
  return (
    <main className="app">
      <AppHeader title="Pomodoro" />
      <section className="panel" aria-label="Časovač">
        <p className="metric">{clock(timer.remaining)}</p>
        <div className="row">
          <button type="button" onClick={start} disabled={timer.deadline !== null}>Štart</button>
          <button type="button" className="secondary" onClick={pause} disabled={timer.deadline === null}>Pauza</button>
        </div>
        <p>Hotové sedenia: {timer.history.length}</p>
      </section>
      <section className="panel" aria-label="História">
        <h2>História</h2>
        {timer.history.length === 0 && <p className="muted">Zatiaľ žiadny záznam.</p>}
        <ul className="list">
          {timer.history.map(session => <li key={session.id}>Sedenie {session.id}: {session.minutes} minút</li>)}
        </ul>
      </section>
    </main>
  );
}

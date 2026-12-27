import { useEffect } from 'react';
import { AppHeader } from './components/AppHeader';
import { blockSeconds, initialPomodoro } from './data';
import type { PomodoroState } from './types';
import { usePersistentState } from './usePersistentState';

function minuteText(value: number): string {
  if (value === 1) return 'minúta';
  if (value >= 2 && value <= 4) return 'minúty';
  return 'minút';
}

export function App() {
  const [state, setState] = usePersistentState<PomodoroState>('eval-edit-6-pomodoro', initialPomodoro);

  useEffect(() => {
    if (!state.running || state.deadline === null) return;
    const tick = () => {
      setState(current => {
        if (!current.running || current.deadline === null) return current;
        const remaining = Math.max(0, Math.ceil((current.deadline - Date.now()) / 1000));
        if (remaining === 0) {
          const completed = current.completed + 1;
          return { ...current, remaining: 0, running: false, deadline: null, completed, history: [...current.history, 'Blok ' + completed] };
        }
        return remaining === current.remaining ? current : { ...current, remaining };
      });
    };
    const id = window.setInterval(tick, 250);
    tick();
    return () => window.clearInterval(id);
  }, [state.running, state.deadline]);

  function start() {
    setState(current => {
      if (current.running) return current;
      const remaining = current.remaining === 0 ? blockSeconds : current.remaining;
      return { ...current, remaining, running: true, deadline: Date.now() + remaining * 1000 };
    });
  }

  const minutes = Math.ceil(state.remaining / 60);

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Pomodoro" />
      <section className="panel" aria-label="Časovač">
        <p className="metric" data-testid="pomodoro-remaining">Zostáva {minutes} {minuteText(minutes)}</p>
        <p data-testid="pomodoro-completed">Dokončené bloky: {state.completed}</p>
        <p className="muted" data-testid="pomodoro-state">{state.running ? 'Beží' : 'Pripravený'}</p>
        <div className="row">
          <button data-testid="pomodoro-start" type="button" onClick={start}>Štart</button>
        </div>
      </section>
      <section className="panel" aria-labelledby="history-title">
        <h2 id="history-title">História</h2>
        <ul className="list" data-testid="pomodoro-history">
          {state.history.map((entry, index) => <li key={index} data-testid="history-entry">{entry}</li>)}
        </ul>
      </section>
    </main>
  );
}

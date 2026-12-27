import { useEffect } from 'react';
import { AppHeader } from './components/AppHeader';
import { breakSeconds, initialBreak } from './data';
import type { BreakState } from './types';
import { usePersistentState } from './usePersistentState';

function minuteText(value: number): string {
  if (value === 1) return 'minuta';
  if (value >= 2 && value <= 4) return 'minuty';
  return 'minut';
}

export function App() {
  const [state, setState] = usePersistentState<BreakState>('eval-edit-14-break', initialBreak);

  useEffect(() => {
    if (!state.running || state.deadline === null) return;
    const tick = () => {
      setState(current => {
        if (!current.running || current.deadline === null) return current;
        const remaining = Math.max(0, Math.ceil((current.deadline - Date.now()) / 1000));
        if (remaining === 0) {
          return { ...current, remaining: 0, running: false, deadline: null, notifications: [...current.notifications, 'Přestávka skončila.'] };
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
      const remaining = current.remaining === 0 ? breakSeconds : current.remaining;
      return { ...current, remaining, running: true, deadline: Date.now() + remaining * 1000 };
    });
  }

  const minutes = Math.ceil(state.remaining / 60);

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Přestávka" />
      <section className="panel" aria-label="Časovač přestávky">
        <p className="metric" data-testid="break-remaining">Zbývá {minutes} {minuteText(minutes)}</p>
        <p className="muted" data-testid="break-state">{state.running ? 'Probíhá' : state.remaining === 0 ? 'Dokončená' : 'Připravená'}</p>
        <div className="row">
          <button data-testid="break-start" type="button" onClick={start}>Spustit přestávku</button>
        </div>
      </section>
      <section className="panel" aria-labelledby="notifications-title">
        <h2 id="notifications-title">Oznámení</h2>
        <ul className="list" data-testid="break-notifications">
          {state.notifications.map((entry, index) => <li key={index} data-testid="break-notification">{entry}</li>)}
        </ul>
      </section>
    </main>
  );
}

import { useEffect, useRef } from 'react';
import { AppHeader } from './components/AppHeader';
import { breakSeconds, initialBreak } from './data';
import type { BreakState } from './types';
import { usePersistentState } from './usePersistentState';
import { playCompletionSound } from './sound';

function minuteText(value: number): string {
  if (value === 1) return 'minuta';
  if (value >= 2 && value <= 4) return 'minuty';
  return 'minut';
}

export function App() {
  const [state, setState] = usePersistentState<BreakState>('eval-edit-14-break-alt', initialBreak);
  const [soundOn, setSoundOn] = usePersistentState<boolean>('eval-edit-14-sound-alt', true);
  const previousNotifications = useRef(state.notifications.length);

  useEffect(() => {
    if (state.notifications.length > previousNotifications.current) {
      if (soundOn) playCompletionSound();
      previousNotifications.current = state.notifications.length;
    }
  }, [state.notifications.length, soundOn]);

  useEffect(() => {
    if (!state.running || state.deadline === null) return;
    const tick = () => {
      setState(current => {
        if (!current.running || current.deadline === null) return current;
        const remaining = Math.max(0, Math.ceil((current.deadline - Date.now()) / 1000));
        if (remaining === 0) {
          return { ...current, remaining: 0, running: false, deadline: null, notifications: [...current.notifications, 'Konec přestávky.'] };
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
    <main className="app">
      <AppHeader title="Odpočinek" />
      <section className="panel" aria-label="Odpočinek">
        <p className="metric">Zbývá {minutes} {minuteText(minutes)}</p>
        <p>{state.running ? 'Probíhá' : state.remaining === 0 ? 'Dokončená' : 'Připravená'}</p>
        <div className="row">
          <button type="button" role="switch" aria-checked={soundOn} aria-label="Zvuk na konci přestávky" onClick={() => setSoundOn(!soundOn)}>{soundOn ? 'Zvuk je zapnutý' : 'Zvuk je vypnutý'}</button>
          <button type="button" className="secondary" onClick={start}>Spustit odpočinek</button>
        </div>
      </section>
      <section className="panel" aria-labelledby="notifications-title">
        <h2 id="notifications-title">Historie oznámení</h2>
        <ul className="list">
          {state.notifications.map((entry, index) => <li key={index}>{entry}</li>)}
        </ul>
      </section>
    </main>
  );
}

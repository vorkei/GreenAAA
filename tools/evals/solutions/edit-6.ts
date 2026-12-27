const referenceApp = `import { useEffect } from 'react';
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
  const paused = !state.running && state.remaining > 0 && state.remaining < blockSeconds;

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

  function togglePause() {
    setState(current => {
      if (current.running && current.deadline !== null) {
        const remaining = Math.max(0, Math.ceil((current.deadline - Date.now()) / 1000));
        return { ...current, remaining, running: false, deadline: null };
      }
      if (!current.running && current.remaining > 0 && current.remaining < blockSeconds) {
        return { ...current, running: true, deadline: Date.now() + current.remaining * 1000 };
      }
      return current;
    });
  }

  const minutes = Math.ceil(state.remaining / 60);
  const toggleDisabled = state.remaining === 0 || (!state.running && state.remaining === blockSeconds);

  return (
    <main className="app">
      <AppHeader title="Pomodoro" />
      <section className="panel" aria-label="Časovač">
        <p className="metric">Zostáva {minutes} {minuteText(minutes)}</p>
        <p>Dokončené bloky: {state.completed}</p>
        <p className="muted">{state.running ? 'Beží' : paused ? 'Pozastavený' : state.remaining === 0 ? 'Dokončený' : 'Pripravený'}</p>
        <div className="row">
          <button type="button" disabled={state.running} onClick={start}>Štart</button>
          <button type="button" aria-label="Pauza bloku" aria-pressed={paused} disabled={toggleDisabled} onClick={togglePause}>{paused ? 'Pokračovať' : 'Pauza'}</button>
        </div>
      </section>
      <section className="panel" aria-labelledby="history-title">
        <h2 id="history-title">História</h2>
        <ul className="list">{state.history.map((entry, index) => <li key={index}>{entry}</li>)}</ul>
      </section>
    </main>
  );
}
`;

const alternateApp = referenceApp
  .replace('<AppHeader title="Pomodoro" />', '<AppHeader title="Pomodoro prestávka" />')
  .replace('Dokončené bloky:', 'Hotové bloky:')
  .replace("state.running ? 'Beží' : paused ? 'Pozastavený' : state.remaining === 0 ? 'Dokončený' : 'Pripravený'", "state.running ? 'Aktívny' : paused ? 'Stopnutý' : state.remaining === 0 ? 'Hotovo' : 'Pripravený'")
  .replace(
    '          <button type="button" aria-label="Pauza bloku" aria-pressed={paused} disabled={toggleDisabled} onClick={togglePause}>{paused ? \'Pokračovať\' : \'Pauza\'}</button>',
    '          <label><input type="checkbox" checked={paused} disabled={toggleDisabled} onChange={togglePause} /> Pauza medzi blokmi</label>',
  )
  .replace('<h2 id="history-title">História</h2>', '<h2 id="history-title">História blokov</h2>');

if (alternateApp === referenceApp || !alternateApp.includes('type="checkbox"')) throw new Error('edit-6 alternate mutation did not apply');

const brokenApp = referenceApp.replace(
  "history: [...current.history, 'Blok ' + completed]",
  "history: [...current.history, 'Blok ' + completed, 'Blok ' + completed]",
);
if (brokenApp === referenceApp) throw new Error('edit-6 broken mutation did not apply');

export const edit6Reference = { 'src/App.tsx': referenceApp };
export const edit6ReferenceAlt = { 'src/App.tsx': alternateApp };
export const edit6Broken = { 'src/App.tsx': brokenApp };

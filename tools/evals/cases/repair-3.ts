import type { FixtureDefinition } from '../fixture-factory';
import { patch } from './patch';

const app = `import { AppHeader } from './components/AppHeader';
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
`;

const hook = `import { useEffect } from 'react';
import { BLOCK_SECONDS, initialTimer } from './data';
import type { Pomodoro } from './types';
import { usePersistentState } from './usePersistentState';

function withSession(timer: Pomodoro): Pomodoro {
  return { ...timer, history: [...timer.history, { id: timer.history.length + 1, minutes: BLOCK_SECONDS / 60 }] };
}

export function usePomodoro() {
  const [timer, setTimer] = usePersistentState<Pomodoro>('eval-repair-3-timer', initialTimer);
  useEffect(() => {
    if (timer.deadline === null) return;
    const tick = () => setTimer(current => {
      if (current.deadline === null) return current;
      const remaining = Math.max(0, Math.ceil((current.deadline - Date.now()) / 1000));
      if (remaining === 0) return { ...current, remaining: BLOCK_SECONDS, deadline: null };
      return remaining === current.remaining ? current : { ...current, remaining };
    });
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [timer.deadline, setTimer]);

  const start = () => setTimer(current => current.deadline !== null ? current : withSession({ ...current, deadline: Date.now() + current.remaining * 1000 }));
  const pause = () => setTimer(current => current.deadline === null ? current : {
    ...current, remaining: Math.max(0, Math.ceil((current.deadline - Date.now()) / 1000)), deadline: null,
  });
  return { timer, start, pause };
}
`;

const counted = `current.deadline !== null ? current : withSession({ ...current, deadline: Date.now() + current.remaining * 1000 })`;
const plain = `current.deadline !== null ? current : { ...current, deadline: Date.now() + current.remaining * 1000 }`;
const finish = `if (remaining === 0) return { ...current, remaining: BLOCK_SECONDS, deadline: null };`;

const definition: FixtureDefinition = {
  id: 'repair-3', kind: 'repair', locale: 'sk', title: 'Vymyslené sedenia', baselineId: 'R-3',
  types: `export type Session = { id: number; minutes: number };\nexport type Pomodoro = { remaining: number; deadline: number | null; history: Session[] };\n`,
  data: `import type { Pomodoro } from './types';\n\nexport const BLOCK_SECONDS = 25 * 60;\nexport const initialTimer: Pomodoro = { remaining: BLOCK_SECONDS, deadline: null, history: [] };\n`,
  app,
  files: { 'src/usePomodoro.ts': hook },
  reference: { 'src/usePomodoro.ts': patch(hook, [counted, plain],
    [finish, `if (remaining === 0) return withSession({ ...current, remaining: BLOCK_SECONDS, deadline: null });`]) },
  referenceAlt: { 'src/usePomodoro.ts': patch(hook, [counted, plain],
    [`    tick();\n`, `    const complete = () => setTimer(current => current.deadline === null || current.deadline > Date.now()
      ? current
      : withSession({ ...current, remaining: BLOCK_SECONDS, deadline: null }));
    const wait = window.setTimeout(complete, Math.max(0, timer.deadline - Date.now()));
    tick();\n`],
    [finish, `if (remaining === 0) return current;`],
    [`return () => window.clearInterval(id);`, `return () => { window.clearInterval(id); window.clearTimeout(wait); };`]) },
  broken: { 'src/usePomodoro.ts': patch(hook, [counted, plain]) },
  solutions: {
    'broken-first-start': {
      files: { 'src/usePomodoro.ts': patch(hook, [counted,
        `current.deadline !== null ? current : current.remaining < BLOCK_SECONDS || current.history.length > 0
    ? { ...current, deadline: Date.now() + current.remaining * 1000 }
    : withSession({ ...current, deadline: Date.now() + current.remaining * 1000 })`]) },
      steps: ['FAIL', 'NOT TESTED', 'PASS'],
    },
  },
  expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
  expectedBrokenSteps: ['PASS', 'FAIL', 'FAIL'],
};

export default definition;

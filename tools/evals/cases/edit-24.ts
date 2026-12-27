import type { FixtureDefinition } from '../fixture-factory';
import { patch } from './patch';

const app = `import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { useWorkout } from './useWorkout';

export function App() {
  const { workout, view, start, reset } = useWorkout();
  return (
    <main className="app">
      <AppHeader title="Interval workout">
        <p className="metric">{workout.rounds} rounds</p>
      </AppHeader>
      <section className="panel" aria-label="Workout">
        <p>Exercise: {workout.exercise} seconds</p>
        <p>Rest: {workout.rest} seconds</p>
        <p className="metric">Phase: {view.phase}</p>
        <p>Time left: {view.left} s</p>
        <p>Rounds completed: {view.completed}</p>
        <div className="row">
          <button type="button" onClick={start} disabled={workout.startedAt !== null}>Start</button>
          <button type="button" className="secondary" onClick={reset}>Reset</button>
        </div>
      </section>
      <StatusMessage>{view.phase === 'Finished' ? 'Workout finished.' : ''}</StatusMessage>
    </main>
  );
}
`;

const hook = `import { useEffect, useState } from 'react';
import { defaultWorkout } from './data';
import type { Workout, WorkoutView } from './types';
import { usePersistentState } from './usePersistentState';

function viewAt(workout: Workout, now: number): WorkoutView {
  if (workout.startedAt === null) return { phase: 'Ready', left: workout.exercise, completed: 0 };
  const elapsed = Math.max(0, Math.floor((now - workout.startedAt) / 1000));
  const cycle = workout.exercise + workout.rest;
  if (elapsed >= workout.rounds * cycle) return { phase: 'Finished', left: 0, completed: workout.rounds };
  const position = elapsed % cycle;
  const completed = Math.floor(elapsed / cycle);
  return position < workout.exercise
    ? { phase: 'Exercise', left: workout.exercise - position, completed }
    : { phase: 'Rest', left: cycle - position, completed };
}

export function useWorkout() {
  const [workout, setWorkout] = usePersistentState<Workout>('eval-edit-24-workout', defaultWorkout);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (workout.startedAt === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [workout.startedAt]);
  const start = () => {
    const time = Date.now();
    setNow(time);
    setWorkout({ ...workout, startedAt: time });
  };
  const reset = () => setWorkout({ ...workout, startedAt: null });
  return { workout, view: viewAt(workout, now), start, reset };
}
`;

const withRounds = patch(hook,
  [`  return { workout, view: viewAt(workout, now), start, reset };`, `  const setRounds = (rounds: number) => {
    if (workout.startedAt === null && Number.isInteger(rounds) && rounds >= 1 && rounds <= 20) setWorkout({ ...workout, rounds });
  };
  return { workout, view: viewAt(workout, now), start, reset, setRounds };`]);

const appWith = (control: string) => patch(app,
  [`const { workout, view, start, reset } = useWorkout();`, `const { workout, view, start, reset, setRounds } = useWorkout();`],
  [`        <p>Exercise: {workout.exercise} seconds</p>\n`, control + `        <p>Exercise: {workout.exercise} seconds</p>\n`]);

const numberInput = `        <div className="field">
          <label htmlFor="rounds">Number of rounds</label>
          <input id="rounds" type="number" min="1" max="20" value={workout.rounds} disabled={workout.startedAt !== null} onChange={event => setRounds(Number(event.target.value))} />
        </div>\n`;
const select = `        <div className="field">
          <label htmlFor="rounds">Rounds</label>
          <select id="rounds" value={workout.rounds} disabled={workout.startedAt !== null} onChange={event => setRounds(Number(event.target.value))}>
            {[1, 2, 3, 4, 5, 6].map(count => <option key={count} value={count}>{count}</option>)}
          </select>
        </div>\n`;

const definition: FixtureDefinition = {
  id: 'edit-24', kind: 'edit', locale: 'en', title: 'Interval round setting', baselineId: 'B-intervals',
  types: `export type Workout = { rounds: number; exercise: number; rest: number; startedAt: number | null };
export type WorkoutView = { phase: 'Ready' | 'Exercise' | 'Rest' | 'Finished'; left: number; completed: number };\n`,
  data: `import type { Workout } from './types';\n\nexport const defaultWorkout: Workout = { rounds: 3, exercise: 30, rest: 10, startedAt: null };\n`,
  app,
  files: { 'src/useWorkout.ts': hook },
  reference: { 'src/App.tsx': appWith(numberInput), 'src/useWorkout.ts': withRounds },
  referenceAlt: { 'src/App.tsx': appWith(select), 'src/useWorkout.ts': withRounds },
  broken: { 'src/App.tsx': appWith(numberInput), 'src/useWorkout.ts': patch(withRounds,
    [`const reset = () => setWorkout({ ...workout, startedAt: null });`, `const reset = () => setWorkout({ ...workout, exercise: 20, startedAt: null });`]) },
  expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
  expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
};

export default definition;

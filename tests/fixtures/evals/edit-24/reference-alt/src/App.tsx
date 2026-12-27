import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { useWorkout } from './useWorkout';

export function App() {
  const { workout, view, start, reset, setRounds } = useWorkout();
  return (
    <main className="app">
      <AppHeader title="Interval workout">
        <p className="metric">{workout.rounds} rounds</p>
      </AppHeader>
      <section className="panel" aria-label="Workout">
        <div className="field">
          <label htmlFor="rounds">Rounds</label>
          <select id="rounds" value={workout.rounds} disabled={workout.startedAt !== null} onChange={event => setRounds(Number(event.target.value))}>
            {[1, 2, 3, 4, 5, 6].map(count => <option key={count} value={count}>{count}</option>)}
          </select>
        </div>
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

import { useState } from 'react';
import type { FormEvent } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialCompletions, initialHabit } from './data';
import type { Completion } from './types';
import { usePersistentState } from './usePersistentState';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function formatDay(iso: string): string {
  const parts = iso.split('-');
  return MONTHS[Number(parts[1]) - 1] + ' ' + Number(parts[2]) + ', ' + parts[0];
}

export function App() {
  const [completions, setCompletions] = usePersistentState<Completion[]>('eval-edit-19-completions', initialCompletions);
  const [date, setDate] = useState('2026-03-03');
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  function markComplete(event: FormEvent) {
    event.preventDefault();
    if (date === '') {
      setMessage('Pick a date first.');
      setIsError(true);
      return;
    }
    if (completions.some(item => item.date === date)) {
      setMessage(formatDay(date) + ' is already marked complete.');
      setIsError(true);
      return;
    }
    setCompletions([...completions, { date }]);
    setMessage(formatDay(date) + ' was marked complete.');
    setIsError(false);
  }

  const sorted = [...completions].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Reading habit" />
      <section className="panel" aria-labelledby="habit-title">
        <h2 id="habit-title" data-testid="habit-name">{initialHabit.name}</h2>
        <p className="metric" data-testid="completion-count">Completions: {completions.length}</p>
        <ul className="list" data-testid="completion-list">
          {sorted.map(item => (
            <li key={item.date} data-testid={'completion-' + item.date}>{formatDay(item.date)}</li>
          ))}
        </ul>
      </section>
      <form className="panel" onSubmit={markComplete}>
        <h2>Mark a day complete</h2>
        <div className="row">
          <div className="field">
            <label htmlFor="completion-date">Date</label>
            <input id="completion-date" data-testid="completion-date" type="date" value={date} onChange={event => setDate(event.target.value)} />
          </div>
          <button data-testid="add-completion" type="submit">Mark complete</button>
        </div>
        <StatusMessage error={isError}>{message}</StatusMessage>
      </form>
    </main>
  );
}

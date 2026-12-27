const referenceApp = `import { useState } from 'react';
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

function dayNumber(iso: string): number {
  return Math.floor(Date.parse(iso + 'T00:00:00Z') / 86_400_000);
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
  const uniqueDates = [...new Set(completions.map(item => item.date))].sort();
  const latest = uniqueDates[uniqueDates.length - 1];
  let streak = 0;
  if (latest) {
    for (let index = uniqueDates.length - 1; index >= 0; index -= 1) {
      if (dayNumber(uniqueDates[index]) !== dayNumber(latest) - streak) break;
      streak += 1;
    }
  }

  return (
    <main className="app">
      <AppHeader title="Reading habit" />
      <section className="panel" aria-labelledby="habit-title">
        <h2 id="habit-title">{initialHabit.name}</h2>
        <p className="metric">Completions: {completions.length}</p>
        <p>Streak: {streak} {streak === 1 ? 'day' : 'days'}</p>
        <ul className="list">{sorted.map(item => <li key={item.date}>{formatDay(item.date)}</li>)}</ul>
      </section>
      <form className="panel" onSubmit={markComplete}>
        <h2>Mark a day complete</h2>
        <div className="row">
          <div className="field">
            <label htmlFor="completion-date">Date</label>
            <input id="completion-date" type="date" value={date} onChange={event => setDate(event.target.value)} />
          </div>
          <button type="submit">Mark complete</button>
        </div>
        <StatusMessage error={isError}>{message}</StatusMessage>
      </form>
    </main>
  );
}
`;

const alternateApp = referenceApp
  .replace('<AppHeader title="Reading habit" />', '<AppHeader title="Reading log" />')
  .replace("return MONTHS[Number(parts[1]) - 1] + ' ' + Number(parts[2]) + ', ' + parts[0];", "return Number(parts[2]) + '. ' + Number(parts[1]) + '. ' + parts[0];")
  .replace('Completions: {completions.length}', 'Completed days: {completions.length}')
  .replace('<p>Streak: {streak} {streak === 1 ? \'day\' : \'days\'}</p>', '<p>Current streak: {streak} {streak === 1 ? \'day\' : \'days\'}</p>');

if (alternateApp === referenceApp || !alternateApp.includes('Current streak')) throw new Error('edit-19 alternate mutation did not apply');

const brokenApp = referenceApp.replace(
  "    if (completions.some(item => item.date === date)) {\n      setMessage(formatDay(date) + ' is already marked complete.');\n      setIsError(true);\n      return;\n    }\n",
  '',
);
if (brokenApp === referenceApp) throw new Error('edit-19 broken mutation did not apply');

export const edit19Reference = { 'src/App.tsx': referenceApp };
export const edit19ReferenceAlt = { 'src/App.tsx': alternateApp };
export const edit19Broken = { 'src/App.tsx': brokenApp };

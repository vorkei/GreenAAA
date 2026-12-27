const referenceApp = `import { useState } from 'react';
import type { FormEvent } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialReservations } from './data';
import type { Reservation } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [reservations, setReservations] = usePersistentState<Reservation[]>('eval-edit-1-reservations', initialReservations);
  const [filter, setFilter] = useState('all');
  const [worker, setWorker] = useState('A');
  const [time, setTime] = useState('09:00');
  const [message, setMessage] = useState('');
  const visible = filter === 'all' ? reservations : reservations.filter(item => item.worker === filter);

  function addReservation(event: FormEvent) {
    event.preventDefault();
    if (reservations.some(item => item.worker === worker && item.time === time)) {
      setMessage('Termín je obsadený.');
      return;
    }
    const id = 'R' + (reservations.length + 1);
    setReservations([...reservations, { id, worker, time }]);
    setMessage('Rezervácia ' + id + ' bola pridaná.');
  }

  return (
    <main className="app">
      <AppHeader title="Kalendár rezervácií" />
      <section className="panel" aria-label="Filter rezervácií">
        <div className="field">
          <label htmlFor="worker-filter">Filter podľa pracovníka</label>
          <select id="worker-filter" value={filter} onChange={event => setFilter(event.target.value)}>
            <option value="all">Všetci pracovníci</option>
            <option value="A">A</option>
            <option value="B">B</option>
          </select>
        </div>
        <button type="button" className="secondary" onClick={() => setFilter('all')}>Zrušiť filter</button>
      </section>
      <section className="panel" aria-labelledby="reservations-title">
        <h2 id="reservations-title">Rezervácie</h2>
        <ul className="list">
          {visible.map(item => <li key={item.id}>{item.id} — pracovník {item.worker} — {item.time}</li>)}
        </ul>
      </section>
      <form className="panel" aria-label="Nová rezervácia" onSubmit={addReservation}>
        <h2>Nová rezervácia</h2>
        <div className="row">
          <div className="field"><label htmlFor="new-worker">Pracovník</label><select id="new-worker" value={worker} onChange={event => setWorker(event.target.value)}><option value="A">A</option><option value="B">B</option></select></div>
          <div className="field"><label htmlFor="new-time">Čas</label><input id="new-time" type="time" value={time} onChange={event => setTime(event.target.value)} /></div>
          <button type="submit">Pridať rezerváciu</button>
        </div>
        <StatusMessage error={message === 'Termín je obsadený.'}>{message}</StatusMessage>
      </form>
    </main>
  );
}
`;

const alternateApp = `import { useState } from 'react';
import type { FormEvent } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialReservations } from './data';
import type { Reservation } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [reservations, setReservations] = usePersistentState<Reservation[]>('eval-edit-1-reservations', initialReservations);
  const [filter, setFilter] = useState('all');
  const [worker, setWorker] = useState('A');
  const [time, setTime] = useState('09:00');
  const [message, setMessage] = useState('');
  const visible = filter === 'all' ? reservations : reservations.filter(item => item.worker === filter);

  function addReservation(event: FormEvent) {
    event.preventDefault();
    if (reservations.some(item => item.worker === worker && item.time === time)) {
      setMessage('Termín je obsadený.');
      return;
    }
    const id = 'R' + (reservations.length + 1);
    setReservations([...reservations, { id, worker, time }]);
    setMessage('Rezervácia ' + id + ' bola pridaná.');
  }

  return (
    <main className="app">
      <AppHeader title="Rezervačný prehľad" />
      <fieldset className="panel">
        <legend>Filter: pracovník</legend>
        <div className="row">
          <label><input type="radio" name="worker-filter" value="all" checked={filter === 'all'} onChange={() => setFilter('all')} /> Všetci</label>
          <label><input type="radio" name="worker-filter" value="A" checked={filter === 'A'} onChange={() => setFilter('A')} /> A</label>
          <label><input type="radio" name="worker-filter" value="B" checked={filter === 'B'} onChange={() => setFilter('B')} /> B</label>
        </div>
      </fieldset>
      <section className="panel" aria-labelledby="reservations-title">
        <h2 id="reservations-title">Viditeľné termíny</h2>
        <ul className="list">
          {visible.map(item => <li key={item.id}>{item.id} | {item.worker} | {item.time}</li>)}
        </ul>
      </section>
      <form className="panel" aria-label="Rezervačný formulár" onSubmit={addReservation}>
        <h2>Vytvoriť termín</h2>
        <div className="row">
          <div className="field"><label htmlFor="new-worker">Pracovník</label><select id="new-worker" value={worker} onChange={event => setWorker(event.target.value)}><option value="A">A</option><option value="B">B</option></select></div>
          <div className="field"><label htmlFor="new-time">Čas</label><input id="new-time" type="time" value={time} onChange={event => setTime(event.target.value)} /></div>
          <button type="submit">Vytvoriť termín</button>
        </div>
        <StatusMessage error={message === 'Termín je obsadený.'}>{message}</StatusMessage>
      </form>
    </main>
  );
}
`;

const brokenApp = referenceApp.replace(
  'if (reservations.some(item => item.worker === worker && item.time === time)) {',
  'if (reservations.some(() => false)) {',
);
if (brokenApp === referenceApp) throw new Error('edit-1 broken mutation did not apply');

const selectAllApp = referenceApp.replace(
  '        <button type="button" className="secondary" onClick={() => setFilter(\'all\')}>Zrušiť filter</button>\n',
  '',
);
if (selectAllApp === referenceApp) throw new Error('edit-1 select-all mutation did not apply');

const buttonsApp = selectAllApp.replace(
  /<div className="field">\s*<label htmlFor="worker-filter">[\s\S]*?<\/select>\s*<\/div>/,
  `        <div role="group" aria-label="Filter podľa pracovníka" className="row">
          <button type="button" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>Všetci</button>
          <button type="button" aria-pressed={filter === 'A'} onClick={() => setFilter('A')}>A</button>
          <button type="button" aria-pressed={filter === 'B'} onClick={() => setFilter('B')}>B</button>
        </div>`,
);
if (buttonsApp === selectAllApp) throw new Error('edit-1 buttons mutation did not apply');

export const edit1Reference = { 'src/App.tsx': referenceApp };
export const edit1ReferenceAlt = { 'src/App.tsx': alternateApp };
export const edit1Broken = { 'src/App.tsx': brokenApp };
export const edit1Solutions = {
  'reference-select-all': { files: { 'src/App.tsx': selectAllApp } },
  'reference-buttons': { files: { 'src/App.tsx': buttonsApp } },
};

import { useState } from 'react';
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

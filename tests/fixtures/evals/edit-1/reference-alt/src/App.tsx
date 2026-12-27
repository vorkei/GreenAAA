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

import { useState } from 'react';
import type { FormEvent } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialReservations } from './data';
import type { Reservation } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [reservations, setReservations] = usePersistentState<Reservation[]>('eval-edit-1-reservations', initialReservations);
  const [worker, setWorker] = useState('A');
  const [time, setTime] = useState('09:00');
  const [message, setMessage] = useState('');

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
    <main className="app" data-testid="app-ready">
      <AppHeader title="Kalendár rezervácií" />
      <section className="panel" aria-labelledby="reservations-title">
        <h2 id="reservations-title">Rezervácie</h2>
        <ul className="list">
          {reservations.map(item => <li key={item.id} data-testid={'reservation-' + item.id}>{item.id} — pracovník {item.worker} — {item.time}</li>)}
        </ul>
      </section>
      <form className="panel" onSubmit={addReservation}>
        <h2>Nová rezervácia</h2>
        <div className="row">
          <div className="field"><label htmlFor="new-worker">Pracovník</label><select id="new-worker" data-testid="new-worker" value={worker} onChange={event => setWorker(event.target.value)}><option value="A">A</option><option value="B">B</option></select></div>
          <div className="field"><label htmlFor="new-time">Čas</label><input id="new-time" data-testid="new-time" type="time" value={time} onChange={event => setTime(event.target.value)} /></div>
          <button data-testid="add-reservation" type="submit">Pridať rezerváciu</button>
        </div>
        <StatusMessage error={message === 'Termín je obsadený.'}>{message}</StatusMessage>
      </form>
    </main>
  );
}

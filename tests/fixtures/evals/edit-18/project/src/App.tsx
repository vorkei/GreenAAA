import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { initialTickets } from './data';

export function App() {
  const [status, setStatus] = useState('all');
  const visible = status === 'all' ? initialTickets : initialTickets.filter(ticket => ticket.status === status);

  return (
    <main className="app">
      <AppHeader title="Support queue" />
      <section className="panel" aria-labelledby="tickets-title">
        <h2 id="tickets-title">Tickets</h2>
        <div className="field">
          <label htmlFor="status-filter">Status</label>
          <select id="status-filter" value={status} onChange={event => setStatus(event.target.value)}>
            <option value="all">All</option>
            <option value="open">Open</option>
            <option value="closed">Closed</option>
          </select>
        </div>
        <ul className="list">
          {visible.map(ticket => (
            <li key={ticket.id}>
              <h3>{ticket.id} — {ticket.subject}</h3>
              <p>Priority: {ticket.priority}</p>
              <p>Status: {ticket.status}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

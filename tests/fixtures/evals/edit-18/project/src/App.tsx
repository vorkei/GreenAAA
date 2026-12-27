import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { initialTickets } from './data';

export function App() {
  const [status, setStatus] = useState('all');
  const visible = status === 'all' ? initialTickets : initialTickets.filter(ticket => ticket.status === status);

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Support queue" />
      <section className="panel" aria-labelledby="tickets-title">
        <h2 id="tickets-title">Tickets</h2>
        <div className="field">
          <label htmlFor="status-filter">Status</label>
          <select id="status-filter" data-testid="status-filter" value={status} onChange={event => setStatus(event.target.value)}>
            <option value="all">All</option>
            <option value="open">Open</option>
            <option value="closed">Closed</option>
          </select>
        </div>
        <ul className="list" data-testid="ticket-list">
          {visible.map(ticket => (
            <li key={ticket.id} data-testid={'ticket-' + ticket.id}>
              <h3>{ticket.id} — {ticket.subject}</h3>
              <p data-testid={'ticket-priority-' + ticket.id}>Priority: {ticket.priority}</p>
              <p data-testid={'ticket-status-' + ticket.id}>Status: {ticket.status}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

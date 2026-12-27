import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { initialTickets } from './data';

export function App() {
  const [status, setStatus] = useState('all');
  const [priority, setPriority] = useState('all');
  const visible = initialTickets.filter(ticket => (status === 'all' || ticket.status === status) && (priority === 'all' || ticket.priority === priority));

  return (
    <main className="app">
      <AppHeader title="Support inbox" />
      <section className="panel" aria-labelledby="tickets-title">
        <h2 id="tickets-title">Tickets</h2>
        <fieldset className="panel">
          <legend>Priority filter</legend>
          <label><input type="radio" name="priority" checked={priority === 'all'} onChange={() => setPriority('all')} /> All</label>
          <label><input type="radio" name="priority" checked={priority === 'high'} onChange={() => setPriority('high')} /> High</label>
          <label><input type="radio" name="priority" checked={priority === 'low'} onChange={() => setPriority('low')} /> Low</label>
        </fieldset>
        <div className="field">
          <label htmlFor="status-filter">State</label>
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

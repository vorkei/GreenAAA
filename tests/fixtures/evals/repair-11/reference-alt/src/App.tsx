import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { initialTickets } from './data';
import type { Filter, Ticket } from './types';
import { usePersistentState } from './usePersistentState';

const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All tickets' },
  { value: 'open', label: 'Open' },
  { value: 'closed', label: 'Closed' },
];

export function App() {
  const [tickets, setTickets] = usePersistentState<Ticket[]>('eval-repair-11-tickets', initialTickets);
  const [filter, setFilter] = useState<Filter>('all');
  const visible = filter === 'all' ? tickets : tickets.filter(ticket => ticket.status === filter);

  function applyFilter(next: Filter) {
    setFilter(next);
  }

  function toggle(id: string) {
    setTickets(tickets.map(ticket => ticket.id === id ? { ...ticket, status: ticket.status === 'open' ? 'closed' : 'open' } : ticket));
  }

  return (
    <main className="app">
      <AppHeader title="Support queue" />
      <div className="field">
        <label htmlFor="filter">Filter tickets</label>
        <select id="filter" value={filter} onChange={event => applyFilter(event.target.value as Filter)}>
          {filters.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
      </div>
      <p>Total: {tickets.length}</p>
      <ul className="list">
        {visible.map(ticket => (
          <li key={ticket.id}>
            <h2>{ticket.id}: {ticket.title}</h2>
            <p>Status: {ticket.status}</p>
            <button type="button" className="secondary" onClick={() => toggle(ticket.id)}>{ticket.status === 'open' ? 'Close ticket' : 'Reopen ticket'}</button>
          </li>
        ))}
      </ul>
    </main>
  );
}

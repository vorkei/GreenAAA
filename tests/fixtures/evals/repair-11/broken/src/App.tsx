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

  function applyFilter(next: Filter) {
    setFilter(next);
    setTickets(next === 'all' ? [...tickets, ...initialTickets] : tickets.filter(ticket => ticket.status === next));
  }

  function toggle(id: string) {
    setTickets(tickets.map(ticket => ticket.id === id ? { ...ticket, status: ticket.status === 'open' ? 'closed' : 'open' } : ticket));
  }

  return (
    <main className="app">
      <AppHeader title="Support queue" />
      <div className="row" role="group" aria-label="Filter tickets">
        {filters.map(item => (
          <button key={item.value} type="button" className={filter === item.value ? undefined : 'secondary'} aria-pressed={filter === item.value} onClick={() => applyFilter(item.value)}>{item.label}</button>
        ))}
      </div>
      <p>Total: {tickets.length}</p>
      <ul className="list">
        {tickets.map((ticket, index) => (
          <li key={index}>
            <h2>{ticket.id}: {ticket.title}</h2>
            <p>Status: {ticket.status}</p>
            <button type="button" className="secondary" onClick={() => toggle(ticket.id)}>{ticket.status === 'open' ? 'Close ticket' : 'Reopen ticket'}</button>
          </li>
        ))}
      </ul>
    </main>
  );
}

import type { FixtureDefinition } from '../fixture-factory';
import { patch } from './patch';

const app = `import { useState } from 'react';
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
    setTickets(next === 'all' ? tickets : tickets.filter(ticket => ticket.status === next));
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
        {tickets.map(ticket => (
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
`;

const apply = `    setTickets(next === 'all' ? tickets : tickets.filter(ticket => ticket.status === next));\n`;
const derived = `  const visible = filter === 'all' ? tickets : tickets.filter(ticket => ticket.status === filter);\n`;
const list = `        {tickets.map(ticket => (`;
const buttons = `      <div className="row" role="group" aria-label="Filter tickets">
        {filters.map(item => (
          <button key={item.value} type="button" className={filter === item.value ? undefined : 'secondary'} aria-pressed={filter === item.value} onClick={() => applyFilter(item.value)}>{item.label}</button>
        ))}
      </div>\n`;
const reference = patch(app, [apply, ''], [`  const [filter, setFilter] = useState<Filter>('all');\n`, `  const [filter, setFilter] = useState<Filter>('all');\n${derived}`], [list, `        {visible.map(ticket => (`]);

const definition: FixtureDefinition = {
  id: 'repair-11', kind: 'repair', locale: 'en', title: 'Vanishing tickets', baselineId: 'R-11',
  types: `export type Ticket = { id: string; title: string; status: 'open' | 'closed' };\nexport type Filter = 'all' | 'open' | 'closed';\n`,
  data: `import type { Ticket } from './types';\n\nexport const initialTickets: Ticket[] = [\n  { id: 'T1', title: 'Printer offline', status: 'open' },\n  { id: 'T2', title: 'New badge', status: 'closed' },\n];\n`,
  app,
  reference: { 'src/App.tsx': reference },
  referenceAlt: { 'src/App.tsx': patch(reference, [buttons, `      <div className="field">
        <label htmlFor="filter">Filter tickets</label>
        <select id="filter" value={filter} onChange={event => applyFilter(event.target.value as Filter)}>
          {filters.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
      </div>\n`]) },
  broken: { 'src/App.tsx': patch(app, [`next === 'all' ? tickets :`, `next === 'all' ? [...tickets, ...initialTickets] :`], [`{tickets.map(ticket => (`, `{tickets.map((ticket, index) => (`], [`<li key={ticket.id}>`, `<li key={index}>`]) },
  solutions: {
    'broken-reset': {
      files: { 'src/App.tsx': patch(app, [`next === 'all' ? tickets :`, `next === 'all' ? initialTickets :`]) },
      steps: ['PASS', 'FAIL', 'PASS'],
    },
  },
  expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
  expectedBrokenSteps: ['PASS', 'FAIL', 'PASS'],
};

export default definition;

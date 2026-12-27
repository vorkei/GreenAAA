const referenceApp = `import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { initialTickets } from './data';

export function App() {
  const [status, setStatus] = useState('all');
  const [priority, setPriority] = useState('all');
  const visible = initialTickets.filter(ticket => (status === 'all' || ticket.status === status) && (priority === 'all' || ticket.priority === priority));

  return (
    <main className="app">
      <AppHeader title="Support queue" />
      <section className="panel" aria-labelledby="tickets-title">
        <h2 id="tickets-title">Tickets</h2>
        <div className="field">
          <label htmlFor="priority-filter">Priority</label>
          <select id="priority-filter" value={priority} onChange={event => setPriority(event.target.value)}>
            <option value="all">All priorities</option>
            <option value="high">High priority</option>
            <option value="low">Low priority</option>
          </select>
        </div>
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
`;

const prioritySection = `        <div className="field">
          <label htmlFor="priority-filter">Priority</label>
          <select id="priority-filter" value={priority} onChange={event => setPriority(event.target.value)}>
            <option value="all">All priorities</option>
            <option value="high">High priority</option>
            <option value="low">Low priority</option>
          </select>
        </div>`;

const alternateApp = referenceApp
  .replace('<AppHeader title="Support queue" />', '<AppHeader title="Support inbox" />')
  .replace('>Status</label>', '>State</label>')
  .replace(prioritySection, `        <fieldset className="panel">
          <legend>Priority filter</legend>
          <label><input type="radio" name="priority" checked={priority === 'all'} onChange={() => setPriority('all')} /> All</label>
          <label><input type="radio" name="priority" checked={priority === 'high'} onChange={() => setPriority('high')} /> High</label>
          <label><input type="radio" name="priority" checked={priority === 'low'} onChange={() => setPriority('low')} /> Low</label>
        </fieldset>`);

if (alternateApp === referenceApp || !alternateApp.includes('Priority filter')) throw new Error('edit-18 alternate mutation did not apply');

const brokenApp = referenceApp.replace(
  'onChange={event => setPriority(event.target.value)}',
  "onChange={event => setPriority(event.target.value === 'all' ? 'high' : event.target.value)}",
);
if (brokenApp === referenceApp) throw new Error('edit-18 broken mutation did not apply');

export const edit18Reference = { 'src/App.tsx': referenceApp };
export const edit18ReferenceAlt = { 'src/App.tsx': alternateApp };
export const edit18Broken = { 'src/App.tsx': brokenApp };

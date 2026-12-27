import type { FixtureDefinition } from '../fixture-factory';
import { patch } from './patch';

const app = `import { useState } from 'react';
import type { FormEvent } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialAssignments, shifts } from './data';
import type { Assignment } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [assignments, setAssignments] = usePersistentState<Assignment[]>('eval-edit-23-assignments', initialAssignments);
  const [volunteer, setVolunteer] = useState('');
  const [shiftId, setShiftId] = useState(shifts[0].id);
  const [message, setMessage] = useState('');

  function assign(event: FormEvent) {
    event.preventDefault();
    const name = volunteer.trim();
    const shift = shifts.find(item => item.id === shiftId);
    if (!name || !shift) {
      setMessage('Enter a volunteer name.');
      return;
    }
    if (assignments.filter(item => item.shiftId === shift.id).length >= shift.capacity) {
      setMessage(shift.name + ' is already full.');
      return;
    }
    setAssignments([...assignments, { volunteer: name, shiftId: shift.id }]);
    setVolunteer('');
    setMessage(name + ' joined ' + shift.name + '.');
  }

  return (
    <main className="app">
      <AppHeader title="Volunteer shifts" />
      <form className="panel" onSubmit={assign}>
        <h2>Add a volunteer</h2>
        <div className="row">
          <div className="field">
            <label htmlFor="volunteer">Volunteer name</label>
            <input id="volunteer" value={volunteer} onChange={event => setVolunteer(event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="shift">Shift</label>
            <select id="shift" value={shiftId} onChange={event => setShiftId(event.target.value)}>
              {shifts.map(shift => <option key={shift.id} value={shift.id}>{shift.name}</option>)}
            </select>
          </div>
          <button type="submit">Add to shift</button>
        </div>
      </form>
      <StatusMessage>{message}</StatusMessage>
      {shifts.map(shift => {
        const people = assignments.filter(item => item.shiftId === shift.id);
        return (
          <section key={shift.id} className="panel" aria-label={shift.name + ' shift'}>
            <h2>{shift.name}</h2>
            <p>Available places: {shift.capacity - people.length}</p>
            <ul className="list">
              {people.map(person => (
                <li key={person.volunteer}>
                  <span>{person.volunteer}</span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
`;

const cancelState = `  const [message, setMessage] = useState('');
  const [pending, setPending] = useState<Assignment | null>(null);

  function cancelShift(target: Assignment) {
    setAssignments(assignments.filter(item => !(item.shiftId === target.shiftId && item.volunteer === target.volunteer)));
    setPending(null);
    setMessage(target.volunteer + ' was removed from the shift.');
  }
`;

const reference = patch(app,
  [`  const [message, setMessage] = useState('');\n`, cancelState],
  [`                  <span>{person.volunteer}</span>\n`, `                  <span>{person.volunteer}</span>{' '}
                  <button type="button" className="secondary" onClick={() => setPending(person)}>Cancel shift for {person.volunteer}</button>\n`],
  [`        );
      })}
    </main>`, `        );
      })}
      {pending && (
        <div role="dialog" aria-modal="true" aria-label="Cancel shift" className="panel">
          <p>Cancel the shift for {pending.volunteer}?</p>
          <button type="button" onClick={() => cancelShift(pending)}>Yes, cancel shift</button>{' '}
          <button type="button" className="secondary" onClick={() => setPending(null)}>Keep shift</button>
        </div>
      )}
    </main>`]);

const alternate = patch(app,
  [`  const [message, setMessage] = useState('');\n`, cancelState],
  [`                  <span>{person.volunteer}</span>\n`, `                  <span>{person.volunteer}</span>{' '}
                  {pending?.volunteer === person.volunteer && pending.shiftId === person.shiftId
                    ? <span role="group" aria-label="Are you sure?">Are you sure?{' '}
                        <button type="button" onClick={() => cancelShift(person)}>Confirm</button>{' '}
                        <button type="button" className="secondary" onClick={() => setPending(null)}>Cancel</button>
                      </span>
                    : <button type="button" className="secondary" onClick={() => setPending(person)}>Remove</button>}\n`]);

const definition: FixtureDefinition = {
  id: 'edit-23', kind: 'edit', locale: 'en', title: 'Volunteer cancellation', baselineId: 'B-volunteers',
  types: `export type Shift = { id: string; name: string; capacity: number };\nexport type Assignment = { volunteer: string; shiftId: string };\n`,
  data: `import type { Assignment, Shift } from './types';

export const shifts: Shift[] = [
  { id: 'morning', name: 'Morning', capacity: 2 },
  { id: 'evening', name: 'Evening', capacity: 3 },
];
export const initialAssignments: Assignment[] = [
  { volunteer: 'A', shiftId: 'morning' },
  { volunteer: 'B', shiftId: 'morning' },
  { volunteer: 'C', shiftId: 'evening' },
];
`,
  app,
  reference: { 'src/App.tsx': reference },
  referenceAlt: { 'src/App.tsx': alternate },
  broken: { 'src/App.tsx': patch(reference, [
    `setAssignments([...assignments, { volunteer: name, shiftId: shift.id }]);`,
    `setAssignments([...assignments.filter(item => item.shiftId !== shift.id), { volunteer: name, shiftId: shift.id }]);`]) },
  expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
  expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
};

export default definition;

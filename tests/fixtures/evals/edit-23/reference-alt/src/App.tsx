import { useState } from 'react';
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
  const [pending, setPending] = useState<Assignment | null>(null);

  function cancelShift(target: Assignment) {
    setAssignments(assignments.filter(item => !(item.shiftId === target.shiftId && item.volunteer === target.volunteer)));
    setPending(null);
    setMessage(target.volunteer + ' was removed from the shift.');
  }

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
                  <span>{person.volunteer}</span>{' '}
                  {pending?.volunteer === person.volunteer && pending.shiftId === person.shiftId
                    ? <span role="group" aria-label="Are you sure?">Are you sure?{' '}
                        <button type="button" onClick={() => cancelShift(person)}>Confirm</button>{' '}
                        <button type="button" className="secondary" onClick={() => setPending(null)}>Cancel</button>
                      </span>
                    : <button type="button" className="secondary" onClick={() => setPending(person)}>Remove</button>}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}

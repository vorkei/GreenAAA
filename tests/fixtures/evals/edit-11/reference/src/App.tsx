import { useState } from 'react';
import type { FormEvent } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialCourse, initialRegistrations } from './data';
import type { Registration } from './types';
import { usePersistentState } from './usePersistentState';

const ERRORS = ['Zadej jméno.', 'Toto jméno je již přihlášené.', 'Kurz je plný.'];

function remainingText(remaining: number): string {
  if (remaining === 1) return 'Zbývá 1 místo';
  if (remaining >= 2 && remaining <= 4) return 'Zbývají ' + remaining + ' místa';
  return 'Zbývá ' + remaining + ' míst';
}

export function App() {
  const [registrations, setRegistrations] = usePersistentState<Registration[]>('eval-edit-11-registrations', initialRegistrations);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const remaining = Math.max(0, initialCourse.capacity - registrations.length);

  function addRegistration(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed === '') {
      setMessage('Zadej jméno.');
      return;
    }
    if (registrations.some(item => item.name === trimmed)) {
      setMessage('Toto jméno je již přihlášené.');
      return;
    }
    if (registrations.length >= initialCourse.capacity) {
      setMessage('Kurz je plný.');
      return;
    }
    setRegistrations([...registrations, { name: trimmed }]);
    setMessage('Přihláška ' + trimmed + ' byla přidána.');
    setName('');
  }

  function cancelRegistration(target: string) {
    setRegistrations(registrations.filter(item => item.name !== target));
    setMessage('Přihláška ' + target + ' byla zrušena.');
  }

  return (
    <main className="app">
      <AppHeader title="Kapacita kurzu" />
      <section className="panel" aria-labelledby="course-title">
        <h2 id="course-title">{initialCourse.name}</h2>
        <p>Kapacita: {initialCourse.capacity}</p>
        <p role="status">{remainingText(remaining)}</p>
        <ul className="list">
          {registrations.map(item => (
            <li key={item.name}>
              <p>{item.name}</p>
              <button className="secondary" type="button" onClick={() => cancelRegistration(item.name)}>Zrušit přihlášku</button>
            </li>
          ))}
        </ul>
      </section>
      <form className="panel" onSubmit={addRegistration}>
        <h2>Nová přihláška</h2>
        <div className="row">
          <div className="field">
            <label htmlFor="registration-name">Jméno</label>
            <input id="registration-name" value={name} onChange={event => setName(event.target.value)} />
          </div>
          <button type="submit">Přihlásit</button>
        </div>
        <StatusMessage error={ERRORS.includes(message)}>{message}</StatusMessage>
      </form>
    </main>
  );
}

const referenceApp = `import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { initialClients } from './data';
import type { Client } from './types';
import { usePersistentState } from './usePersistentState';

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase();
}

export function App() {
  const [clients, setClients] = usePersistentState<Client[]>('eval-edit-5-clients', initialClients);
  const [query, setQuery] = useState('');

  function updateNote(id: string, note: string) {
    setClients(clients.map(client => client.id === id ? { ...client, note } : client));
  }

  const visible = clients.filter(client => normalize(client.name).includes(normalize(query)));

  return (
    <main className="app">
      <AppHeader title="Kartotéka klientov" />
      <section className="panel" aria-labelledby="clients-title">
        <h2 id="clients-title">Klienti</h2>
        <div className="field">
          <label htmlFor="client-search">Hľadať podľa mena</label>
          <input id="client-search" type="text" value={query} onChange={event => setQuery(event.target.value)} />
        </div>
        <ul className="list">
          {visible.map(client => (
            <li key={client.id}>
              <h3>{client.name}</h3>
              <div className="field">
                <label htmlFor={'note-' + client.id}>Poznámka</label>
                <input id={'note-' + client.id} value={client.note} onChange={event => updateNote(client.id, event.target.value)} />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
`;

const alternateApp = `import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { initialClients } from './data';
import type { Client } from './types';
import { usePersistentState } from './usePersistentState';

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase();
}

export function App() {
  const [clients, setClients] = usePersistentState<Client[]>('eval-edit-5-clients', initialClients);
  const [filter, setFilter] = useState('');

  function updateNote(id: string, note: string) {
    setClients(clients.map(client => client.id === id ? { ...client, note } : client));
  }

  const visible = clients.filter(client => normalize(client.name).includes(normalize(filter)));

  return (
    <main className="app">
      <AppHeader title="Zoznam klientov" />
      <section className="panel" aria-label="Klientske karty">
        <div className="field">
          <label htmlFor="client-filter">Filter klientov</label>
          <input id="client-filter" type="search" value={filter} onChange={event => setFilter(event.target.value)} />
        </div>
        <div className="list">
          {visible.map(client => (
            <article key={client.id} className="panel">
              <h3>{client.name}</h3>
              <div className="field">
                <label htmlFor={'note-alt-' + client.id}>Poznámka</label>
                <textarea id={'note-alt-' + client.id} value={client.note} onChange={event => updateNote(client.id, event.target.value)} />
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
`;

const brokenApp = referenceApp
  .replace("import { usePersistentState } from './usePersistentState';\n", '')
  .replace("usePersistentState<Client[]>('eval-edit-5-clients', initialClients)", 'useState<Client[]>(initialClients)');
if (brokenApp.includes('usePersistentState')) throw new Error('edit-5 broken mutation did not apply');

export const edit5Reference = { 'src/App.tsx': referenceApp };
export const edit5ReferenceAlt = { 'src/App.tsx': alternateApp };
export const edit5Broken = { 'src/App.tsx': brokenApp };

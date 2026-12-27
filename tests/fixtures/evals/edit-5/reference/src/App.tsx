import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { initialClients } from './data';
import type { Client } from './types';
import { usePersistentState } from './usePersistentState';

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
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

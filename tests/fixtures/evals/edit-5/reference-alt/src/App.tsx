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

import { AppHeader } from './components/AppHeader';
import { initialClients } from './data';
import type { Client } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [clients, setClients] = usePersistentState<Client[]>('eval-edit-5-clients', initialClients);

  function updateNote(id: string, note: string) {
    setClients(clients.map(client => client.id === id ? { ...client, note } : client));
  }

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Kartotéka klientov" />
      <section className="panel" aria-labelledby="clients-title">
        <h2 id="clients-title">Klienti</h2>
        <ul className="list">
          {clients.map(client => (
            <li key={client.id} data-testid={'client-' + client.id}>
              <h3>{client.name}</h3>
              <div className="field">
                <label htmlFor={'note-' + client.id}>Poznámka</label>
                <input
                  id={'note-' + client.id}
                  data-testid={'note-' + client.id}
                  value={client.note}
                  onChange={event => updateNote(client.id, event.target.value)}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

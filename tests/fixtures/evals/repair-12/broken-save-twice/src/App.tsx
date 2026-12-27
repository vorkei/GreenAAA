import { useRef, useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { ClientDialog } from './components/ClientDialog';
import { initialClients } from './data';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [clients, setClients] = usePersistentState<string[]>('eval-repair-12-clients', initialClients);
  const [adding, setAdding] = useState(false);

  const opener = useRef<HTMLButtonElement>(null);

  function close(name?: string) {
    if (name) setClients([...clients, name, name]);
    setAdding(false);
    opener.current?.focus();
  }

  return (
    <main className="app">
      <AppHeader title="Clients">
        <a href="#list">Skip to list</a>
        <button type="button" ref={opener} onClick={() => setAdding(true)}>Add client</button>
      </AppHeader>
      {adding && <ClientDialog onClose={() => close()} onSave={close} />}
      <ul id="list" className="list">
        {clients.map((client, index) => <li key={index}>{client}</li>)}
      </ul>
    </main>
  );
}

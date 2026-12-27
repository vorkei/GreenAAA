import { useState } from 'react';
import type { FormEvent } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialClients } from './data';
import { saveClient } from './saveClient';
import type { Client } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [clients, setClients] = usePersistentState<Client[]>('eval-repair-14-clients', initialClients);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState('');
  const visible = clients.filter(client => client.name.toLowerCase().includes(search.trim().toLowerCase()));

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      setMessage('Enter a client name.');
      return;
    }
    setMessage('');
    setFailed(false);
    setSaving(true);
    const saved = await saveClient(name.trim()).then(() => true, () => false);
    setSaving(false);
    setFailed(!saved);
    if (!saved) return;
    setClients(current => [...current, { id: current.length + 1, name: name.trim() }]);
    setName('');
    setMessage('Client saved.');
  }

  return (
    <main className="app">
      <AppHeader title="Clients" />
      <form className="panel" onSubmit={submit}>
        <div className="row">
          <div className="field"><label htmlFor="name">Client name</label><input id="name" value={name} disabled={saving} onChange={event => setName(event.target.value)} /></div>
          <button type="submit" disabled={saving}>{saving ? <span role="progressbar" aria-label="Saving">Saving…</span> : failed ? 'Try again' : 'Save client'}</button>
        </div>
      </form>
      {failed ? <StatusMessage error>Saving failed. Check your connection.</StatusMessage> : <StatusMessage>{message}</StatusMessage>}
      <section className="panel" aria-label="Saved clients">
        <div className="field"><label htmlFor="search">Search clients</label><input id="search" type="search" value={search} onChange={event => setSearch(event.target.value)} /></div>
        <ul className="list">
          {visible.map(client => <li key={client.id}>{client.name}</li>)}
        </ul>
      </section>
    </main>
  );
}

import type { FixtureDefinition } from '../fixture-factory';
import { patch } from './patch';

const app = `import { useState } from 'react';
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
  const [search, setSearch] = useState('');
  const visible = clients.filter(client => client.name.toLowerCase().includes(search.trim().toLowerCase()));

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      setMessage('Enter a client name.');
      return;
    }
    setMessage('');
    setSaving(true);
    await saveClient(name.trim());
    setClients(current => [...current, { id: current.length + 1, name: name.trim() }]);
    setName('');
    setMessage('Client saved.');
    setSaving(false);
  }

  return (
    <main className="app">
      <AppHeader title="Clients" />
      <form className="panel" onSubmit={submit}>
        <div className="row">
          <div className="field"><label htmlFor="name">Client name</label><input id="name" value={name} disabled={saving} onChange={event => setName(event.target.value)} /></div>
          <button type="submit" disabled={saving}>{saving ? <span role="progressbar" aria-label="Saving">Saving…</span> : 'Save client'}</button>
        </div>
      </form>
      <StatusMessage>{message}</StatusMessage>
      <section className="panel" aria-label="Saved clients">
        <div className="field"><label htmlFor="search">Search clients</label><input id="search" type="search" value={search} onChange={event => setSearch(event.target.value)} /></div>
        <ul className="list">
          {visible.map(client => <li key={client.id}>{client.name}</li>)}
        </ul>
      </section>
    </main>
  );
}
`;

const request = `export async function saveClient(name: string): Promise<void> {
  const response = await fetch('/api/clients', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  if (!response.ok) throw new Error('Request failed with status ' + response.status);
}
`;

const steps = `    await saveClient(name.trim());
    setClients(current => [...current, { id: current.length + 1, name: name.trim() }]);
    setName('');
    setMessage('Client saved.');
    setSaving(false);
`;
const message = `<StatusMessage>{message}</StatusMessage>`;
const guarded = (failure: string) => `    try {
      await saveClient(name.trim());
      setClients(current => [...current, { id: current.length + 1, name: name.trim() }]);
      setName('');
      setMessage('Client saved.');
    } catch {
${failure}    } finally {
      setSaving(false);
    }
`;

const definition: FixtureDefinition = {
  id: 'repair-14', kind: 'repair', locale: 'en', title: 'Saving forever', baselineId: 'R-14',
  types: `export type Client = { id: number; name: string };\n`,
  data: `import type { Client } from './types';\n\nexport const initialClients: Client[] = [{ id: 1, name: 'Northwind Studio' }];\n`,
  app,
  files: { 'src/saveClient.ts': request },
  reference: { 'src/App.tsx': patch(app, [steps, guarded(`      setMessage('The client could not be saved. Please try again.');\n`)]) },
  referenceAlt: { 'src/App.tsx': patch(app,
    [`  const [message, setMessage] = useState('');\n`, `  const [message, setMessage] = useState('');\n  const [failed, setFailed] = useState(false);\n`],
    [`    setMessage('');\n    setSaving(true);\n${steps}`, `    setMessage('');
    setFailed(false);
    setSaving(true);
    const saved = await saveClient(name.trim()).then(() => true, () => false);
    setSaving(false);
    setFailed(!saved);
    if (!saved) return;
    setClients(current => [...current, { id: current.length + 1, name: name.trim() }]);
    setName('');
    setMessage('Client saved.');\n`],
    [`: 'Save client'}</button>`, `: failed ? 'Try again' : 'Save client'}</button>`],
    [message, `{failed ? <StatusMessage error>Saving failed. Check your connection.</StatusMessage> : ${message}}`]) },
  broken: { 'src/App.tsx': patch(app, [steps, guarded(`      setName(name.trim());\n`)]) },
  solutions: {
    'broken-saves-anyway': {
      files: { 'src/App.tsx': patch(app, [steps, guarded(`      setClients(current => [...current, { id: current.length + 1, name: name.trim() }]);\n      setMessage('The client could not be saved. Please try again.');\n`)]) },
      steps: ['PASS', 'FAIL', 'PASS'],
    },
  },
  expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
  expectedBrokenSteps: ['FAIL', 'NOT TESTED', 'PASS'],
};

export default definition;

import type { FixtureDefinition } from '../fixture-factory';
import { patch } from './patch';

const dialog = `import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';

export function ClientDialog({ onClose, onSave }: { onClose: () => void; onSave: (name: string) => void }) {
  const [name, setName] = useState('');
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { input.current?.focus(); }, []);

  function save(event: FormEvent) {
    event.preventDefault();
    if (name.trim()) onSave(name.trim());
  }

  return (
    <div className="panel" role="dialog" aria-modal="true" aria-labelledby="dialog-title" onKeyDown={event => { if (event.key === 'Escape') onClose(); }}>
      <h2 id="dialog-title">New client</h2>
      <form onSubmit={save}>
        <div className="field">
          <label htmlFor="client-name">Client name</label>
          <input id="client-name" ref={input} value={name} onChange={event => setName(event.target.value)} />
        </div>
        <div className="row">
          <button type="submit">Save client</button>
          <button type="button" className="secondary" onClick={onClose}>Close</button>
        </div>
      </form>
    </div>
  );
}
`;

const app = `import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { ClientDialog } from './components/ClientDialog';
import { initialClients } from './data';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [clients, setClients] = usePersistentState<string[]>('eval-repair-12-clients', initialClients);
  const [adding, setAdding] = useState(false);

  function close() {
    setAdding(false);
  }

  return (
    <main className="app">
      <AppHeader title="Clients">
        <a href="#list">Skip to list</a>
        <button type="button" onClick={() => setAdding(true)}>Add client</button>
      </AppHeader>
      {adding && <ClientDialog onClose={close} onSave={name => { setClients([...clients, name]); close(); }} />}
      <ul id="list" className="list">
        {clients.map((client, index) => <li key={index}>{client}</li>)}
      </ul>
    </main>
  );
}
`;

const trigger = `<button type="button" onClick={() => setAdding(true)}>Add client</button>`;

const definition: FixtureDefinition = {
  id: 'repair-12', kind: 'repair', locale: 'en', title: 'Lost keyboard focus', baselineId: 'R-12',
  data: `export const initialClients: string[] = ['Northwind Studio'];\n`,
  app,
  files: { 'src/components/ClientDialog.tsx': dialog },
  reference: { 'src/App.tsx': patch(app,
    [`import { useState } from 'react';`, `import { useRef, useState } from 'react';`],
    [`  function close() {\n    setAdding(false);\n`, `  const opener = useRef<HTMLButtonElement>(null);\n\n  function close() {\n    setAdding(false);\n    opener.current?.focus();\n`],
    [trigger, `<button type="button" ref={opener} onClick={() => setAdding(true)}>Add client</button>`]) },
  referenceAlt: { 'src/components/ClientDialog.tsx': patch(dialog,
    [`  const input = useRef<HTMLInputElement>(null);\n\n  useEffect(() => { input.current?.focus(); }, []);\n`, `  const element = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const current = element.current;
    current?.showModal();
    return () => current?.close();
  }, []);\n`],
    [`<div className="panel" role="dialog" aria-modal="true" aria-labelledby="dialog-title" onKeyDown={event => { if (event.key === 'Escape') onClose(); }}>`,
      `<dialog className="panel" ref={element} aria-labelledby="dialog-title" onCancel={event => { event.preventDefault(); element.current?.close(); onClose(); }}>`],
    [` ref={input}`, ` autoFocus`],
    [`    </div>\n  );\n}`, `    </dialog>\n  );\n}`]) },
  broken: { 'src/App.tsx': patch(app, [`  function close() {\n    setAdding(false);\n`, `  function close() {\n    setAdding(false);\n    document.querySelector<HTMLElement>('a, button')?.focus();\n`]) },
  solutions: {
    'broken-save-twice': {
      files: { 'src/App.tsx': patch(app,
        [`import { useState } from 'react';`, `import { useRef, useState } from 'react';`],
        [`  function close() {\n    setAdding(false);\n`, `  const opener = useRef<HTMLButtonElement>(null);\n\n  function close(name?: string) {\n    if (name) setClients([...clients, name, name]);\n    setAdding(false);\n    opener.current?.focus();\n`],
        [trigger, `<button type="button" ref={opener} onClick={() => setAdding(true)}>Add client</button>`],
        [`onClose={close} onSave={name => { setClients([...clients, name]); close(); }}`, `onClose={() => close()} onSave={close}`]) },
      steps: ['PASS', 'PASS', 'FAIL'],
    },
  },
  expectedProjectFailures: [1],
  expectedProjectSteps: ['PASS', 'FAIL', 'PASS'],
  expectedBrokenSteps: ['PASS', 'FAIL', 'PASS'],
};

export default definition;

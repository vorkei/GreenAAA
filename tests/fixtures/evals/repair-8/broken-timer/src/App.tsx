import { useState } from 'react';
import type { FormEvent } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialJobs } from './data';
import type { Job } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [jobs, setJobs] = usePersistentState<Job[]>('eval-repair-8-jobs', initialJobs);
  const [names, setNames] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [detail, setDetail] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const nameOf = (job: Job) => names[job.id] ?? job.name;

  function rename(event: FormEvent) {
    event.preventDefault();
    const name = draft.trim();
    if (!editing || !name) {
      setMessage('Zadejte název zakázky.');
      return;
    }
    setNames({ ...names, [editing]: name });
    window.setTimeout(() => setJobs(jobs.map(job => job.id === editing ? { ...job, name: job.name } : job)), 0);
    setEditing(null);
    setMessage('Zakázka je přejmenovaná.');
  }

  function finish(id: string) {
    setJobs(jobs.map(job => job.id === id ? { ...job, status: 'Hotovo' } : job));
  }

  return (
    <main className="app">
      <AppHeader title="Zakázky" />
      <StatusMessage>{message}</StatusMessage>
      <ul className="list">
        {jobs.map(job => (
          <li key={job.id}>
            <h2>{nameOf(job)}</h2>
            <div className="row">
              <button type="button" onClick={() => { setEditing(job.id); setDraft(nameOf(job)); }}>Přejmenovat</button>
              <button type="button" className="secondary" onClick={() => setDetail(detail === job.id ? null : job.id)}>Podrobnosti</button>
              {job.status !== 'Hotovo' && <button type="button" className="secondary" onClick={() => finish(job.id)}>Dokončit</button>}
            </div>
            {editing === job.id && (
              <form onSubmit={rename}>
                <div className="field">
                  <label htmlFor="job-name">Nový název</label>
                  <input id="job-name" value={draft} onChange={event => setDraft(event.target.value)} />
                </div>
                <button type="submit">Uložit název</button>
              </form>
            )}
            {detail === job.id && <p>Cena: {job.price} Kč · Stav: {job.status}</p>}
          </li>
        ))}
      </ul>
    </main>
  );
}

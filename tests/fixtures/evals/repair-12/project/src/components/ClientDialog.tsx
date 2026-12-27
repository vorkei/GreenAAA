import { useEffect, useRef, useState } from 'react';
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

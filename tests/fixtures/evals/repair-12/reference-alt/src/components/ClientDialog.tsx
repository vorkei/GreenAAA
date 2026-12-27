import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';

export function ClientDialog({ onClose, onSave }: { onClose: () => void; onSave: (name: string) => void }) {
  const [name, setName] = useState('');
  const element = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const current = element.current;
    current?.showModal();
    return () => current?.close();
  }, []);

  function save(event: FormEvent) {
    event.preventDefault();
    if (name.trim()) onSave(name.trim());
  }

  return (
    <dialog className="panel" ref={element} aria-labelledby="dialog-title" onCancel={event => { event.preventDefault(); element.current?.close(); onClose(); }}>
      <h2 id="dialog-title">New client</h2>
      <form onSubmit={save}>
        <div className="field">
          <label htmlFor="client-name">Client name</label>
          <input id="client-name" autoFocus value={name} onChange={event => setName(event.target.value)} />
        </div>
        <div className="row">
          <button type="submit">Save client</button>
          <button type="button" className="secondary" onClick={onClose}>Close</button>
        </div>
      </form>
    </dialog>
  );
}

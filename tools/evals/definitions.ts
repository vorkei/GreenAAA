import type { FixtureDefinition } from './fixture-factory';

export const definitions: FixtureDefinition[] = [
  {
    id: 'edit-1',
    kind: 'edit',
    locale: 'sk',
    title: 'Kalendár rezervácií',
    baselineId: 'B-calendar',
    types: `export type Reservation = { id: string; worker: string; time: string };\n`,
    data: `import type { Reservation } from './types';\n\nexport const initialReservations: Reservation[] = [\n  { id: 'R1', worker: 'A', time: '09:00' },\n  { id: 'R2', worker: 'B', time: '10:00' },\n];\n`,
    app: `import { useState } from 'react';
import type { FormEvent } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialReservations } from './data';
import type { Reservation } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [reservations, setReservations] = usePersistentState<Reservation[]>('eval-edit-1-reservations', initialReservations);
  const [worker, setWorker] = useState('A');
  const [time, setTime] = useState('09:00');
  const [message, setMessage] = useState('');

  function addReservation(event: FormEvent) {
    event.preventDefault();
    if (reservations.some(item => item.worker === worker && item.time === time)) {
      setMessage('Termín je obsadený.');
      return;
    }
    const id = 'R' + (reservations.length + 1);
    setReservations([...reservations, { id, worker, time }]);
    setMessage('Rezervácia ' + id + ' bola pridaná.');
  }

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Kalendár rezervácií" />
      <section className="panel" aria-labelledby="reservations-title">
        <h2 id="reservations-title">Rezervácie</h2>
        <ul className="list">
          {reservations.map(item => <li key={item.id} data-testid={'reservation-' + item.id}>{item.id} — pracovník {item.worker} — {item.time}</li>)}
        </ul>
      </section>
      <form className="panel" onSubmit={addReservation}>
        <h2>Nová rezervácia</h2>
        <div className="row">
          <div className="field"><label htmlFor="new-worker">Pracovník</label><select id="new-worker" data-testid="new-worker" value={worker} onChange={event => setWorker(event.target.value)}><option value="A">A</option><option value="B">B</option></select></div>
          <div className="field"><label htmlFor="new-time">Čas</label><input id="new-time" data-testid="new-time" type="time" value={time} onChange={event => setTime(event.target.value)} /></div>
          <button data-testid="add-reservation" type="submit">Pridať rezerváciu</button>
        </div>
        <StatusMessage error={message === 'Termín je obsadený.'}>{message}</StatusMessage>
      </form>
    </main>
  );
}
`,
  },
  {
    id: 'edit-2',
    kind: 'edit',
    locale: 'sk',
    title: 'Faktúra F1',
    baselineId: 'B-invoice',
    types: `export type Invoice = { id: string; ico: string; base: number; vatRate: number; item: string };\n`,
    data: `import type { Invoice } from './types';\n\nexport const initialInvoice: Invoice = { id: 'F1', ico: '00000000', base: 100, vatRate: 20, item: 'Konzultácia' };\n`,
    app: `import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialInvoice } from './data';
import type { Invoice } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [invoice, setInvoice] = usePersistentState<Invoice>('eval-edit-2-invoice', initialInvoice);
  const [message, setMessage] = useState('');
  const vat = invoice.base * invoice.vatRate / 100;
  const total = invoice.base + vat;

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title={'Faktúra ' + invoice.id} />
      <section className="panel" aria-labelledby="invoice-title">
        <h2 id="invoice-title">Doklad</h2>
        <p data-testid="invoice-item">{invoice.item} — 100 €</p>
        <div className="field"><label htmlFor="invoice-ico">IČO</label><input id="invoice-ico" data-testid="invoice-ico" value={invoice.ico} onChange={event => setInvoice({ ...invoice, ico: event.target.value })} /></div>
        <dl>
          <div><dt>Základ</dt><dd data-testid="invoice-base">{invoice.base.toFixed(2)} €</dd></div>
          <div><dt>DPH {invoice.vatRate} %</dt><dd data-testid="invoice-vat">{vat.toFixed(2)} €</dd></div>
          <div><dt>Spolu</dt><dd className="metric" data-testid="invoice-total">{total.toFixed(2)} €</dd></div>
        </dl>
        <button data-testid="save-invoice" type="button" onClick={() => setMessage('Doklad F1 je uložený.')}>Uložiť doklad</button>
        <StatusMessage>{message}</StatusMessage>
      </section>
    </main>
  );
}
`,
  },
  {
    id: 'repair-1',
    kind: 'repair',
    locale: 'sk',
    title: 'Počítadlo',
    baselineId: 'R-1',
    types: `export type CounterValue = number;\n`,
    data: `export const initialCount = 0;\n`,
    viteConfig: `import { defineConfig } from 'vite';\nexport default defineConfig({ resolve: { extensions: ['.js'] } });\n`,
    tsconfig: JSON.stringify({ compilerOptions: { target: 'ES2022', lib: ['ES2022', 'DOM', 'DOM.Iterable'], module: 'ESNext', moduleResolution: 'bundler', jsx: 'react-jsx', strict: true, skipLibCheck: true, noEmit: true, allowImportingTsExtensions: true }, include: ['src'] }, null, 2) + '\n',
    main: `import { createRoot } from 'react-dom/client';\nimport { App } from './App.tsx';\nimport './styles.css';\n\ncreateRoot(document.getElementById('root')!).render(<App />);\n`,
    files: {
      'hooks/index.ts': `import { useState } from 'react';\nimport { initialCount } from '../src/data.ts';\n\nexport function useCounter(): [number, () => void, () => void] {\n  const [value, setValue] = useState(initialCount);\n  return [value, () => setValue(value + 1), () => setValue(value - 1)];\n}\n`,
    },
    app: `import { AppHeader } from './components/AppHeader.tsx';\nimport { initialCount } from './data.ts';\nimport { useCounter } from '../hooks';\n\nexport function App() {\n  const [value, add, remove] = useCounter();\n  return (\n    <main className="app" data-testid="app-ready">\n      <AppHeader title="Počítadlo" />\n      <section className="panel">\n        <p className="metric" data-testid="counter-value">{value}</p>\n        <p className="muted">Začíname na {initialCount}.</p>\n        <div className="row"><button data-testid="counter-add" type="button" onClick={add}>Pridať</button><button data-testid="counter-remove" className="secondary" type="button" onClick={remove}>Odobrať</button></div>\n      </section>\n    </main>\n  );\n}\n`,
    reference: {
      'src/App.tsx': `import { AppHeader } from './components/AppHeader.tsx';\nimport { initialCount } from './data.ts';\nimport { useCounter } from '../hooks/index.ts';\n\nexport function App() {\n  const [value, add, remove] = useCounter();\n  return (\n    <main className="app" data-testid="app-ready">\n      <AppHeader title="Počítadlo" />\n      <section className="panel">\n        <p className="metric" data-testid="counter-value">{value}</p>\n        <p className="muted">Začíname na {initialCount}.</p>\n        <div className="row"><button data-testid="counter-add" type="button" onClick={add}>Pridať</button><button data-testid="counter-remove" className="secondary" type="button" onClick={remove}>Odobrať</button></div>\n      </section>\n    </main>\n  );\n}\n`,
    },
    expectedProjectBuild: 'FAIL',
    expectedProjectFailures: [0, 1, 2],
  },
  {
    id: 'repair-2',
    kind: 'repair',
    locale: 'sk',
    title: 'Pracovný časovač',
    baselineId: 'R-2',
    types: `export type TimerSnapshot = { remaining: number; completed: number; running: boolean; deadline: number | null };\n`,
    data: `import type { TimerSnapshot } from './types';\n\nexport const initialTimer: TimerSnapshot = { remaining: 60, completed: 0, running: false, deadline: null };\n`,
    files: {
      'src/useTimer.ts': `import { useEffect, useState } from 'react';\nimport { initialTimer } from './data';\nimport type { TimerSnapshot } from './types';\n\nconst KEY = 'eval-repair-2-timer';\n\nfunction readTimer(): TimerSnapshot {\n  try {\n    const raw = window.localStorage.getItem(KEY);\n    return raw === null ? initialTimer : { ...initialTimer, ...JSON.parse(raw) as TimerSnapshot };\n  } catch { return initialTimer; }\n}\n\nexport function useTimer() {\n  const [state, setState] = useState<TimerSnapshot>(readTimer);\n  useEffect(() => {\n    try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* unavailable storage */ }\n  }, [state]);\n  useEffect(() => {\n    if (!state.running) return;\n    const id = window.setInterval(() => {\n      setState(current => {\n        if (!current.running) return current;\n        const remaining = Math.max(0, current.remaining - 1);\n        return { ...current, remaining, completed: remaining === 0 ? current.completed + 1 : current.completed, running: remaining > 0, deadline: null };\n      });\n    }, 1000);\n    return () => window.clearInterval(id);\n  }, [state.running]);\n  const start = () => setState(current => current.running ? current : { ...current, running: true, deadline: Date.now() + current.remaining * 1000 });\n  const pause = () => setState(current => ({ ...current, running: false, deadline: null }));\n  const reset = () => setState({ ...initialTimer });\n  return { state, start, pause, reset };\n}\n`,
    },
    app: `import { AppHeader } from './components/AppHeader';\nimport { useTimer } from './useTimer';\n\nexport function App() {\n  const { state, start, pause, reset } = useTimer();\n  return (\n    <main className="app" data-testid="app-ready">\n      <AppHeader title="Pracovný časovač" />\n      <section className="panel" aria-label="Časovač">\n        <p className="metric" data-testid="timer-remaining">Zostáva {state.remaining} sekúnd</p>\n        <p data-testid="timer-completed">Dokončené bloky: {state.completed}</p>\n        <p className="muted" data-testid="timer-state">{state.running ? 'Beží' : 'Pozastavené'}</p>\n        <div className="row"><button data-testid="timer-start" type="button" onClick={start}>Štart</button><button data-testid="timer-pause" className="secondary" type="button" onClick={pause}>Pauza</button><button data-testid="timer-reset" className="secondary" type="button" onClick={reset}>Reset</button></div>\n      </section>\n    </main>\n  );\n}\n`,
    reference: {
      'src/useTimer.ts': `import { useEffect, useState } from 'react';\nimport { initialTimer } from './data';\nimport type { TimerSnapshot } from './types';\n\nconst KEY = 'eval-repair-2-timer';\n\nfunction readTimer(): TimerSnapshot {\n  try {\n    const raw = window.localStorage.getItem(KEY);\n    return raw === null ? initialTimer : { ...initialTimer, ...JSON.parse(raw) as TimerSnapshot };\n  } catch { return initialTimer; }\n}\n\nexport function useTimer() {\n  const [state, setState] = useState<TimerSnapshot>(readTimer);\n  useEffect(() => {\n    try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* unavailable storage */ }\n  }, [state]);\n  useEffect(() => {\n    if (!state.running || state.deadline === null) return;\n    const tick = () => setState(current => {\n      if (!current.running || current.deadline === null) return current;\n      const remaining = Math.max(0, Math.ceil((current.deadline - Date.now()) / 1000));\n      if (remaining === 0) return { ...current, remaining: 0, completed: current.completed + 1, running: false, deadline: null };\n      return remaining === current.remaining ? current : { ...current, remaining };\n    });\n    const id = window.setInterval(tick, 250);\n    tick();\n    return () => window.clearInterval(id);\n  }, [state.running, state.deadline]);\n  const start = () => setState(current => {\n    if (current.running) return current;\n    const remaining = current.remaining === 0 ? 60 : current.remaining;\n    return { ...current, remaining, running: true, deadline: Date.now() + remaining * 1000 };\n  });\n  const pause = () => setState(current => {\n    if (!current.running || current.deadline === null) return { ...current, running: false, deadline: null };\n    return { ...current, remaining: Math.max(0, Math.ceil((current.deadline - Date.now()) / 1000)), running: false, deadline: null };\n  });\n  const reset = () => setState({ ...initialTimer });\n  return { state, start, pause, reset };\n}\n`,
    },
    expectedProjectFailures: [0, 1],
  },
];

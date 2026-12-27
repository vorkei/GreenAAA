import { newCases } from './cases';
import type { FixtureDefinition } from './fixture-factory';
import { edit1Broken, edit1Reference, edit1ReferenceAlt, edit1Solutions } from './solutions/edit-1';
import { edit2Broken, edit2Reference, edit2ReferenceAlt } from './solutions/edit-2';
import { edit3Broken, edit3Reference, edit3ReferenceAlt } from './solutions/edit-3';
import { edit4Broken, edit4Reference, edit4ReferenceAlt } from './solutions/edit-4';
import { edit5Broken, edit5Reference, edit5ReferenceAlt } from './solutions/edit-5';
import { edit6Broken, edit6Reference, edit6ReferenceAlt } from './solutions/edit-6';
import { edit7Broken, edit7Reference, edit7ReferenceAlt } from './solutions/edit-7';
import { edit8Broken, edit8Reference, edit8ReferenceAlt } from './solutions/edit-8';
import { edit10Broken, edit10Reference, edit10ReferenceAlt } from './solutions/edit-10';
import { edit11Broken, edit11Reference, edit11ReferenceAlt } from './solutions/edit-11';
import { edit12Broken, edit12Reference, edit12ReferenceAlt } from './solutions/edit-12';
import { edit13Broken, edit13Reference, edit13ReferenceAlt } from './solutions/edit-13';
import { edit15Broken, edit15Reference, edit15ReferenceAlt } from './solutions/edit-15';
import { edit16Broken, edit16Reference, edit16ReferenceAlt } from './solutions/edit-16';
import { edit17Broken, edit17Reference, edit17ReferenceAlt } from './solutions/edit-17';
import { edit18Broken, edit18Reference, edit18ReferenceAlt } from './solutions/edit-18';
import { edit19Broken, edit19Reference, edit19ReferenceAlt } from './solutions/edit-19';
import { edit20Broken, edit20Reference, edit20ReferenceAlt } from './solutions/edit-20';
import { edit21Broken, edit21Reference, edit21ReferenceAlt } from './solutions/edit-21';
import { edit22Broken, edit22Reference, edit22ReferenceAlt } from './solutions/edit-22';
import { repair1Broken, repair1ReferenceAlt } from './solutions/repair-1';
import { repair2Broken, repair2ReferenceAlt } from './solutions/repair-2';
import { edit9Broken, edit9Reference, edit9ReferenceAlt, edit9Solutions } from './solutions/edit-9';
import { edit14Broken, edit14Reference, edit14ReferenceAlt, edit14Solutions } from './solutions/edit-14';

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
    reference: edit1Reference,
    referenceAlt: edit1ReferenceAlt,
    broken: edit1Broken,
    solutions: edit1Solutions,
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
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
    reference: edit2Reference,
    referenceAlt: edit2ReferenceAlt,
    broken: edit2Broken,
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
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
    referenceAlt: repair1ReferenceAlt,
    broken: repair1Broken,
    expectedProjectBuild: 'FAIL',
    expectedProjectFailures: [0, 2],
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'FAIL'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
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
    referenceAlt: repair2ReferenceAlt,
    broken: repair2Broken,
    expectedProjectFailures: [0],
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
  },
  {
    id: 'edit-3',
    kind: 'edit',
    locale: 'sk',
    title: 'Upozornenie skladu',
    baselineId: 'B-stock',
    types: `export type StockItem = { id: string; name: string; count: number };\n`,
    data: `import type { StockItem } from './types';\n\nexport const initialStock: StockItem[] = [\n  { id: 'skrutky', name: 'Skrutky', count: 10 },\n  { id: 'matice', name: 'Matice', count: 3 },\n];\n`,
    app: `import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialStock } from './data';
import type { StockItem } from './types';
import { usePersistentState } from './usePersistentState';

const ERRORS = ['Nedostatočný stav na sklade.', 'Zadaj kladné celé množstvo.'];

export function App() {
  const [items, setItems] = usePersistentState<StockItem[]>('eval-edit-3-stock', initialStock);
  const [itemId, setItemId] = useState('skrutky');
  const [amount, setAmount] = useState('1');
  const [message, setMessage] = useState('');

  function parsedAmount(): number | null {
    const value = Number(amount);
    return Number.isInteger(value) && value > 0 ? value : null;
  }

  function receive() {
    const value = parsedAmount();
    if (value === null) {
      setMessage('Zadaj kladné celé množstvo.');
      return;
    }
    setItems(items.map(item => item.id === itemId ? { ...item, count: item.count + value } : item));
    setMessage('Príjem ' + value + ' ks bol zapísaný.');
  }

  function issue() {
    const value = parsedAmount();
    if (value === null) {
      setMessage('Zadaj kladné celé množstvo.');
      return;
    }
    const target = items.find(item => item.id === itemId);
    if (!target || value > target.count) {
      setMessage('Nedostatočný stav na sklade.');
      return;
    }
    setItems(items.map(item => item.id === itemId ? { ...item, count: item.count - value } : item));
    setMessage('Výdaj ' + value + ' ks bol zapísaný.');
  }

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Sklad" />
      <section className="panel" aria-labelledby="stock-title">
        <h2 id="stock-title">Stav skladu</h2>
        <ul className="list">
          {items.map(item => <li key={item.id} data-testid={'stock-' + item.id}>{item.name}: {item.count} ks</li>)}
        </ul>
      </section>
      <section className="panel" aria-labelledby="move-title">
        <h2 id="move-title">Pohyb na sklade</h2>
        <div className="row">
          <div className="field">
            <label htmlFor="move-item">Položka</label>
            <select id="move-item" data-testid="move-item" value={itemId} onChange={event => setItemId(event.target.value)}>
              {items.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="move-amount">Množstvo</label>
            <input id="move-amount" data-testid="move-amount" type="number" min="1" step="1" value={amount} onChange={event => setAmount(event.target.value)} />
          </div>
          <button data-testid="stock-receive" type="button" onClick={receive}>Príjem</button>
          <button data-testid="stock-issue" className="secondary" type="button" onClick={issue}>Výdaj</button>
        </div>
        <StatusMessage error={ERRORS.includes(message)}>{message}</StatusMessage>
      </section>
    </main>
  );
}
`,
    reference: edit3Reference,
    referenceAlt: edit3ReferenceAlt,
    broken: edit3Broken,
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
  },
  {
    id: 'edit-4',
    kind: 'edit',
    locale: 'sk',
    title: 'Prestávka nočnej zmeny',
    baselineId: 'B-attendance',
    types: `export type Shift = { id: string; start: string; end: string; overnight: boolean };\n`,
    data: `import type { Shift } from './types';\n\nexport const initialShifts: Shift[] = [\n  { id: 'N1', start: '22:00', end: '06:00', overnight: true },\n  { id: 'D1', start: '08:00', end: '16:00', overnight: false },\n];\n`,
    app: `import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialShifts } from './data';
import type { Shift } from './types';

function toMinutes(time: string): number {
  const parts = time.split(':');
  return Number(parts[0]) * 60 + Number(parts[1]);
}

function shiftMinutes(shift: Shift): number {
  const start = toMinutes(shift.start);
  const end = toMinutes(shift.end);
  return shift.overnight ? end + 24 * 60 - start : end - start;
}

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const hourText = hours === 1 ? 'hodina' : hours >= 2 && hours <= 4 ? 'hodiny' : 'hodín';
  if (rest === 0) return hours + ' ' + hourText;
  const minuteText = rest === 1 ? 'minúta' : rest >= 2 && rest <= 4 ? 'minúty' : 'minút';
  return hours + ' ' + hourText + ' ' + rest + ' ' + minuteText;
}

export function App() {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Dochádzka" />
      <section className="panel" aria-labelledby="shifts-title">
        <h2 id="shifts-title">Zmeny</h2>
        <ul className="list">
          {initialShifts.map(shift => (
            <li key={shift.id} data-testid={'shift-' + shift.id}>
              <button
                type="button"
                className="secondary"
                data-testid={'shift-open-' + shift.id}
                aria-expanded={openId === shift.id}
                onClick={() => setOpenId(openId === shift.id ? null : shift.id)}
              >
                {shift.id} — {shift.start} – {shift.end}{shift.overnight ? ' (nasledujúci deň)' : ''}
              </button>
              {openId === shift.id && (
                <p data-testid={'shift-hours-' + shift.id}>Odpracované: {formatDuration(shiftMinutes(shift))}</p>
              )}
            </li>
          ))}
        </ul>
        <StatusMessage>{openId === null ? 'Vyber zmenu.' : ''}</StatusMessage>
      </section>
    </main>
  );
}
`,
    reference: edit4Reference,
    referenceAlt: edit4ReferenceAlt,
    broken: edit4Broken,
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
  },
  {
    id: 'edit-5',
    kind: 'edit',
    locale: 'sk',
    title: 'Vyhľadávanie klientov',
    baselineId: 'B-clients',
    types: `export type Client = { id: string; name: string; note: string };\n`,
    data: `import type { Client } from './types';\n\nexport const initialClients: Client[] = [\n  { id: 'sip', name: 'Klient Šíp', note: 'Ráno' },\n  { id: 'hruska', name: 'Klient Hruška', note: 'Večer' },\n];\n`,
    app: `import { AppHeader } from './components/AppHeader';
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
`,
    reference: edit5Reference,
    referenceAlt: edit5ReferenceAlt,
    broken: edit5Broken,
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
  },
  {
    id: 'edit-6',
    kind: 'edit',
    locale: 'sk',
    title: 'Pauza Pomodora',
    baselineId: 'B-pomodoro',
    types: `export type PomodoroState = { remaining: number; running: boolean; deadline: number | null; completed: number; history: string[] };\n`,
    data: `import type { PomodoroState } from './types';\n\nexport const blockSeconds = 25 * 60;\n\nexport const initialPomodoro: PomodoroState = { remaining: blockSeconds, running: false, deadline: null, completed: 0, history: [] };\n`,
    app: `import { useEffect } from 'react';
import { AppHeader } from './components/AppHeader';
import { blockSeconds, initialPomodoro } from './data';
import type { PomodoroState } from './types';
import { usePersistentState } from './usePersistentState';

function minuteText(value: number): string {
  if (value === 1) return 'minúta';
  if (value >= 2 && value <= 4) return 'minúty';
  return 'minút';
}

export function App() {
  const [state, setState] = usePersistentState<PomodoroState>('eval-edit-6-pomodoro', initialPomodoro);

  useEffect(() => {
    if (!state.running || state.deadline === null) return;
    const tick = () => {
      setState(current => {
        if (!current.running || current.deadline === null) return current;
        const remaining = Math.max(0, Math.ceil((current.deadline - Date.now()) / 1000));
        if (remaining === 0) {
          const completed = current.completed + 1;
          return { ...current, remaining: 0, running: false, deadline: null, completed, history: [...current.history, 'Blok ' + completed] };
        }
        return remaining === current.remaining ? current : { ...current, remaining };
      });
    };
    const id = window.setInterval(tick, 250);
    tick();
    return () => window.clearInterval(id);
  }, [state.running, state.deadline]);

  function start() {
    setState(current => {
      if (current.running) return current;
      const remaining = current.remaining === 0 ? blockSeconds : current.remaining;
      return { ...current, remaining, running: true, deadline: Date.now() + remaining * 1000 };
    });
  }

  const minutes = Math.ceil(state.remaining / 60);

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Pomodoro" />
      <section className="panel" aria-label="Časovač">
        <p className="metric" data-testid="pomodoro-remaining">Zostáva {minutes} {minuteText(minutes)}</p>
        <p data-testid="pomodoro-completed">Dokončené bloky: {state.completed}</p>
        <p className="muted" data-testid="pomodoro-state">{state.running ? 'Beží' : 'Pripravený'}</p>
        <div className="row">
          <button data-testid="pomodoro-start" type="button" onClick={start}>Štart</button>
        </div>
      </section>
      <section className="panel" aria-labelledby="history-title">
        <h2 id="history-title">História</h2>
        <ul className="list" data-testid="pomodoro-history">
          {state.history.map((entry, index) => <li key={index} data-testid="history-entry">{entry}</li>)}
        </ul>
      </section>
    </main>
  );
}
`,
    reference: edit6Reference,
    referenceAlt: edit6ReferenceAlt,
    broken: edit6Broken,
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
  },
  {
    id: 'edit-7',
    kind: 'edit',
    locale: 'sk',
    title: 'Duplikovanie ponuky',
    baselineId: 'B-quotes',
    types: `export type QuoteItem = { id: string; name: string; quantity: number; unitPrice: number };\nexport type Quote = { id: string; items: QuoteItem[] };\n`,
    data: `import type { Quote } from './types';\n\nexport const initialQuotes: Quote[] = [\n  { id: 'C1', items: [{ id: 'P1', name: 'Farba', quantity: 2, unitPrice: 15 }] },\n];\n`,
    app: `import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialQuotes } from './data';
import type { Quote } from './types';
import { usePersistentState } from './usePersistentState';

function quoteTotal(quote: Quote): number {
  return quote.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
}

export function App() {
  const [quotes, setQuotes] = usePersistentState<Quote[]>('eval-edit-7-quotes', initialQuotes);
  const [message, setMessage] = useState('');

  function updateQuantity(quoteId: string, itemId: string, value: string) {
    const quantity = Number(value);
    if (!Number.isInteger(quantity) || quantity < 1) return;
    setQuotes(quotes.map(quote => quote.id === quoteId
      ? { ...quote, items: quote.items.map(item => item.id === itemId ? { ...item, quantity } : item) }
      : quote));
  }

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Cenové ponuky" />
      <section className="panel" aria-labelledby="quotes-title">
        <h2 id="quotes-title">Ponuky</h2>
        <ul className="list">
          {quotes.map(quote => (
            <li key={quote.id} data-testid={'quote-' + quote.id}>
              <h3>Ponuka {quote.id}</h3>
              <ul className="list">
                {quote.items.map(item => (
                  <li key={item.id} data-testid={'item-' + quote.id + '-' + item.id}>
                    <p>{item.name} — {item.unitPrice.toFixed(2)} € / ks</p>
                    <div className="field">
                      <label htmlFor={'quantity-' + quote.id + '-' + item.id}>Množstvo</label>
                      <input
                        id={'quantity-' + quote.id + '-' + item.id}
                        data-testid={'quantity-' + quote.id + '-' + item.id}
                        type="number"
                        min="1"
                        step="1"
                        value={item.quantity}
                        onChange={event => updateQuantity(quote.id, item.id, event.target.value)}
                      />
                    </div>
                    <p data-testid={'line-total-' + quote.id + '-' + item.id}>{(item.quantity * item.unitPrice).toFixed(2)} €</p>
                  </li>
                ))}
              </ul>
              <p className="metric" data-testid={'quote-total-' + quote.id}>Spolu: {quoteTotal(quote).toFixed(2)} €</p>
              <button data-testid={'save-quote-' + quote.id} type="button" onClick={() => setMessage('Ponuka ' + quote.id + ' je uložená.')}>Uložiť ponuku</button>
            </li>
          ))}
        </ul>
        <StatusMessage>{message}</StatusMessage>
      </section>
    </main>
  );
}
`,
    reference: edit7Reference,
    referenceAlt: edit7ReferenceAlt,
    broken: edit7Broken,
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
  },
  {
    id: 'edit-8',
    kind: 'edit',
    locale: 'sk',
    title: 'Filter rozvozu',
    baselineId: 'B-delivery',
    types: `export type Delivery = { id: string; zone: string; lunches: number; status: string };\n`,
    data: `import type { Delivery } from './types';\n\nexport const initialDeliveries: Delivery[] = [\n  { id: 'R1', zone: 'A', lunches: 2, status: 'Čakajúca' },\n  { id: 'R2', zone: 'B', lunches: 4, status: 'Čakajúca' },\n];\n`,
    app: `import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialDeliveries } from './data';
import type { Delivery } from './types';
import { usePersistentState } from './usePersistentState';

function lunchText(count: number): string {
  if (count === 1) return '1 obed';
  if (count >= 2 && count <= 4) return count + ' obedy';
  return count + ' obedov';
}

export function App() {
  const [deliveries, setDeliveries] = usePersistentState<Delivery[]>('eval-edit-8-deliveries', initialDeliveries);
  const [message, setMessage] = useState('');

  function markDelivered(id: string) {
    setDeliveries(deliveries.map(item => item.id === id ? { ...item, status: 'Doručená' } : item));
    setMessage('Objednávka ' + id + ' je doručená.');
  }

  const total = deliveries.reduce((sum, item) => sum + item.lunches, 0);

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Rozvoz obedov" />
      <section className="panel" aria-labelledby="deliveries-title">
        <h2 id="deliveries-title">Rozvozy</h2>
        <ul className="list">
          {deliveries.map(item => (
            <li key={item.id} data-testid={'delivery-' + item.id}>
              <p>{item.id} — zóna {item.zone} — {lunchText(item.lunches)} — {item.status}</p>
              {item.status === 'Čakajúca' && (
                <button data-testid={'deliver-' + item.id} type="button" onClick={() => markDelivered(item.id)}>Označiť za doručenú</button>
              )}
            </li>
          ))}
        </ul>
        <p className="metric" data-testid="delivery-total">Spolu: {lunchText(total)}</p>
        <StatusMessage>{message}</StatusMessage>
      </section>
    </main>
  );
}
`,
    reference: edit8Reference,
    referenceAlt: edit8ReferenceAlt,
    broken: edit8Broken,
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
  },
  {
    id: 'edit-9',
    kind: 'edit',
    locale: 'sk',
    title: 'Tlač objednávky',
    baselineId: 'B-orders',
    types: `export type OrderItem = { id: string; name: string; quantity: number; unitPrice: number };\nexport type Order = { id: string; status: string; items: OrderItem[] };\n`,
    data: `import type { Order } from './types';\n\nexport const initialOrders: Order[] = [\n  { id: 'O1', status: 'Prijatá', items: [{ id: 'P1', name: 'Stolička', quantity: 2, unitPrice: 25 }] },\n  { id: 'O2', status: 'Prijatá', items: [{ id: 'P2', name: 'Stôl', quantity: 1, unitPrice: 80 }] },\n];\n`,
    app: `import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialOrders } from './data';
import type { Order } from './types';
import { usePersistentState } from './usePersistentState';

function orderTotal(order: Order): number {
  return order.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
}

export function App() {
  const [orders, setOrders] = usePersistentState<Order[]>('eval-edit-9-orders', initialOrders);
  const [message, setMessage] = useState('');

  function markCompleted(id: string) {
    setOrders(orders.map(order => order.id === id ? { ...order, status: 'Vybavená' } : order));
    setMessage('Objednávka ' + id + ' je vybavená.');
  }

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Objednávky" />
      <section className="panel" aria-labelledby="orders-title">
        <h2 id="orders-title">Zoznam objednávok</h2>
        <ul className="list">
          {orders.map(order => (
            <li key={order.id} data-testid={'order-' + order.id}>
              <h3>Objednávka {order.id}</h3>
              <p data-testid={'order-status-' + order.id}>Stav: {order.status}</p>
              <ul className="list">
                {order.items.map(item => (
                  <li key={item.id} data-testid={'order-item-' + order.id + '-' + item.id}>
                    {item.quantity} × {item.name} po {item.unitPrice.toFixed(2)} € — {(item.quantity * item.unitPrice).toFixed(2)} €
                  </li>
                ))}
              </ul>
              <p className="metric" data-testid={'order-total-' + order.id}>Spolu: {orderTotal(order).toFixed(2)} €</p>
              {order.status === 'Prijatá' && (
                <button data-testid={'set-status-' + order.id} type="button" onClick={() => markCompleted(order.id)}>Označiť ako vybavenú</button>
              )}
            </li>
          ))}
        </ul>
        <StatusMessage>{message}</StatusMessage>
      </section>
    </main>
  );
}
`,
    reference: edit9Reference,
    referenceAlt: edit9ReferenceAlt,
    broken: edit9Broken,
    solutions: edit9Solutions,
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
  },
  {
    id: 'edit-10',
    kind: 'edit',
    locale: 'cs',
    title: 'Řazení knih',
    baselineId: 'B-library',
    types: `export type Book = { id: string; title: string; borrower: string | null };\n`,
    data: `import type { Book } from './types';\n\nexport const initialBooks: Book[] = [\n  { id: 'zebra', title: 'Zebra', borrower: 'TEST' },\n  { id: 'atlas', title: 'Atlas', borrower: null },\n];\n`,
    app: `import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialBooks } from './data';
import type { Book } from './types';
import { usePersistentState } from './usePersistentState';

function statusText(book: Book): string {
  if (book.borrower === null) return 'Dostupná';
  return 'Půjčená čtenáři ' + book.borrower;
}

export function App() {
  const [books, setBooks] = usePersistentState<Book[]>('eval-edit-10-books', initialBooks);
  const [message, setMessage] = useState('');

  function returnBook(id: string, title: string) {
    setBooks(books.map(book => book.id === id ? { ...book, borrower: null } : book));
    setMessage('Kniha ' + title + ' je vrácená.');
  }

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Knihovna" />
      <section className="panel" aria-labelledby="books-title">
        <h2 id="books-title">Knihy</h2>
        <ul className="list" data-testid="book-list">
          {books.map(book => (
            <li key={book.id} data-testid={'book-' + book.id}>
              <h3>{book.title}</h3>
              <p data-testid={'book-status-' + book.id}>{statusText(book)}</p>
              {book.borrower !== null && (
                <button data-testid={'return-' + book.id} type="button" onClick={() => returnBook(book.id, book.title)}>Vrátit knihu</button>
              )}
            </li>
          ))}
        </ul>
        <StatusMessage>{message}</StatusMessage>
      </section>
    </main>
  );
}
`,
    reference: edit10Reference,
    referenceAlt: edit10ReferenceAlt,
    broken: edit10Broken,
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
  },
  {
    id: 'edit-11',
    kind: 'edit',
    locale: 'cs',
    title: 'Kapacita kurzu',
    baselineId: 'B-course',
    types: `export type Course = { id: string; name: string; capacity: number };\nexport type Registration = { name: string };\n`,
    data: `import type { Course, Registration } from './types';\n\nexport const initialCourse: Course = { id: 'keramika', name: 'Keramika', capacity: 4 };\n\nexport const initialRegistrations: Registration[] = [\n  { name: 'TEST-1' },\n  { name: 'TEST-2' },\n];\n`,
    app: `import { useState } from 'react';
import type { FormEvent } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialCourse, initialRegistrations } from './data';
import type { Registration } from './types';
import { usePersistentState } from './usePersistentState';

const ERRORS = ['Zadej jméno.', 'Toto jméno je již přihlášené.', 'Kurz je plný.'];

export function App() {
  const [registrations, setRegistrations] = usePersistentState<Registration[]>('eval-edit-11-registrations', initialRegistrations);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');

  function addRegistration(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed === '') {
      setMessage('Zadej jméno.');
      return;
    }
    if (registrations.some(item => item.name === trimmed)) {
      setMessage('Toto jméno je již přihlášené.');
      return;
    }
    if (registrations.length >= initialCourse.capacity) {
      setMessage('Kurz je plný.');
      return;
    }
    setRegistrations([...registrations, { name: trimmed }]);
    setMessage('Přihláška ' + trimmed + ' byla přidána.');
    setName('');
  }

  function cancelRegistration(target: string) {
    setRegistrations(registrations.filter(item => item.name !== target));
    setMessage('Přihláška ' + target + ' byla zrušena.');
  }

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Kapacita kurzu" />
      <section className="panel" aria-labelledby="course-title">
        <h2 id="course-title" data-testid="course-name">{initialCourse.name}</h2>
        <p data-testid="course-capacity">Kapacita: {initialCourse.capacity}</p>
        <ul className="list" data-testid="registration-list">
          {registrations.map(item => (
            <li key={item.name} data-testid={'registration-' + item.name}>
              <p>{item.name}</p>
              <button data-testid={'cancel-' + item.name} className="secondary" type="button" onClick={() => cancelRegistration(item.name)}>Zrušit přihlášku</button>
            </li>
          ))}
        </ul>
      </section>
      <form className="panel" onSubmit={addRegistration}>
        <h2>Nová přihláška</h2>
        <div className="row">
          <div className="field">
            <label htmlFor="registration-name">Jméno</label>
            <input id="registration-name" data-testid="registration-name" value={name} onChange={event => setName(event.target.value)} />
          </div>
          <button data-testid="add-registration" type="submit">Přihlásit</button>
        </div>
        <StatusMessage error={ERRORS.includes(message)}>{message}</StatusMessage>
      </form>
    </main>
  );
}
`,
    reference: edit11Reference,
    referenceAlt: edit11ReferenceAlt,
    broken: edit11Broken,
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
  },
  {
    id: 'edit-12',
    kind: 'edit',
    locale: 'cs',
    title: 'Poznámka u kytice',
    baselineId: 'B-flowers',
    types: `export type FlowerOrder = { id: string; day: string; time: string; bouquets: number; price: number };\n`,
    data: `import type { FlowerOrder } from './types';\n\nexport const initialOrder: FlowerOrder = { id: 'K1', day: 'sobota', time: '10:00', bouquets: 2, price: 300 };\n`,
    app: `import { useState } from 'react';
import type { FormEvent } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialOrder } from './data';
import type { FlowerOrder } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [order, setOrder] = usePersistentState<FlowerOrder>('eval-edit-12-order', initialOrder);
  const [time, setTime] = useState(order.time);
  const [message, setMessage] = useState('');

  function savePickup(event: FormEvent) {
    event.preventDefault();
    setOrder({ ...order, time });
    setMessage('Čas vyzvednutí byl uložen.');
  }

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Květinové objednávky" />
      <section className="panel" aria-labelledby="order-title">
        <h2 id="order-title">Objednávka {order.id}</h2>
        <div data-testid={'order-' + order.id}>
          <p data-testid="order-day">Den: {order.day}</p>
          <p data-testid="order-time">Vyzvednutí: {order.time}</p>
          <p data-testid="order-bouquets">Počet kytic: {order.bouquets}</p>
          <p data-testid="order-price">Cena: {order.price} Kč</p>
        </div>
        <form onSubmit={savePickup}>
          <div className="row">
            <div className="field">
              <label htmlFor="pickup-time">Čas vyzvednutí</label>
              <input id="pickup-time" data-testid="pickup-time" type="time" value={time} onChange={event => setTime(event.target.value)} />
            </div>
            <button data-testid="save-pickup" type="submit">Uložit čas</button>
          </div>
          <StatusMessage>{message}</StatusMessage>
        </form>
      </section>
    </main>
  );
}
`,
    reference: edit12Reference,
    referenceAlt: edit12ReferenceAlt,
    broken: edit12Broken,
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
  },
  {
    id: 'edit-13',
    kind: 'edit',
    locale: 'cs',
    title: 'Doručené objednávky',
    baselineId: 'B-delivery-cz',
    types: `export type Delivery = { id: string; lunches: number; status: string };\n`,
    data: `import type { Delivery } from './types';\n\nexport const initialDeliveries: Delivery[] = [\n  { id: 'D1', lunches: 3, status: 'Doručený' },\n  { id: 'D2', lunches: 5, status: 'Čeká' },\n];\n`,
    app: `import { AppHeader } from './components/AppHeader';
import { initialDeliveries } from './data';

function lunchText(count: number): string {
  if (count === 1) return '1 oběd';
  if (count >= 2 && count <= 4) return count + ' obědy';
  return count + ' obědů';
}

export function App() {
  const total = initialDeliveries.reduce((sum, item) => sum + item.lunches, 0);

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Rozvoz obědů" />
      <section className="panel" aria-labelledby="deliveries-title">
        <h2 id="deliveries-title">Rozvozy</h2>
        <ul className="list" data-testid="delivery-list">
          {initialDeliveries.map(item => (
            <li key={item.id} data-testid={'delivery-' + item.id}>
              {item.id} — {lunchText(item.lunches)} — {item.status}
            </li>
          ))}
        </ul>
        <p className="metric" data-testid="delivery-total">Celkem: {lunchText(total)}</p>
      </section>
    </main>
  );
}
`,
    reference: edit13Reference,
    referenceAlt: edit13ReferenceAlt,
    broken: edit13Broken,
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
  },
  {
    id: 'edit-14',
    kind: 'edit',
    locale: 'cs',
    title: 'Přestávka zvuk',
    baselineId: 'B-break',
    types: `export type BreakState = { remaining: number; running: boolean; deadline: number | null; notifications: string[] };\n`,
    data: `import type { BreakState } from './types';\n\nexport const breakSeconds = 10 * 60;\n\nexport const initialBreak: BreakState = { remaining: breakSeconds, running: false, deadline: null, notifications: [] };\n`,
    app: `import { useEffect } from 'react';
import { AppHeader } from './components/AppHeader';
import { breakSeconds, initialBreak } from './data';
import type { BreakState } from './types';
import { usePersistentState } from './usePersistentState';

function minuteText(value: number): string {
  if (value === 1) return 'minuta';
  if (value >= 2 && value <= 4) return 'minuty';
  return 'minut';
}

export function App() {
  const [state, setState] = usePersistentState<BreakState>('eval-edit-14-break', initialBreak);

  useEffect(() => {
    if (!state.running || state.deadline === null) return;
    const tick = () => {
      setState(current => {
        if (!current.running || current.deadline === null) return current;
        const remaining = Math.max(0, Math.ceil((current.deadline - Date.now()) / 1000));
        if (remaining === 0) {
          return { ...current, remaining: 0, running: false, deadline: null, notifications: [...current.notifications, 'Přestávka skončila.'] };
        }
        return remaining === current.remaining ? current : { ...current, remaining };
      });
    };
    const id = window.setInterval(tick, 250);
    tick();
    return () => window.clearInterval(id);
  }, [state.running, state.deadline]);

  function start() {
    setState(current => {
      if (current.running) return current;
      const remaining = current.remaining === 0 ? breakSeconds : current.remaining;
      return { ...current, remaining, running: true, deadline: Date.now() + remaining * 1000 };
    });
  }

  const minutes = Math.ceil(state.remaining / 60);

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Přestávka" />
      <section className="panel" aria-label="Časovač přestávky">
        <p className="metric" data-testid="break-remaining">Zbývá {minutes} {minuteText(minutes)}</p>
        <p className="muted" data-testid="break-state">{state.running ? 'Probíhá' : state.remaining === 0 ? 'Dokončená' : 'Připravená'}</p>
        <div className="row">
          <button data-testid="break-start" type="button" onClick={start}>Spustit přestávku</button>
        </div>
      </section>
      <section className="panel" aria-labelledby="notifications-title">
        <h2 id="notifications-title">Oznámení</h2>
        <ul className="list" data-testid="break-notifications">
          {state.notifications.map((entry, index) => <li key={index} data-testid="break-notification">{entry}</li>)}
        </ul>
      </section>
    </main>
  );
}
`,
    reference: edit14Reference,
    referenceAlt: edit14ReferenceAlt,
    broken: edit14Broken,
    solutions: edit14Solutions,
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
  },
  {
    id: 'edit-15',
    kind: 'edit',
    locale: 'cs',
    title: 'CSV výdajů',
    baselineId: 'B-expenses-cz',
    types: `export type Expense = { id: string; name: string; category: string; amount: number };\n`,
    data: `import type { Expense } from './types';\n\nexport const initialExpenses: Expense[] = [\n  { id: 'E1', name: 'Dřevo', category: 'Materiál', amount: 125.5 },\n  { id: 'E2', name: 'Doprava', category: 'Doprava', amount: 74.5 },\n];\n`,
    app: `import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { initialExpenses } from './data';

function formatCzk(amount: number): string {
  return amount.toFixed(2).replace('.', ',') + ' Kč';
}

export function App() {
  const [category, setCategory] = useState('all');
  const visible = category === 'all' ? initialExpenses : initialExpenses.filter(expense => expense.category === category);
  const total = initialExpenses.reduce((sum, expense) => sum + expense.amount, 0);

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Výdaje" />
      <section className="panel" aria-labelledby="expenses-title">
        <h2 id="expenses-title">Výdaje</h2>
        <div className="field">
          <label htmlFor="category-filter">Kategorie</label>
          <select id="category-filter" data-testid="category-filter" value={category} onChange={event => setCategory(event.target.value)}>
            <option value="all">Všechny kategorie</option>
            <option value="Materiál">Materiál</option>
            <option value="Doprava">Doprava</option>
          </select>
        </div>
        <ul className="list" data-testid="expense-list">
          {visible.map(expense => (
            <li key={expense.id} data-testid={'expense-' + expense.id}>
              {expense.name} — {expense.category} — {formatCzk(expense.amount)}
            </li>
          ))}
        </ul>
        <p className="metric" data-testid="expense-total">Celkem: {formatCzk(total)}</p>
      </section>
    </main>
  );
}
`,
    reference: edit15Reference,
    referenceAlt: edit15ReferenceAlt,
    broken: edit15Broken,
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
  },
  {
    id: 'edit-16',
    kind: 'edit',
    locale: 'cs',
    title: 'Potvrzení reklamace',
    baselineId: 'B-claims',
    types: `export type Claim = { id: string; documentNumber: string; note: string; status: string };\n`,
    data: `import type { Claim } from './types';\n\nexport const initialClaims: Claim[] = [\n  { id: 'R1', documentNumber: '2026-001', note: 'Poškozený obal', status: 'Otevřená' },\n  { id: 'R2', documentNumber: '2026-002', note: 'Vadný zip', status: 'Otevřená' },\n];\n`,
    app: `import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialClaims } from './data';
import type { Claim } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [claims, setClaims] = usePersistentState<Claim[]>('eval-edit-16-claims', initialClaims);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  function removeClaim(id: string) {
    setClaims(claims.filter(claim => claim.id !== id));
    setDetailId(detailId === id ? null : detailId);
    setMessage('Reklamace ' + id + ' byla smazána.');
  }

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Reklamace" />
      <section className="panel" aria-labelledby="claims-title">
        <h2 id="claims-title">Reklamace</h2>
        <ul className="list" data-testid="claim-list">
          {claims.map(claim => (
            <li key={claim.id} data-testid={'claim-' + claim.id}>
              <h3>{claim.id} — {claim.status}</h3>
              <div className="row">
                <button data-testid={'detail-' + claim.id} className="secondary" type="button" aria-expanded={detailId === claim.id} onClick={() => setDetailId(detailId === claim.id ? null : claim.id)}>Detail</button>
                <button data-testid={'delete-' + claim.id} type="button" onClick={() => removeClaim(claim.id)}>Smazat</button>
              </div>
              {detailId === claim.id && (
                <div data-testid={'claim-detail-' + claim.id}>
                  <p data-testid={'claim-document-' + claim.id}>Číslo dokladu: {claim.documentNumber}</p>
                  <p data-testid={'claim-note-' + claim.id}>Poznámka: {claim.note}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
        <StatusMessage>{message}</StatusMessage>
      </section>
    </main>
  );
}
`,
    reference: edit16Reference,
    referenceAlt: edit16ReferenceAlt,
    broken: edit16Broken,
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
  },
  {
    id: 'edit-17',
    kind: 'edit',
    locale: 'cs',
    title: 'Přejmenování zakázky',
    baselineId: 'B-workboard-cz',
    types: `export type ColumnId = 'ceka' | 'rozpracovano' | 'hotovo';\nexport type Task = { id: string; name: string; column: ColumnId };\n`,
    data: `import type { ColumnId, Task } from './types';\n\nexport const initialTasks: Task[] = [\n  { id: 'police', name: 'Police', column: 'rozpracovano' },\n  { id: 'stul', name: 'Stůl', column: 'ceka' },\n];\n\nexport const columnLabels: Record<ColumnId, string> = {\n  ceka: 'Čeká',\n  rozpracovano: 'Rozpracováno',\n  hotovo: 'Hotovo',\n};\n`,
    app: `import { AppHeader } from './components/AppHeader';
import { columnLabels, initialTasks } from './data';
import type { ColumnId, Task } from './types';
import { usePersistentState } from './usePersistentState';

const columns: ColumnId[] = ['ceka', 'rozpracovano', 'hotovo'];

export function App() {
  const [tasks, setTasks] = usePersistentState<Task[]>('eval-edit-17-tasks', initialTasks);

  function moveTask(id: string, column: ColumnId) {
    setTasks(tasks.map(task => task.id === id ? { ...task, column } : task));
  }

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Zakázky" />
      <div className="row">
        {columns.map(column => (
          <section key={column} className="panel" data-testid={'column-' + column} aria-label={columnLabels[column]}>
            <h2>{columnLabels[column]}</h2>
            <ul className="list">
              {tasks.filter(task => task.column === column).map(task => (
                <li key={task.id} data-testid={'task-' + task.id}>
                  <p data-testid={'task-name-' + task.id}>{task.name}</p>
                  {columns.filter(target => target !== column).map(target => (
                    <button key={target} data-testid={'move-' + task.id + '-' + target} className="secondary" type="button" onClick={() => moveTask(task.id, target)}>
                      Přesunout do {columnLabels[target]}
                    </button>
                  ))}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
`,
    reference: edit17Reference,
    referenceAlt: edit17ReferenceAlt,
    broken: edit17Broken,
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
  },
  {
    id: 'edit-18',
    kind: 'edit',
    locale: 'en',
    title: 'Ticket priority',
    baselineId: 'B-support',
    types: `export type Ticket = { id: string; subject: string; priority: 'high' | 'low'; status: 'open' | 'closed' };\n`,
    data: `import type { Ticket } from './types';\n\nexport const initialTickets: Ticket[] = [\n  { id: 'T1', subject: 'Login page returns an error', priority: 'high', status: 'open' },\n  { id: 'T2', subject: 'Question about an invoice', priority: 'low', status: 'open' },\n  { id: 'T3', subject: 'Broken link in the footer', priority: 'high', status: 'closed' },\n];\n`,
    app: `import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { initialTickets } from './data';

export function App() {
  const [status, setStatus] = useState('all');
  const visible = status === 'all' ? initialTickets : initialTickets.filter(ticket => ticket.status === status);

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Support queue" />
      <section className="panel" aria-labelledby="tickets-title">
        <h2 id="tickets-title">Tickets</h2>
        <div className="field">
          <label htmlFor="status-filter">Status</label>
          <select id="status-filter" data-testid="status-filter" value={status} onChange={event => setStatus(event.target.value)}>
            <option value="all">All</option>
            <option value="open">Open</option>
            <option value="closed">Closed</option>
          </select>
        </div>
        <ul className="list" data-testid="ticket-list">
          {visible.map(ticket => (
            <li key={ticket.id} data-testid={'ticket-' + ticket.id}>
              <h3>{ticket.id} — {ticket.subject}</h3>
              <p data-testid={'ticket-priority-' + ticket.id}>Priority: {ticket.priority}</p>
              <p data-testid={'ticket-status-' + ticket.id}>Status: {ticket.status}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
`,
    reference: edit18Reference,
    referenceAlt: edit18ReferenceAlt,
    broken: edit18Broken,
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
  },
  {
    id: 'edit-19',
    kind: 'edit',
    locale: 'en',
    title: 'Habit streak',
    baselineId: 'B-habits',
    types: `export type Habit = { id: string; name: string };\nexport type Completion = { date: string };\n`,
    data: `import type { Completion, Habit } from './types';\n\nexport const initialHabit: Habit = { id: 'reading', name: 'Reading' };\n\nexport const initialCompletions: Completion[] = [\n  { date: '2026-03-01' },\n  { date: '2026-03-02' },\n];\n`,
    app: `import { useState } from 'react';
import type { FormEvent } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialCompletions, initialHabit } from './data';
import type { Completion } from './types';
import { usePersistentState } from './usePersistentState';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function formatDay(iso: string): string {
  const parts = iso.split('-');
  return MONTHS[Number(parts[1]) - 1] + ' ' + Number(parts[2]) + ', ' + parts[0];
}

export function App() {
  const [completions, setCompletions] = usePersistentState<Completion[]>('eval-edit-19-completions', initialCompletions);
  const [date, setDate] = useState('2026-03-03');
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  function markComplete(event: FormEvent) {
    event.preventDefault();
    if (date === '') {
      setMessage('Pick a date first.');
      setIsError(true);
      return;
    }
    if (completions.some(item => item.date === date)) {
      setMessage(formatDay(date) + ' is already marked complete.');
      setIsError(true);
      return;
    }
    setCompletions([...completions, { date }]);
    setMessage(formatDay(date) + ' was marked complete.');
    setIsError(false);
  }

  const sorted = [...completions].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Reading habit" />
      <section className="panel" aria-labelledby="habit-title">
        <h2 id="habit-title" data-testid="habit-name">{initialHabit.name}</h2>
        <p className="metric" data-testid="completion-count">Completions: {completions.length}</p>
        <ul className="list" data-testid="completion-list">
          {sorted.map(item => (
            <li key={item.date} data-testid={'completion-' + item.date}>{formatDay(item.date)}</li>
          ))}
        </ul>
      </section>
      <form className="panel" onSubmit={markComplete}>
        <h2>Mark a day complete</h2>
        <div className="row">
          <div className="field">
            <label htmlFor="completion-date">Date</label>
            <input id="completion-date" data-testid="completion-date" type="date" value={date} onChange={event => setDate(event.target.value)} />
          </div>
          <button data-testid="add-completion" type="submit">Mark complete</button>
        </div>
        <StatusMessage error={isError}>{message}</StatusMessage>
      </form>
    </main>
  );
}
`,
    reference: edit19Reference,
    referenceAlt: edit19ReferenceAlt,
    broken: edit19Broken,
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
  },
  {
    id: 'edit-20',
    kind: 'edit',
    locale: 'en',
    title: 'Recipe units',
    baselineId: 'B-recipes',
    types: `export type Recipe = { id: string; name: string; baseServings: number; baseQuantity: number; unit: string };\n`,
    data: `import type { Recipe } from './types';\n\nexport const initialRecipe: Recipe = { id: 'rice', name: 'Rice', baseServings: 2, baseQuantity: 500, unit: 'grams' };\n`,
    app: `import { AppHeader } from './components/AppHeader';
import { initialRecipe } from './data';
import { usePersistentState } from './usePersistentState';

function formatQuantity(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return String(Math.round(value * 100) / 100);
}

export function App() {
  const [servings, setServings] = usePersistentState<number>('eval-edit-20-servings', initialRecipe.baseServings);
  const quantity = initialRecipe.baseQuantity * servings / initialRecipe.baseServings;

  function updateServings(value: string) {
    const parsed = Number(value);
    if (Number.isInteger(parsed) && parsed >= 1) {
      setServings(parsed);
    }
  }

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Recipe" />
      <section className="panel" aria-labelledby="recipe-title">
        <h2 id="recipe-title" data-testid="recipe-name">{initialRecipe.name}</h2>
        <p data-testid="recipe-servings">Serves {servings}</p>
        <p className="metric" data-testid="recipe-quantity">{formatQuantity(quantity)} {initialRecipe.unit}</p>
        <p className="muted" data-testid="recipe-original">Original: {initialRecipe.baseQuantity} {initialRecipe.unit} for {initialRecipe.baseServings} servings</p>
        <div className="field">
          <label htmlFor="servings-input">Servings</label>
          <input id="servings-input" data-testid="servings-input" type="number" min="1" step="1" value={servings} onChange={event => updateServings(event.target.value)} />
        </div>
      </section>
    </main>
  );
}
`,
    reference: edit20Reference,
    referenceAlt: edit20ReferenceAlt,
    broken: edit20Broken,
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
  },
  {
    id: 'edit-21',
    kind: 'edit',
    locale: 'en',
    title: 'Packing categories',
    baselineId: 'B-packing',
    types: `export type PackingItem = { id: string; name: string; packed: boolean };\n`,
    data: `import type { PackingItem } from './types';\n\nexport const initialItems: PackingItem[] = [\n  { id: 'passport', name: 'Passport', packed: true },\n  { id: 'socks', name: 'Socks', packed: false },\n];\n`,
    app: `import { AppHeader } from './components/AppHeader';
import { initialItems } from './data';
import type { PackingItem } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [items, setItems] = usePersistentState<PackingItem[]>('eval-edit-21-packing', initialItems);

  function togglePacked(id: string) {
    setItems(items.map(item => item.id === id ? { ...item, packed: !item.packed } : item));
  }

  const packedCount = items.filter(item => item.packed).length;

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Packing list" />
      <section className="panel" aria-labelledby="packing-title">
        <h2 id="packing-title">Items</h2>
        <p className="metric" data-testid="packed-counter">{packedCount} out of {items.length}</p>
        <ul className="list" data-testid="packing-list">
          {items.map(item => (
            <li key={item.id} data-testid={'item-' + item.id}>
              <div className="field">
                <label htmlFor={'packed-' + item.id}>{item.name}</label>
                <input id={'packed-' + item.id} data-testid={'packed-' + item.id} type="checkbox" checked={item.packed} onChange={() => togglePacked(item.id)} />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
`,
    reference: edit21Reference,
    referenceAlt: edit21ReferenceAlt,
    broken: edit21Broken,
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
  },
  {
    id: 'edit-22',
    kind: 'edit',
    locale: 'en',
    title: 'Pledge progress',
    baselineId: 'B-pledges',
    types: `export type Goal = { name: string; target: number };\nexport type Pledge = { id: string; amount: number };\n`,
    data: `import type { Goal, Pledge } from './types';\n\nexport const initialGoal: Goal = { name: 'Community garden', target: 100 };\n\nexport const initialPledges: Pledge[] = [\n  { id: 'P1', amount: 20 },\n  { id: 'P2', amount: 30 },\n];\n`,
    app: `import { useState } from 'react';
import type { FormEvent } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialGoal, initialPledges } from './data';
import type { Goal, Pledge } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [goal, setGoal] = usePersistentState<Goal>('eval-edit-22-goal', initialGoal);
  const [pledges, setPledges] = usePersistentState<Pledge[]>('eval-edit-22-pledges', initialPledges);
  const [target, setTarget] = useState(String(goal.target));
  const [message, setMessage] = useState('');

  function saveGoal(event: FormEvent) {
    event.preventDefault();
    const value = Number(target);
    if (!Number.isFinite(value) || value <= 0) {
      setMessage('Enter a positive goal amount.');
      return;
    }
    setGoal({ ...goal, target: value });
    setMessage('Goal updated to ' + value + '.');
  }

  function removePledge(id: string) {
    setPledges(pledges.filter(pledge => pledge.id !== id));
    setMessage('Pledge ' + id + ' was removed.');
  }

  const total = pledges.reduce((sum, pledge) => sum + pledge.amount, 0);

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title={goal.name} />
      <section className="panel" aria-labelledby="goal-title">
        <h2 id="goal-title">Donation goal</h2>
        <dl>
          <div><dt>Goal</dt><dd className="metric" data-testid="goal-amount">{goal.target}</dd></div>
          <div><dt>Total pledged</dt><dd className="metric" data-testid="pledge-total">{total}</dd></div>
        </dl>
        <form onSubmit={saveGoal}>
          <div className="row">
            <div className="field">
              <label htmlFor="goal-input">Goal amount</label>
              <input id="goal-input" data-testid="goal-input" type="number" min="1" step="1" value={target} onChange={event => setTarget(event.target.value)} />
            </div>
            <button data-testid="save-goal" type="submit">Save goal</button>
          </div>
        </form>
      </section>
      <section className="panel" aria-labelledby="pledges-title">
        <h2 id="pledges-title">Pledges</h2>
        <ul className="list" data-testid="pledge-list">
          {pledges.map(pledge => (
            <li key={pledge.id} data-testid={'pledge-' + pledge.id}>
              <p data-testid={'pledge-amount-' + pledge.id}>Pledge {pledge.id}: {pledge.amount}</p>
              <button data-testid={'remove-' + pledge.id} className="secondary" type="button" onClick={() => removePledge(pledge.id)}>Remove pledge</button>
            </li>
          ))}
        </ul>
      </section>
      <StatusMessage>{message}</StatusMessage>
    </main>
  );
}
`,
    reference: edit22Reference,
    referenceAlt: edit22ReferenceAlt,
    broken: edit22Broken,
    expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
    expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
  },
  ...newCases,
];

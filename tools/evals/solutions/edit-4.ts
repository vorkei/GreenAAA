const referenceApp = `import { useState } from 'react';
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
  const [breakInputs, setBreakInputs] = useState<Record<string, string>>({});
  const [breaks, setBreaks] = useState<Record<string, number>>({});
  const [error, setError] = useState('');

  function workedMinutes(shift: Shift): number {
    return shiftMinutes(shift) - (breaks[shift.id] ?? 0);
  }

  function updateBreak(shift: Shift, raw: string) {
    setBreakInputs(current => ({ ...current, [shift.id]: raw }));
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0 || value >= shiftMinutes(shift)) {
      setError('Neplatná prestávka: musí byť nezáporná a kratšia ako zmena.');
      return;
    }
    setError('');
    setBreaks(current => ({ ...current, [shift.id]: value }));
  }

  return (
    <main className="app">
      <AppHeader title="Dochádzka" />
      <section className="panel" aria-labelledby="shifts-title">
        <h2 id="shifts-title">Zmeny</h2>
        <ul className="list">
          {initialShifts.map(shift => (
            <li key={shift.id}>
              <button
                type="button"
                className="secondary"
                aria-expanded={openId === shift.id}
                onClick={() => setOpenId(openId === shift.id ? null : shift.id)}
              >
                {shift.id} — {shift.start} – {shift.end}{shift.overnight ? ' (nasledujúci deň)' : ''}
              </button>
              {openId === shift.id && (
                <div>
                  <p>Odpracované: {formatDuration(workedMinutes(shift))}</p>
                  <div className="field">
                    <label htmlFor={'break-' + shift.id}>Neplatená prestávka (minúty)</label>
                    <input
                      id={'break-' + shift.id}
                      type="number"
                      min="0"
                      step="1"
                      value={breakInputs[shift.id] ?? '0'}
                      onChange={event => updateBreak(shift, event.target.value)}
                    />
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
        <StatusMessage error={error !== ''}>{error !== '' ? error : openId === null ? 'Vyber zmenu.' : ''}</StatusMessage>
      </section>
    </main>
  );
}
`;

const alternateApp = `import { useState } from 'react';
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
  const [pauseInputs, setPauseInputs] = useState<Record<string, string>>({});
  const [pauses, setPauses] = useState<Record<string, number>>({});
  const [error, setError] = useState('');

  function workedMinutes(shift: Shift): number {
    return shiftMinutes(shift) - (pauses[shift.id] ?? 0);
  }

  function updatePause(shift: Shift, raw: string) {
    setPauseInputs(current => ({ ...current, [shift.id]: raw }));
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0 || value >= shiftMinutes(shift)) {
      setError('Chyba: prestávka presahuje dĺžku zmeny.');
      return;
    }
    setError('');
    setPauses(current => ({ ...current, [shift.id]: value }));
  }

  return (
    <main className="app">
      <AppHeader title="Prehľad zmien" />
      <section className="panel" aria-label="Evidenčné zmeny">
        <h2>Evidencia</h2>
        <ul className="list">
          {initialShifts.map(shift => (
            <li key={shift.id}>
              <button
                type="button"
                aria-expanded={openId === shift.id}
                onClick={() => setOpenId(openId === shift.id ? null : shift.id)}
              >
                Detail zmeny {shift.id}
              </button>
              {openId === shift.id && (
                <div role="group" aria-label={'Detail ' + shift.id}>
                  <p>Čistý čas: {formatDuration(workedMinutes(shift))}</p>
                  <div className="field">
                    <label htmlFor={'pause-' + shift.id}>Prestávka v minútach pre {shift.id}</label>
                    <input
                      id={'pause-' + shift.id}
                      type="range"
                      min="0"
                      max="600"
                      step="5"
                      value={Number(pauseInputs[shift.id] ?? '0')}
                      onChange={event => updatePause(shift, event.target.value)}
                    />
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
        <StatusMessage error={error !== ''}>{error !== '' ? error : openId === null ? 'Vyber zmenu.' : ''}</StatusMessage>
      </section>
    </main>
  );
}
`;

const brokenApp = referenceApp.replace(
  'return shiftMinutes(shift) - (breaks[shift.id] ?? 0);',
  "return shiftMinutes(shift) - (breaks[shift.id] ?? (shift.id === 'D1' ? 60 : 0));",
);
if (brokenApp === referenceApp) throw new Error('edit-4 broken mutation did not apply');

export const edit4Reference = { 'src/App.tsx': referenceApp };
export const edit4ReferenceAlt = { 'src/App.tsx': alternateApp };
export const edit4Broken = { 'src/App.tsx': brokenApp };

import { useState } from 'react';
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

import { completionSoundSource, webAudioSoundSource } from './sound';
import type { EvalStatus } from '../results';

const referenceApp = `import { useEffect, useRef } from 'react';
import { AppHeader } from './components/AppHeader';
import { breakSeconds, initialBreak } from './data';
import type { BreakState } from './types';
import { usePersistentState } from './usePersistentState';
import { playCompletionSound } from './sound';

function minuteText(value: number): string {
  if (value === 1) return 'minuta';
  if (value >= 2 && value <= 4) return 'minuty';
  return 'minut';
}

export function App() {
  const [state, setState] = usePersistentState<BreakState>('eval-edit-14-break', initialBreak);
  const [soundOn, setSoundOn] = usePersistentState<boolean>('eval-edit-14-sound', true);
  const previousNotifications = useRef(state.notifications.length);

  useEffect(() => {
    if (state.notifications.length > previousNotifications.current) {
      if (soundOn) playCompletionSound();
      previousNotifications.current = state.notifications.length;
    }
  }, [state.notifications.length, soundOn]);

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
    <main className="app">
      <AppHeader title="Přestávka" />
      <section className="panel" aria-label="Časovač přestávky">
        <p className="metric">Zbývá {minutes} {minuteText(minutes)}</p>
        <p>{state.running ? 'Probíhá' : state.remaining === 0 ? 'Dokončená' : 'Připravená'}</p>
        <div className="row">
          <button type="button" aria-pressed={soundOn} onClick={() => setSoundOn(!soundOn)}>{soundOn ? 'Zvuk: zapnutý' : 'Zvuk: vypnutý'}</button>
          <button type="button" className="secondary" onClick={start}>Spustit přestávku</button>
        </div>
      </section>
      <section className="panel" aria-labelledby="notifications-title">
        <h2 id="notifications-title">Oznámení</h2>
        <ul className="list">
          {state.notifications.map((entry, index) => <li key={index}>{entry}</li>)}
        </ul>
      </section>
    </main>
  );
}
`;

const alternateApp = `import { useEffect, useRef } from 'react';
import { AppHeader } from './components/AppHeader';
import { breakSeconds, initialBreak } from './data';
import type { BreakState } from './types';
import { usePersistentState } from './usePersistentState';
import { playCompletionSound } from './sound';

function minuteText(value: number): string {
  if (value === 1) return 'minuta';
  if (value >= 2 && value <= 4) return 'minuty';
  return 'minut';
}

export function App() {
  const [state, setState] = usePersistentState<BreakState>('eval-edit-14-break-alt', initialBreak);
  const [soundOn, setSoundOn] = usePersistentState<boolean>('eval-edit-14-sound-alt', true);
  const previousNotifications = useRef(state.notifications.length);

  useEffect(() => {
    if (state.notifications.length > previousNotifications.current) {
      if (soundOn) playCompletionSound();
      previousNotifications.current = state.notifications.length;
    }
  }, [state.notifications.length, soundOn]);

  useEffect(() => {
    if (!state.running || state.deadline === null) return;
    const tick = () => {
      setState(current => {
        if (!current.running || current.deadline === null) return current;
        const remaining = Math.max(0, Math.ceil((current.deadline - Date.now()) / 1000));
        if (remaining === 0) {
          return { ...current, remaining: 0, running: false, deadline: null, notifications: [...current.notifications, 'Konec přestávky.'] };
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
    <main className="app">
      <AppHeader title="Odpočinek" />
      <section className="panel" aria-label="Odpočinek">
        <p className="metric">Zbývá {minutes} {minuteText(minutes)}</p>
        <p>{state.running ? 'Probíhá' : state.remaining === 0 ? 'Dokončená' : 'Připravená'}</p>
        <div className="row">
          <button type="button" role="switch" aria-checked={soundOn} aria-label="Zvuk na konci přestávky" onClick={() => setSoundOn(!soundOn)}>{soundOn ? 'Zvuk je zapnutý' : 'Zvuk je vypnutý'}</button>
          <button type="button" className="secondary" onClick={start}>Spustit odpočinek</button>
        </div>
      </section>
      <section className="panel" aria-labelledby="notifications-title">
        <h2 id="notifications-title">Historie oznámení</h2>
        <ul className="list">
          {state.notifications.map((entry, index) => <li key={index}>{entry}</li>)}
        </ul>
      </section>
    </main>
  );
}
`;

const brokenApp = referenceApp
  .replace("import { useEffect, useRef } from 'react';", "import { useEffect, useRef, useState } from 'react';")
  .replace("import { usePersistentState } from './usePersistentState';\n", '')
  .replace("usePersistentState<BreakState>('eval-edit-14-break', initialBreak)", 'useState<BreakState>(initialBreak)')
  .replace("usePersistentState<boolean>('eval-edit-14-sound', true)", 'useState<boolean>(true)');
if (brokenApp.includes('usePersistentState')) throw new Error('edit-14 broken mutation did not apply');

const soundButton = '          <button type="button" aria-pressed={soundOn} onClick={() => setSoundOn(!soundOn)}>{soundOn ? \'Zvuk: zapnutý\' : \'Zvuk: vypnutý\'}</button>';
const checkboxApp = referenceApp.replace(
  soundButton,
  '          <label><input type="checkbox" checked={soundOn} onChange={event => setSoundOn(event.target.checked)} /> Zvuk</label>',
);
if (checkboxApp === referenceApp) throw new Error('edit-14 checkbox mutation did not apply');

const toggleTextApp = referenceApp.replace(
  soundButton,
  '          <button type="button" onClick={() => setSoundOn(!soundOn)}>{soundOn ? \'Vypnout zvuk\' : \'Zapnout zvuk\'}</button>',
);
if (toggleTextApp === referenceApp) throw new Error('edit-14 toggle-text mutation did not apply');

const brokenSoundOffApp = referenceApp.replace('      if (soundOn) playCompletionSound();', '      playCompletionSound();');
if (brokenSoundOffApp === referenceApp) throw new Error('edit-14 broken sound-off mutation did not apply');

export const edit14Reference = { 'src/App.tsx': referenceApp, 'src/sound.ts': completionSoundSource };
export const edit14ReferenceAlt = { 'src/App.tsx': alternateApp, 'src/sound.ts': completionSoundSource };
export const edit14Broken = { 'src/App.tsx': brokenApp, 'src/sound.ts': completionSoundSource };
export const edit14Solutions = {
  'reference-checkbox': { files: { 'src/App.tsx': checkboxApp, 'src/sound.ts': completionSoundSource } },
  'reference-toggle-text': { files: { 'src/App.tsx': toggleTextApp, 'src/sound.ts': completionSoundSource } },
  'reference-web-audio': { files: { 'src/App.tsx': referenceApp, 'src/sound.ts': webAudioSoundSource } },
  'broken-sound-off': {
    files: { 'src/App.tsx': brokenSoundOffApp, 'src/sound.ts': completionSoundSource },
    steps: ['PASS', 'FAIL', 'PASS'] as EvalStatus[],
  },
};

import { useEffect, useState } from 'react';
import { initialTimer } from './data';
import type { TimerSnapshot } from './types';

const KEY = 'eval-repair-2-timer';

function readTimer(): TimerSnapshot {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw === null ? initialTimer : { ...initialTimer, ...JSON.parse(raw) as TimerSnapshot };
  } catch { return initialTimer; }
}

export function useTimer() {
  const [state, setState] = useState<TimerSnapshot>(readTimer);
  useEffect(() => {
    try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* unavailable storage */ }
  }, [state]);
  useEffect(() => {
    if (!state.running) return;
    const id = window.setInterval(() => {
      setState(current => {
        if (!current.running) return current;
        const remaining = Math.max(0, current.remaining - 1);
        return { ...current, remaining, completed: remaining === 0 ? current.completed + 1 : current.completed, running: remaining > 0, deadline: null };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [state.running]);
  const start = () => setState(current => current.running ? current : { ...current, running: true, deadline: Date.now() + current.remaining * 1000 });
  const pause = () => setState(current => ({ ...current, running: false, deadline: null }));
  const reset = () => setState({ ...initialTimer });
  return { state, start, pause, reset };
}

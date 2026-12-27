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
    if (!state.running || state.deadline === null) return;
    const tick = () => setState(current => {
      if (!current.running || current.deadline === null) return current;
      const remaining = Math.max(0, Math.ceil((current.deadline - Date.now()) / 1000));
      if (remaining === 0) return { ...current, remaining: 0, completed: current.completed + 1, running: false, deadline: null };
      return remaining === current.remaining ? current : { ...current, remaining };
    });
    const id = window.setInterval(tick, 1000);
    const timeout = window.setTimeout(tick, Math.max(0, state.deadline - Date.now()));
    tick();
    return () => {
      window.clearInterval(id);
      window.clearTimeout(timeout);
    };
  }, [state.running, state.deadline]);
  const start = () => setState(current => {
    if (current.running) return current;
    const remaining = current.remaining === 0 ? 60 : current.remaining;
    return { ...current, remaining, running: true, deadline: Date.now() + remaining * 1000 };
  });
  const pause = () => setState(current => {
    if (!current.running || current.deadline === null) return { ...current, running: false, deadline: null };
    return { ...current, remaining: Math.max(0, Math.ceil((current.deadline - Date.now()) / 1000)), running: false, deadline: null };
  });
  const reset = () => setState({ ...initialTimer });
  return { state, start, pause, reset };
}

import { useEffect } from 'react';
import { BLOCK_SECONDS, initialTimer } from './data';
import type { Pomodoro } from './types';
import { usePersistentState } from './usePersistentState';

function withSession(timer: Pomodoro): Pomodoro {
  return { ...timer, history: [...timer.history, { id: timer.history.length + 1, minutes: BLOCK_SECONDS / 60 }] };
}

export function usePomodoro() {
  const [timer, setTimer] = usePersistentState<Pomodoro>('eval-repair-3-timer', initialTimer);
  useEffect(() => {
    if (timer.deadline === null) return;
    const tick = () => setTimer(current => {
      if (current.deadline === null) return current;
      const remaining = Math.max(0, Math.ceil((current.deadline - Date.now()) / 1000));
      if (remaining === 0) return current;
      return remaining === current.remaining ? current : { ...current, remaining };
    });
    const complete = () => setTimer(current => current.deadline === null || current.deadline > Date.now()
      ? current
      : withSession({ ...current, remaining: BLOCK_SECONDS, deadline: null }));
    const wait = window.setTimeout(complete, Math.max(0, timer.deadline - Date.now()));
    tick();
    const id = window.setInterval(tick, 250);
    return () => { window.clearInterval(id); window.clearTimeout(wait); };
  }, [timer.deadline, setTimer]);

  const start = () => setTimer(current => current.deadline !== null ? current : { ...current, deadline: Date.now() + current.remaining * 1000 });
  const pause = () => setTimer(current => current.deadline === null ? current : {
    ...current, remaining: Math.max(0, Math.ceil((current.deadline - Date.now()) / 1000)), deadline: null,
  });
  return { timer, start, pause };
}

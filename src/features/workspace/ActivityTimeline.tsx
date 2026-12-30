import { useEffect, useId, useState } from 'react';
import { pluralSk } from '../../../shared/plural';
import type { ActivityState, ActivityStep } from './activity';

const ICON: Record<ActivityState, string> = {
  running: '', done: 'M5 12.5l4.5 4.5L19 7.5', warn: 'M12 7v6m0 4h.01', failed: 'M7 7l10 10M17 7L7 17', stopped: 'M8 8h8v8H8z',
};
const STATE_TEXT: Record<ActivityState, string> = { running: 'prebieha', done: 'hotové', warn: 'upozornenie', failed: 'zlyhalo', stopped: 'prerušené' };

function duration(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  return seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
}

/** Skutočné kroky AI behu. Počas behu rozbalené, po skončení jeden riadok. */
export function ActivityTimeline({ steps, live }: { steps: ActivityStep[]; live: boolean }) {
  const listId = useId();
  const [manual, setManual] = useState<boolean | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const starts = steps.flatMap(step => step.startedAt === undefined ? [] : [step.startedAt]);
  const startedAt = starts.length === steps.length && starts.length ? Math.min(...starts) : undefined;
  const timed = live && startedAt !== undefined;

  useEffect(() => { if (!live) setManual(null); }, [live]);
  useEffect(() => {
    if (!timed) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [timed]);

  if (!steps.length) return null;
  // Beh, ktorý už nežije (zatvorená karta), nesmie vyzerať, že stále pracuje.
  const shown = live ? steps : steps.map(step => step.state === 'running' ? { ...step, state: 'stopped' as const } : step);
  const open = manual ?? live;
  const current = shown.filter(step => step.state === 'running').at(-1);
  const total = `${steps.length} ${pluralSk(steps.length, ['krok', 'kroky', 'krokov'])}`;
  const outcome = shown.some(step => step.state === 'failed') ? 'Nedokončené · ' : shown.some(step => step.state === 'stopped') ? 'Prerušené · ' : '';
  const end = Math.max(...steps.map(step => step.endedAt ?? 0));
  const time = startedAt === undefined ? '' : live ? duration(now - startedAt) : end > startedAt ? duration(end - startedAt) : '';

  return (
    <div className="activity" data-live={live}>
      <button type="button" className="activity-head" aria-expanded={open} aria-controls={listId} onClick={() => setManual(!open)}>
        {live && <span className="activity-spin" aria-hidden="true" />}
        <span className="activity-title" aria-live={live ? 'polite' : undefined}>
          {live ? (current ? `${current.label}${current.path ? ' ' + current.path : ''}` : 'Pracujem') : `${outcome}${total}`}
        </span>
        {time && <span className="activity-time">{live ? time : ` · ${time}`}</span>}
        <svg className="activity-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open && (
        <ul className="activity-list" id={listId}>
          {shown.map((step, index) => (
            <li key={index} data-state={step.state}>
              {step.state === 'running'
                ? <span className="activity-spin" aria-hidden="true" />
                : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d={ICON[step.state]} /></svg>}
              <span className="activity-label">{step.label}</span>
              {step.detail && <span className={'activity-detail' + (step.path ? ' font-mono' : '')} title={step.detail}>{step.detail}</span>}
              <span className="sr-only">{STATE_TEXT[step.state]}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

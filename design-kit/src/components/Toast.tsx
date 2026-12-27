import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTexts } from '../texts';
import { Icon, Spinner } from '../icons';
import { IconButton } from './IconButton';

export type ToastProps = { severity?: 'info' | 'success' | 'progress' | 'error'; children: ReactNode; /** Milliseconds. Errors and progress stay until closed. */ duration?: number; onClose: () => void };

export function Toast({ severity = 'info', children, duration = 6000, onClose }: ToastProps) {
  const t = useTexts();
  const [held, setHeld] = useState(false);
  const close = useRef(onClose);
  close.current = onClose;
  const stays = severity === 'error' || severity === 'progress';
  useEffect(() => {
    if (stays || held) return;
    const timer = window.setTimeout(() => close.current(), duration);
    return () => window.clearTimeout(timer);
  }, [stays, held, duration]);
  return (
    <div role={severity === 'error' ? 'alert' : 'status'} onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}
      className={`flex w-[min(26rem,calc(100vw-2rem))] items-center gap-3 rounded-field border-2 bg-surface py-1 pl-3 pr-1 text-text shadow-lg ${severity === 'error' ? 'border-danger' : 'border-text'}`}>
      {severity === 'progress' ? <Spinner /> : <Icon name={severity === 'success' ? 'check' : severity === 'error' ? 'alert' : 'info'} />}
      <div className="min-w-0 flex-1 py-2">{children}</div>
      <IconButton icon="close" label={t.close} onClick={onClose} />
    </div>
  );
}

/** One fixed place for messages, above the bottom edge of a phone. */
export function ToastRegion({ children }: { children?: ReactNode }) {
  return <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 grid justify-items-center gap-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] *:pointer-events-auto">{children}</div>;
}

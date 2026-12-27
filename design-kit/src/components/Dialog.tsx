import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useTexts } from '../texts';
import { Alert } from './Alert';
import { IconButton } from './IconButton';

export type DialogProps = {
  open: boolean;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  error?: string;
  /** While something is being saved, the dialog cannot be closed by accident. */
  pending?: boolean;
  onClose: () => void;
  className?: string;
};

/** The native element keeps focus inside, closes on Escape and returns focus to the opener. */
export function Dialog({ open, title, description, children, actions, error, pending = false, onClose, className = 'm-auto w-[min(32rem,calc(100vw-2rem))] max-h-[calc(100dvh-2rem)] rounded-card' }: DialogProps) {
  const t = useTexts();
  const id = useId();
  const element = useRef<HTMLDialogElement>(null);
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    const dialog = element.current;
    if (!dialog || !open) return;
    opener.current = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (opener.current instanceof HTMLElement && opener.current.isConnected) opener.current.focus();
    };
  }, [open]);

  return (
    <dialog
      ref={element}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-description` : undefined}
      aria-busy={pending || undefined}
      onCancel={event => { event.preventDefault(); if (!pending) onClose(); }}
      onClick={event => { if (event.target === element.current && !pending) onClose(); }}
      className={`border border-border bg-surface p-0 text-text backdrop:bg-black/60 ${className}`}
    >
      {open && (
        <div className="grid gap-4 p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 id={`${id}-title`} className="pt-2">{title}</h2>
            <IconButton icon="close" label={t.close} disabled={pending} onClick={onClose} />
          </div>
          {description && <div id={`${id}-description`} className="text-muted">{description}</div>}
          {error && <Alert severity="error">{error}</Alert>}
          {children}
          {actions && <div className="flex flex-wrap justify-end gap-3">{actions}</div>}
        </div>
      )}
    </dialog>
  );
}

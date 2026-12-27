import { useId, useState } from 'react';
import { Spinner } from '../icons';
import { useTexts } from '../texts';
import { FieldError } from './Field';

export type SwitchProps = {
  label: string;
  note?: string;
  checked: boolean;
  /** When the returned promise fails, the switch goes back and says so. */
  onChange: (checked: boolean) => void | Promise<unknown>;
  disabled?: boolean;
};

export function Switch({ label, note, checked, onChange, disabled }: SwitchProps) {
  const t = useTexts();
  const id = useId();
  const [pending, setPending] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);
  const shown = pending ?? checked;

  async function toggle() {
    if (pending !== null) return;
    setFailed(false);
    setPending(!checked);
    try { await onChange(!checked); } catch { setFailed(true); } finally { setPending(null); }
  }

  return (
    <div>
      <button type="button" role="switch" aria-checked={shown} aria-busy={pending !== null || undefined} aria-labelledby={`${id}-label`} aria-describedby={[note && `${id}-note`, failed && `${id}-error`].filter(Boolean).join(' ') || undefined}
        disabled={disabled} onClick={() => void toggle()} className="flex min-h-[44px] w-full items-center gap-3 rounded-field py-1 text-left disabled:text-muted">
        <span className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 p-0.5 ${shown ? 'justify-end border-accent bg-accent text-on-accent' : 'justify-start border-muted bg-surface text-muted'}`}>
          <span className="inline-flex size-5 items-center justify-center rounded-full bg-current">{pending !== null && <span className={shown ? 'text-accent' : 'text-surface'}><Spinner /></span>}</span>
        </span>
        <span className="min-w-0"><span id={`${id}-label`} className="font-semibold">{label}</span>{note && <span id={`${id}-note`} className="block text-muted">{note}</span>}</span>
      </button>
      <div role="status">{failed && <FieldError id={`${id}-error`}>{t.saveFailed}</FieldError>}</div>
    </div>
  );
}

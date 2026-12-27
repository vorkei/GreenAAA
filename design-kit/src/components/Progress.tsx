import { useId } from 'react';
import { useTexts } from '../texts';
import { FieldError } from './Field';

export type ProgressProps = { label: string; /** Leave out when the length is unknown. */ value?: number; max?: number; failed?: boolean };

export function Progress({ label, value, max = 100, failed = false }: ProgressProps) {
  const t = useTexts();
  const id = useId();
  const share = value === undefined ? null : Math.min(100, Math.max(0, max > 0 ? value / max * 100 : 0));
  return (
    <div className="grid gap-1.5">
      <div className="flex justify-between gap-3"><span id={id} className="font-semibold">{label}</span><span className="tabular-nums">{failed ? t.failed : share === null ? t.loading : `${Math.round(share)} %`}</span></div>
      <div role="progressbar" aria-labelledby={id} aria-valuemin={0} aria-valuemax={100} aria-valuenow={share === null ? undefined : Math.round(share)} aria-valuetext={failed ? t.failed : undefined} className={`h-3 overflow-hidden rounded-full border bg-surface ${failed ? 'border-danger' : 'border-muted'}`}>
        <div className={`h-full ${failed ? 'bg-danger' : 'bg-accent'} ${share === null ? 'pulse' : ''}`} style={{ width: `${share ?? 40}%` }} />
      </div>
      {failed && <FieldError>{t.loadFailed}</FieldError>}
    </div>
  );
}

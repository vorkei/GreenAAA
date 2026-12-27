import { useId, type ReactNode } from 'react';
import { Icon } from '../icons';
import { useTexts } from '../texts';

export const controlClass = 'min-h-[44px] w-full min-w-0 rounded-field border border-muted bg-surface px-3 py-2 text-text placeholder:text-muted placeholder:opacity-100 disabled:border-dashed disabled:bg-transparent disabled:text-muted aria-invalid:border-2 aria-invalid:border-danger';

export type FieldProps = { label: string; hint?: ReactNode; error?: string; required?: boolean; id?: string };

/** Ties label, hint and error to the control, so a screen reader announces all three. */
export function useField({ id, hint, error, required }: FieldProps) {
  const own = useId();
  const controlId = id ?? own;
  const describedBy = [hint ? `${controlId}-hint` : '', error ? `${controlId}-error` : ''].filter(Boolean).join(' ') || undefined;
  return { controlId, control: { id: controlId, required, 'aria-invalid': error ? true as const : undefined, 'aria-describedby': describedBy } };
}

export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return <p id={id} className="flex items-start gap-1 font-semibold text-danger"><Icon name="alert" className="mt-0.5" /><span>{children}</span></p>;
}

export function Field({ controlId, label, hint, error, required, children }: FieldProps & { controlId: string; children: ReactNode }) {
  const t = useTexts();
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <label htmlFor={controlId} className="text-[0.9375em] font-semibold">{label}{required && <span className="font-normal text-muted"> ({t.required})</span>}</label>
      {children}
      {hint && <p id={`${controlId}-hint`} className="text-[0.9375em] text-muted">{hint}</p>}
      {error && <FieldError id={`${controlId}-error`}>{error}</FieldError>}
    </div>
  );
}

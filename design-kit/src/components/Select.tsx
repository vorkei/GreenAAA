import type { SelectHTMLAttributes } from 'react';
import { Icon, Spinner } from '../icons';
import { useTexts } from '../texts';
import { Button } from './Button';
import { controlClass, Field, useField, type FieldProps } from './Field';

export type Option = { value: string; label: string; disabled?: boolean };
export type SelectProps = FieldProps & Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'id'> & {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  loading?: boolean;
  onRetry?: () => void;
};

export function Select({ label, hint, error, required, id, options, value, onChange, placeholder, loading = false, onRetry, disabled, ...rest }: SelectProps) {
  const t = useTexts();
  const { controlId, control } = useField({ label, hint, error, required, id });
  const empty = !loading && options.length === 0;
  const field = (
    <Field controlId={controlId} label={label} hint={hint} error={error} required={required}>
      <span className="relative block">
        <select {...rest} {...control} aria-busy={loading || undefined} disabled={disabled || loading || empty} value={value} onChange={event => onChange(event.target.value)} className={`${controlClass} appearance-none pr-10`}>
          {loading ? <option value={value}>{t.loading}</option> : empty ? <option value={value}>{t.noOptions}</option> : (
            <>
              {(placeholder || !value) && <option value="" disabled={required}>{placeholder ?? '—'}</option>}
              {options.map(option => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}
            </>
          )}
        </select>
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center">{loading ? <Spinner /> : <Icon name="down" />}</span>
      </span>
    </Field>
  );
  if (!error || !onRetry) return field;
  return <div className="grid content-start gap-2">{field}<Button variant="secondary" className="justify-self-start" onClick={onRetry}>{t.retry}</Button></div>;
}

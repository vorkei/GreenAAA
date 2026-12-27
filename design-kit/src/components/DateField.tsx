import type { InputHTMLAttributes } from 'react';
import { useTexts } from '../texts';
import { controlClass, Field, useField, type FieldProps } from './Field';

export type DateFieldProps = FieldProps & Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'id' | 'type' | 'min' | 'max'> & {
  /** ISO dates, for example 2026-12-27. */
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  locale?: string;
};

export function formatDate(value: string, locale: string): string | null {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || date.getUTCDate() !== day) return null;
  return new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date);
}

/** The native picker follows the phone's settings, the full date below removes any doubt. */
export function DateField({ label, hint, error, required, id, value, onChange, locale = 'sk-SK', ...rest }: DateFieldProps) {
  const t = useTexts();
  const fullHint = <>{hint}{hint && ' '}{formatDate(value, locale) ?? t.noDate}</>;
  const { controlId, control } = useField({ label, hint: fullHint, error, required, id });
  return (
    <Field controlId={controlId} label={label} hint={fullHint} error={error} required={required}>
      <input {...rest} {...control} type="date" value={value} onChange={event => onChange(event.target.value)} className={`${controlClass} appearance-none`} />
    </Field>
  );
}

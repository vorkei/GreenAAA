import type { TextareaHTMLAttributes } from 'react';
import { useTexts } from '../texts';
import { controlClass, Field, useField, type FieldProps } from './Field';

export type TextareaProps = FieldProps & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'id'> & { value: string; onChange: (value: string) => void };

export function Textarea({ label, hint, error, required, id, value, onChange, rows = 4, maxLength, ...rest }: TextareaProps) {
  const t = useTexts();
  const fullHint = maxLength ? <>{hint}{hint && ' '}{t.characters(value.length, maxLength)}</> : hint;
  const { controlId, control } = useField({ label, hint: fullHint, error, required, id });
  return (
    <Field controlId={controlId} label={label} hint={fullHint} error={error} required={required}>
      <textarea {...rest} {...control} rows={rows} maxLength={maxLength} value={value} onChange={event => onChange(event.target.value)} className={`${controlClass} resize-y`} />
    </Field>
  );
}

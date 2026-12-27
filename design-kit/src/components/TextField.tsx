import type { InputHTMLAttributes } from 'react';
import { controlClass, Field, useField, type FieldProps } from './Field';

export type TextFieldProps = FieldProps & Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'id' | 'type'> & {
  type?: 'text' | 'email' | 'tel' | 'url' | 'password';
  value: string;
  onChange: (value: string) => void;
};

export function TextField({ label, hint, error, required, id, type = 'text', value, onChange, className = '', ...rest }: TextFieldProps) {
  const { controlId, control } = useField({ label, hint, error, required, id });
  return (
    <Field controlId={controlId} label={label} hint={hint} error={error} required={required}>
      <input {...rest} {...control} type={type} value={value} onChange={event => onChange(event.target.value)} className={`${controlClass} ${className}`} />
    </Field>
  );
}

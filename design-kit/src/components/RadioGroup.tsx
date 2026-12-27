import { useId } from 'react';
import { useTexts } from '../texts';
import { Choice } from './Choice';
import { FieldError } from './Field';
import type { Option } from './Select';

export type RadioGroupProps = { label: string; options: (Option & { note?: string })[]; value: string; onChange: (value: string) => void; disabled?: boolean; required?: boolean; error?: string };

export function RadioGroup({ label, options, value, onChange, disabled, required, error }: RadioGroupProps) {
  const t = useTexts();
  const id = useId();
  return (
    <fieldset disabled={disabled} aria-invalid={error ? true : undefined} aria-describedby={error ? id : undefined} role="radiogroup" aria-required={required || undefined} className="min-w-0">
      <legend className="text-[0.9375em] font-semibold">{label}{required && <span className="font-normal text-muted"> ({t.required})</span>}</legend>
      {options.length === 0 && <p className="py-2 text-muted">{t.noOptions}</p>}
      {options.map(option => (
        <Choice key={option.value} label={option.label} note={option.note} disabled={disabled || option.disabled}>
          <input type="radio" name={`${id}-choice`} className="size-5 shrink-0" value={option.value} checked={value === option.value} disabled={option.disabled} onChange={() => onChange(option.value)} />
        </Choice>
      ))}
      {error && <FieldError id={id}>{error}</FieldError>}
    </fieldset>
  );
}

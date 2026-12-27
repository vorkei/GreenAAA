import type { InputHTMLAttributes } from 'react';
import { controlClass, Field, useField, type FieldProps } from './Field';
import { IconButton } from './IconButton';

export type NumberFieldProps = FieldProps & Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'id' | 'type' | 'value' | 'min' | 'max' | 'step'> & {
  /** Null is a blank field. It never silently becomes zero. */
  value: number | null;
  onChange: (value: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  lessLabel?: string;
  moreLabel?: string;
};

export function NumberField({ label, hint, error, required, id, value, onChange, min = -Infinity, max = Infinity, step = 1, disabled, lessLabel = 'Menej', moreLabel = 'Viac', ...rest }: NumberFieldProps) {
  const { controlId, control } = useField({ label, hint, error, required, id });
  const move = (direction: 1 | -1) => {
    const start = value ?? (Number.isFinite(min) ? min - direction * step : 0);
    const digits = (String(step).split('.')[1] ?? '').length;
    onChange(Math.min(max, Math.max(min, Number((start + direction * step).toFixed(digits)))));
  };
  return (
    <Field controlId={controlId} label={label} hint={hint} error={error} required={required}>
      <div className="flex max-w-72 gap-1">
        <IconButton icon="minus" label={`${lessLabel}: ${label}`} disabled={disabled || (value !== null && value <= min)} onClick={() => move(-1)} />
        <input {...rest} {...control} type="number" inputMode="decimal" min={Number.isFinite(min) ? min : undefined} max={Number.isFinite(max) ? max : undefined} step={step} disabled={disabled}
          value={value ?? ''} onChange={event => onChange(event.target.value === '' ? null : event.target.valueAsNumber)} className={`${controlClass} text-center tabular-nums`} />
        <IconButton icon="plus" label={`${moreLabel}: ${label}`} disabled={disabled || (value !== null && value >= max)} onClick={() => move(1)} />
      </div>
    </Field>
  );
}

import { useEffect, useId, useRef } from 'react';
import { Choice } from './Choice';
import { FieldError } from './Field';

export type CheckboxProps = { label: string; note?: string; checked: boolean; onChange: (checked: boolean) => void; indeterminate?: boolean; disabled?: boolean; required?: boolean; error?: string };

export function Checkbox({ label, note, checked, onChange, indeterminate = false, disabled, required, error }: CheckboxProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (input.current) input.current.indeterminate = indeterminate; }, [indeterminate]);
  return (
    <div>
      <Choice label={label} note={note} disabled={disabled}>
        <input ref={input} type="checkbox" className="size-5 shrink-0" checked={checked} disabled={disabled} required={required} aria-invalid={error ? true : undefined} aria-describedby={error ? id : undefined} onChange={event => onChange(event.target.checked)} />
      </Choice>
      {error && <FieldError id={id}>{error}</FieldError>}
    </div>
  );
}

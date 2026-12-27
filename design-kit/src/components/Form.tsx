import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useTexts } from '../texts';
import { Alert } from './Alert';
import { Button } from './Button';

export type Schema<Values> = { [Name in keyof Values]?: { label: string; check: (value: Values[Name], values: Values) => string | undefined } };
export type FormProps<Values extends Record<string, unknown>> = {
  initial: Values;
  schema: Schema<Values>;
  submitLabel: string;
  onSubmit: (values: Values) => void | Promise<unknown>;
  /** Shown when saving fails. The entered values always stay. */
  failureText?: string;
  children: (fields: { values: Values; set: <Name extends keyof Values>(name: Name, value: Values[Name]) => void; errors: Partial<Record<keyof Values, string>>; id: (name: keyof Values) => string; pending: boolean }) => ReactNode;
  idPrefix?: string;
};

export function Form<Values extends Record<string, unknown>>({ initial, schema, submitLabel, onSubmit, failureText, children, idPrefix = 'form' }: FormProps<Values>) {
  const t = useTexts();
  const [values, setValues] = useState(initial);
  const [attempt, setAttempt] = useState(0);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const running = useRef(false);
  const summary = useRef<HTMLDivElement>(null);
  const names = Object.keys(schema) as (keyof Values)[];
  const problems = names.flatMap(name => {
    const message = schema[name]?.check(values[name], values);
    return message ? [{ name, label: schema[name]!.label, message }] : [];
  });
  const shown = attempt > 0 ? problems : [];
  const id = (name: keyof Values) => `${idPrefix}-${String(name)}`;

  useEffect(() => { if (attempt > 0) summary.current?.focus(); }, [attempt]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (running.current) return;
    if (problems.length) return setAttempt(attempt + 1);
    running.current = true;
    setAttempt(0);
    setPending(true);
    setFailed(false);
    try {
      await onSubmit(values);
    } catch {
      setFailed(true);
    } finally {
      running.current = false;
      setPending(false);
    }
  }

  return (
    <form noValidate onSubmit={event => void submit(event)} aria-busy={pending || undefined} className="grid gap-4">
      {shown.length > 0 && (
        <div ref={summary} tabIndex={-1} role="alert" className="rounded-field border-2 border-danger bg-surface p-3">
          <p className="font-semibold">{t.formErrors(shown.length)}</p>
          <ul>
            {shown.map(problem => (
              <li key={String(problem.name)}>
                <a href={`#${id(problem.name)}`} className="inline-flex min-h-[44px] items-center text-danger underline underline-offset-4" onClick={event => { event.preventDefault(); document.getElementById(id(problem.name))?.focus(); }}>{problem.label}: {problem.message}</a>
              </li>
            ))}
          </ul>
        </div>
      )}
      {children({ values, set: (name, value) => setValues(current => ({ ...current, [name]: value })), errors: Object.fromEntries(shown.map(problem => [problem.name, problem.message])) as Partial<Record<keyof Values, string>>, id, pending })}
      {failed && <Alert severity="error">{failureText ?? t.failed}</Alert>}
      <Button type="submit" loading={pending} failed={failed} className="justify-self-start">{pending ? t.sending : submitLabel}</Button>
    </form>
  );
}

import { useId, type ReactNode } from 'react';
import { State, type StateProps } from './State';

export type CardProps = StateProps & { title?: string; level?: 2 | 3; actions?: ReactNode; children?: ReactNode; className?: string };

export function Card({ title, level = 2, actions, children, className = '', ...state }: CardProps) {
  const id = useId();
  const Heading = level === 2 ? 'h2' : 'h3';
  return (
    <section aria-labelledby={title ? id : undefined} className={`grid min-w-0 content-start gap-3 rounded-card border border-border bg-surface p-5 ${className}`}>
      {(title || actions) && <div className="flex flex-wrap items-center justify-between gap-3">{title && <Heading id={id}>{title}</Heading>}{actions}</div>}
      <State {...state}>{children}</State>
    </section>
  );
}

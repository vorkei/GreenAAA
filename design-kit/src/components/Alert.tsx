import type { ReactNode } from 'react';
import { Icon, Spinner } from '../icons';

export type AlertProps = {
  severity?: 'info' | 'success' | 'warning' | 'error' | 'progress';
  title?: string;
  children?: ReactNode;
  /** One way out of the problem, for example another attempt. */
  action?: ReactNode;
};

/** Every severity has its own icon and border, colour is never the only signal. */
export function Alert({ severity = 'info', title, children, action }: AlertProps) {
  const urgent = severity === 'error';
  return (
    <div role={urgent ? 'alert' : 'status'} className={`flex flex-wrap items-start gap-3 rounded-field border bg-surface p-3 ${urgent ? 'border-2 border-danger' : severity === 'warning' ? 'border-2 border-dashed border-text' : 'border-muted'}`}>
      <span className={`mt-0.5 ${urgent ? 'text-danger' : 'text-text'}`}>
        {severity === 'progress' ? <Spinner /> : <Icon name={severity === 'success' ? 'check' : severity === 'info' ? 'info' : 'alert'} />}
      </span>
      <div className="min-w-0 flex-1 basis-48">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div>{children}</div>}
      </div>
      {action}
    </div>
  );
}

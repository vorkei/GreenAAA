import type { ReactNode } from 'react';

export function StatusMessage({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <p className={error ? 'message error' : 'message'} role={error ? 'alert' : 'status'}>{children}</p>;
}

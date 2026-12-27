import type { ReactNode } from 'react';

export function AppHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="app-header">
      <div>
        <p className="eyebrow">VORKEI</p>
        <h1>{title}</h1>
      </div>
      {children}
    </header>
  );
}

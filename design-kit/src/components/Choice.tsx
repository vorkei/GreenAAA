import type { ReactNode } from 'react';

/** The whole row reacts to touch, not only the small square. */
export function Choice({ children, label, note, disabled = false }: { children: ReactNode; label: ReactNode; note?: ReactNode; disabled?: boolean }) {
  return (
    <label className={`flex min-h-[44px] items-center gap-3 py-1 ${disabled ? 'cursor-not-allowed text-muted' : 'cursor-pointer'}`}>
      {children}
      <span className="min-w-0"><span className="font-semibold">{label}</span>{note && <span className="block text-muted">{note}</span>}</span>
    </label>
  );
}

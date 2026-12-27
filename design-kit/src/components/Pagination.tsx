import { useTexts } from '../texts';
import { Button } from './Button';

export type PaginationProps = { page: number; total: number; onChange: (page: number) => void; disabled?: boolean };

export function Pagination({ page, total, onChange, disabled = false }: PaginationProps) {
  const t = useTexts();
  if (total <= 1) return null;
  return (
    <nav aria-label={t.pages} className="flex items-center gap-3 max-sm:justify-between">
      <Button variant="secondary" icon="left" disabled={disabled || page <= 1} onClick={() => onChange(page - 1)}><span className="sr-only sm:not-sr-only">{t.previous}</span></Button>
      <span role="status" className="tabular-nums">{t.pageOf(page, total)}</span>
      <Button variant="secondary" icon="right" disabled={disabled || page >= total} onClick={() => onChange(page + 1)}><span className="sr-only sm:not-sr-only">{t.next}</span></Button>
    </nav>
  );
}

import { useTexts } from '../texts';

export type SkeletonProps = { width?: string; height?: string; lines?: number };

/** Keeps the space of the coming content, so the page does not jump. */
export function Skeleton({ width = '100%', height = '1em', lines = 1 }: SkeletonProps) {
  const t = useTexts();
  return (
    <span role="status" className="grid gap-3" style={{ width }}>
      <span className="sr-only">{t.loading}</span>
      {Array.from({ length: lines }, (_, index) => (
        <span key={index} aria-hidden="true" className="pulse block rounded-field bg-border" style={{ height, width: lines > 1 && index === lines - 1 ? '60%' : '100%' }} />
      ))}
    </span>
  );
}

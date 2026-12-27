import type { ReactNode } from 'react';
import { useTexts } from '../texts';
import { Alert } from './Alert';
import { Button } from './Button';
import { EmptyState } from './EmptyState';
import { Skeleton } from './Skeleton';

export type StateProps = { loading?: boolean; error?: string; onRetry?: () => void; empty?: boolean; emptyText?: string; emptyAction?: ReactNode };

/** One order of states for every data component: loading, error, empty, content. */
export function State({ loading, error, onRetry, empty, emptyText, emptyAction, lines = 3, children }: StateProps & { lines?: number; children?: ReactNode }) {
  const t = useTexts();
  if (loading) return <Skeleton lines={lines} />;
  if (error) return <Alert severity="error" action={onRetry && <Button variant="secondary" onClick={onRetry}>{t.retry}</Button>}>{error}</Alert>;
  if (empty) return <EmptyState title={emptyText ?? t.empty} action={emptyAction} />;
  return <>{children}</>;
}

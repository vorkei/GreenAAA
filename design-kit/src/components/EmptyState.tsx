import type { ReactNode } from 'react';
import { Icon, type IconName } from '../icons';

export type EmptyStateProps = { title: string; description?: string; action?: ReactNode; icon?: IconName };

export function EmptyState({ title, description, action, icon = 'box' }: EmptyStateProps) {
  return (
    <div className="grid justify-items-start gap-2 rounded-field border border-dashed border-muted p-4">
      <Icon name={icon} className="size-7 text-muted" />
      <p className="font-semibold">{title}</p>
      {description && <p className="max-w-[55ch] text-muted">{description}</p>}
      {action}
    </div>
  );
}

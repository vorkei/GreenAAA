import type { ReactNode } from 'react';
import { Icon } from '../icons';
import { useTexts } from '../texts';
import { Skeleton } from './Skeleton';

export type StatProps = { label: string; value?: ReactNode; trend?: { direction: 'up' | 'down' | 'same'; text: string }; loading?: boolean; unavailable?: boolean };

/** The direction is written in words too. Good or bad is for the author of the text to say. */
export function Stat({ label, value, trend, loading = false, unavailable = false }: StatProps) {
  const t = useTexts();
  return (
    <div className="grid content-start gap-1">
      <dt className="text-muted">{label}</dt>
      <dd className="m-0 grid gap-1">
        <span className="text-[1.75em] font-semibold leading-tight tabular-nums">
          {loading ? <Skeleton width="5ch" height="1.1em" /> : unavailable ? <span className="text-[0.6em] text-muted">{t.unavailable}</span> : value ?? <><span aria-hidden="true">–</span><span className="sr-only">{t.empty}</span></>}
        </span>
        {trend && !loading && !unavailable && <span className="inline-flex items-center gap-1 text-[0.9375em]">{trend.direction !== 'same' && <Icon name={trend.direction} />}<span className="sr-only">{t[trend.direction]}: </span>{trend.text}</span>}
      </dd>
    </div>
  );
}

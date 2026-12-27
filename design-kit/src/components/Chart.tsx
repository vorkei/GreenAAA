import { useId } from 'react';
import { useTexts } from '../texts';
import { State, type StateProps } from './State';

export type ChartProps = StateProps & { title: string; /** One sentence with the main point of the chart. */ summary: string; data: { label: string; value: number }[]; format?: (value: number) => string; axisLabel: string };

function scale(highest: number, whole: boolean): number[] {
  const rough = highest / 4 || 1;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 10].map(value => value * power).find(value => value * 4 >= highest && (!whole || Number.isInteger(value))) ?? rough;
  return [0, 1, 2, 3, 4].map(index => index * step);
}

/** A bar chart from zero. The same numbers are always available as a table. */
export function Chart({ title, summary, data, format = value => value.toLocaleString('sk-SK'), axisLabel, ...state }: ChartProps) {
  const t = useTexts();
  const id = useId();
  const ticks = scale(Math.max(0, ...data.map(item => item.value)), data.every(item => Number.isInteger(item.value)));
  const top = ticks[ticks.length - 1];
  return (
    <figure className="m-0 grid min-w-0 gap-3" aria-labelledby={`${id}-title`}>
      <figcaption><span id={`${id}-title`} className="font-semibold">{title}</span><span className="block text-muted">{summary}</span></figcaption>
      <State empty={data.length === 0} lines={5} {...state}>
        <div aria-hidden="true" className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2">
          <span className="col-span-2 pb-2 text-[0.875rem] text-muted">{axisLabel}</span>
          <div className="relative h-48">{ticks.map(tick => <span key={tick} className="absolute right-0 -translate-y-1/2 whitespace-nowrap text-[0.8125rem] tabular-nums text-muted" style={{ top: `${100 - tick / top * 100}%` }}>{format(tick)}</span>)}<span className="invisible whitespace-nowrap text-[0.8125rem] tabular-nums">{format(top)}</span></div>
          <div className="relative h-48">
            {ticks.map(tick => <span key={tick} className={`absolute inset-x-0 border-t ${tick === 0 ? 'border-muted' : 'border-border'}`} style={{ top: `${100 - tick / top * 100}%` }} />)}
            <div className="absolute inset-0 flex items-end gap-2 px-1">
              {data.map(item => <span key={item.label} className="mx-auto w-full max-w-14 bg-accent" style={{ height: `${item.value / top * 100}%` }} />)}
            </div>
          </div>
          <span />
          <div className="flex gap-2 px-1 pt-2">{data.map(item => <span key={item.label} className="min-w-0 flex-1 text-center text-[0.8125rem] leading-tight [overflow-wrap:anywhere]">{item.label}</span>)}</div>
        </div>
        <details>
          <summary className="inline-flex min-h-[44px] items-center gap-2 font-semibold underline underline-offset-4">{t.chartData}</summary>
          <table className="w-full max-w-md text-left">
            <thead><tr className="border-b border-border"><th scope="col" className="py-2">{title}</th><th scope="col" className="py-2 text-right">{t.value}</th></tr></thead>
            <tbody>{data.map(item => <tr key={item.label} className="border-b border-border"><th scope="row" className="py-2 font-normal">{item.label}</th><td className="py-2 text-right tabular-nums">{format(item.value)}</td></tr>)}</tbody>
          </table>
        </details>
      </State>
    </figure>
  );
}

import type { Classes } from '../names';

const button = 'justify-self-start min-h-11 px-4 py-2 border rounded-(--k-radius-control) font-semibold cursor-pointer';
export const c: Classes = {
  page: 'min-h-dvh bg-(--k-bg) text-(--k-text) [font-family:var(--k-font-body)] text-(length:--k-body) leading-normal',
  header: 'bg-(--k-surface) border-b border-(--k-border)', bar: 'flex items-center justify-between max-w-[1200px] mx-auto px-4 py-2', brand: 'font-semibold',
  nav: 'flex gap-1', navLink: 'flex items-center min-h-11 px-3 font-semibold hover:underline', main: 'grid gap-6 max-w-[1200px] mx-auto px-4 py-8',
  h1: 'text-(length:--k-h1) leading-[1.1] font-[650]', h2: 'text-(length:--k-h2) leading-tight font-[650]',
  card: 'grid gap-4 min-w-0 p-5 bg-(--k-surface) border border-(--k-border) rounded-(--k-radius-card)', field: 'grid gap-1.5', label: 'font-semibold',
  input: 'w-full min-h-11 px-3 py-2 bg-(--k-surface) border border-(--k-muted) rounded-(--k-radius-control) aria-invalid:border-(--k-danger)', error: 'text-(--k-danger) font-semibold',
  button: `${button} border-transparent bg-(--k-accent) text-(--k-accent-text) hover:brightness-110`, secondary: `${button} bg-(--k-surface) border-(--k-muted) hover:bg-(--k-bg)`,
  scroll: 'max-w-full overflow-x-auto', table: 'w-full text-left', headRow: 'border-b-2 border-(--k-border)', row: 'border-b border-(--k-border)',
  th: 'px-3 py-2.5 whitespace-nowrap font-semibold', thNumber: 'px-3 py-2.5 whitespace-nowrap font-semibold text-right tabular-nums', td: 'px-3 py-2.5', tdNumber: 'px-3 py-2.5 text-right tabular-nums',
  chart: 'flex items-end gap-2 h-48 border-b border-(--k-muted)', column: 'flex flex-1 items-end justify-center h-full', barItem: 'block w-full max-w-14 bg-(--k-accent)', days: 'flex gap-2', day: 'flex-1 text-center',
  dialog: 'w-[min(32rem,calc(100vw-2rem))] m-auto p-5 bg-(--k-surface) text-(--k-text) border border-(--k-border) rounded-(--k-radius-card) backdrop:bg-black/60', muted: 'text-(--k-muted)', actions: 'flex flex-wrap justify-end gap-3 mt-4',
};

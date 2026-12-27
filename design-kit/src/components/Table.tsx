import type { ReactNode } from 'react';
import { Icon } from '../icons';
import { useTexts } from '../texts';
import { State, type StateProps } from './State';

export type Column<Row> = { key: string; label: string; cell: (row: Row) => ReactNode; sortable?: boolean; numeric?: boolean };
export type Sort = { key: string; direction: 'ascending' | 'descending' };
export type TableProps<Row> = StateProps & {
  caption: string;
  columns: Column<Row>[];
  rows: Row[];
  rowId: (row: Row) => string;
  sort?: Sort;
  onSort?: (sort: Sort) => void;
  selected?: string[];
  onSelect?: (ids: string[]) => void;
};

/** A wide table scrolls inside its own region, the page never slides sideways. */
export function Table<Row>({ caption, columns, rows, rowId, sort, onSort, selected, onSelect, ...state }: TableProps<Row>) {
  const t = useTexts();
  const ids = rows.map(rowId);
  const all = ids.length > 0 && ids.every(id => selected?.includes(id));
  const check = 'grid size-[44px] cursor-pointer place-items-center';
  return (
    <State empty={rows.length === 0} {...state}>
      <div role="region" aria-label={caption} tabIndex={0} className="scroll-hint max-w-full overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b-2 border-border">
              {onSelect && <th scope="col" className="w-[44px]"><label className={check}><span className="sr-only">{t.selectAll}</span><input type="checkbox" className="size-5" checked={all} ref={input => { if (input) input.indeterminate = !all && ids.some(id => selected?.includes(id)); }} onChange={() => onSelect(all ? [] : ids)} /></label></th>}
              {columns.map(column => {
                const active = sort?.key === column.key;
                return (
                  <th key={column.key} scope="col" aria-sort={active ? sort.direction : undefined} className={`whitespace-nowrap px-3 py-1 font-semibold ${column.numeric ? 'text-right' : ''}`}>
                    {column.sortable && onSort
                      ? <button type="button" aria-label={t.sortBy(column.label)} className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1 rounded-field" onClick={() => onSort({ key: column.key, direction: active && sort.direction === 'ascending' ? 'descending' : 'ascending' })}>{column.label}<Icon name={active ? sort.direction === 'ascending' ? 'up' : 'down' : 'sort'} /></button>
                      : column.label}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map(row => {
              const id = rowId(row);
              const chosen = selected?.includes(id) ?? false;
              return (
                <tr key={id} className={`border-b border-border ${chosen ? 'bg-bg' : ''}`}>
                  {onSelect && <td><label className={check}><span className="sr-only">{t.selectRow(id)}</span><input type="checkbox" className="size-5" checked={chosen} onChange={() => onSelect(chosen ? selected!.filter(item => item !== id) : [...selected ?? [], id])} /></label></td>}
                  {columns.map(column => <td key={column.key} className={`px-3 py-2.5 ${column.numeric ? 'whitespace-nowrap text-right tabular-nums' : ''}`}>{column.cell(row)}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </State>
  );
}

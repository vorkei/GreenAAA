import type { ColumnId, Task } from './types';

export const initialTasks: Task[] = [
  { id: 'police', name: 'Police', column: 'rozpracovano' },
  { id: 'stul', name: 'Stůl', column: 'ceka' },
];

export const columnLabels: Record<ColumnId, string> = {
  ceka: 'Čeká',
  rozpracovano: 'Rozpracováno',
  hotovo: 'Hotovo',
};

import type { Shift } from './types';

export const initialShifts: Shift[] = [
  { id: 'N1', start: '22:00', end: '06:00', overnight: true },
  { id: 'D1', start: '08:00', end: '16:00', overnight: false },
];

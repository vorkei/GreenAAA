import type { Assignment, Shift } from './types';

export const shifts: Shift[] = [
  { id: 'morning', name: 'Morning', capacity: 2 },
  { id: 'evening', name: 'Evening', capacity: 3 },
];
export const initialAssignments: Assignment[] = [
  { volunteer: 'A', shiftId: 'morning' },
  { volunteer: 'B', shiftId: 'morning' },
  { volunteer: 'C', shiftId: 'evening' },
];

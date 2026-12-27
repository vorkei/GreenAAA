import type { Goal, Pledge } from './types';

export const initialGoal: Goal = { name: 'Community garden', target: 100 };

export const initialPledges: Pledge[] = [
  { id: 'P1', amount: 20 },
  { id: 'P2', amount: 30 },
];

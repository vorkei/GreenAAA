import type { BreakState } from './types';

export const breakSeconds = 10 * 60;

export const initialBreak: BreakState = { remaining: breakSeconds, running: false, deadline: null, notifications: [] };

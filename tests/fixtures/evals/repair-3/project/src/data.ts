import type { Pomodoro } from './types';

export const BLOCK_SECONDS = 25 * 60;
export const initialTimer: Pomodoro = { remaining: BLOCK_SECONDS, deadline: null, history: [] };

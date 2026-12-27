import type { PomodoroState } from './types';

export const blockSeconds = 25 * 60;

export const initialPomodoro: PomodoroState = { remaining: blockSeconds, running: false, deadline: null, completed: 0, history: [] };

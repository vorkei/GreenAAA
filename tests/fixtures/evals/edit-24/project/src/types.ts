export type Workout = { rounds: number; exercise: number; rest: number; startedAt: number | null };
export type WorkoutView = { phase: 'Ready' | 'Exercise' | 'Rest' | 'Finished'; left: number; completed: number };

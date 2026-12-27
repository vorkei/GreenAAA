import { useEffect, useState } from 'react';
import { defaultWorkout } from './data';
import type { Workout, WorkoutView } from './types';
import { usePersistentState } from './usePersistentState';

function viewAt(workout: Workout, now: number): WorkoutView {
  if (workout.startedAt === null) return { phase: 'Ready', left: workout.exercise, completed: 0 };
  const elapsed = Math.max(0, Math.floor((now - workout.startedAt) / 1000));
  const cycle = workout.exercise + workout.rest;
  if (elapsed >= workout.rounds * cycle) return { phase: 'Finished', left: 0, completed: workout.rounds };
  const position = elapsed % cycle;
  const completed = Math.floor(elapsed / cycle);
  return position < workout.exercise
    ? { phase: 'Exercise', left: workout.exercise - position, completed }
    : { phase: 'Rest', left: cycle - position, completed };
}

export function useWorkout() {
  const [workout, setWorkout] = usePersistentState<Workout>('eval-edit-24-workout', defaultWorkout);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (workout.startedAt === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [workout.startedAt]);
  const start = () => {
    const time = Date.now();
    setNow(time);
    setWorkout({ ...workout, startedAt: time });
  };
  const reset = () => setWorkout({ ...workout, exercise: 20, startedAt: null });
  const setRounds = (rounds: number) => {
    if (workout.startedAt === null && Number.isInteger(rounds) && rounds >= 1 && rounds <= 20) setWorkout({ ...workout, rounds });
  };
  return { workout, view: viewAt(workout, now), start, reset, setRounds };
}

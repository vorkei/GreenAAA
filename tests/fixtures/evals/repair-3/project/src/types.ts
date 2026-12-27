export type Session = { id: number; minutes: number };
export type Pomodoro = { remaining: number; deadline: number | null; history: Session[] };

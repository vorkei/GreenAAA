export type EvalStatus = 'PASS' | 'FAIL' | 'NOT TESTED' | 'BLOCKED';

export function meetsExpectation(actual: EvalStatus, expected: EvalStatus): boolean {
  return actual === expected;
}

export function isToolStatus(status: EvalStatus): boolean {
  return status === 'NOT TESTED' || status === 'BLOCKED';
}

export class EvalToolError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EvalToolError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

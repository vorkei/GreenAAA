export type EvalStatus = 'PASS' | 'FAIL' | 'NOT TESTED' | 'BLOCKED';

export function meetsExpectation(actual: EvalStatus, expected: EvalStatus): boolean {
  return actual === expected;
}

export function isToolStatus(status: EvalStatus): boolean {
  return status === 'NOT TESTED' || status === 'BLOCKED';
}

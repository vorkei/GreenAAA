import { describe, expect, it } from 'vitest';
import { expectation } from '../../../tools/evals/run-browser-checks';
import { AmbiguousCheckError, ambiguous, numericValues } from '../../../tools/evals/browser-checks/helpers';

describe('browser check contract', () => {
  it('never converts NOT TESTED to PASS', () => {
    expect(expectation('NOT TESTED', 'PASS')).toBe('NOT TESTED');
    expect(expectation('PASS', 'NOT TESTED')).toBe('NOT TESTED');
    expect(expectation('FAIL', 'FAIL')).toBe('PASS');
    expect(expectation('PASS', 'FAIL')).toBe('FAIL');
  });

  it('has an explicit ambiguity error and compares numeric values rather than formats', () => {
    expect(() => ambiguous('two possible controls')).toThrow(AmbiguousCheckError);
    expect(numericValues('50.00 €; 50,00 €; 50 €')).toEqual([50, 50, 50]);
  });
});

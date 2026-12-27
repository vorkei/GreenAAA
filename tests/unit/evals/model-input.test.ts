import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { assertModelInputSafe, createModelInput, type ModelInput } from '../../../tools/evals/model-input';

const root = resolve(import.meta.dirname, '../../..');

describe('model input privacy', () => {
  it('passes only prompt and project files, never cause, checks or reference', () => {
    const dataset = JSON.parse(readFileSync(join(root, 'server/evals/generation/cases.json'), 'utf8')) as { cases: { id: string; prompt: string; baseline: { cause?: string } | null; checks: { action: string; expect: string }[] }[] };
    const caseItem = dataset.cases.find(item => item.id === 'repair-2')!;
    const input = createModelInput(caseItem.prompt, join(root, 'tests/fixtures/evals/repair-2/project'));
    const reference = readFileSync(join(root, 'tests/fixtures/evals/repair-2/reference/src/useTimer.ts'), 'utf8');
    const secrets = [caseItem.baseline?.cause ?? '', ...caseItem.checks.flatMap(check => [check.action, check.expect]), reference];
    expect(() => assertModelInputSafe(input, secrets)).not.toThrow();
    expect(input.prompt).toBe(caseItem.prompt);
    expect(input.files.some(file => file.path === 'fixture.json')).toBe(false);
    expect(input.files.some(file => file.path.startsWith('reference/'))).toBe(false);
    expect(JSON.stringify(input)).not.toContain(caseItem.baseline?.cause);
    expect(JSON.stringify(input)).not.toContain(caseItem.checks[0].action);
  });

  it('rejects a leaked secret and forbidden metadata keys', () => {
    expect(() => assertModelInputSafe({ prompt: 'p', files: [{ path: 'App.tsx', content: 'secret-cause' }] }, ['secret-cause'])).toThrow(/protected/);
    const leaked = { prompt: 'p', files: [], baseline: { cause: 'secret' } } as unknown as ModelInput;
    expect(() => assertModelInputSafe(leaked)).toThrow(/forbidden field/);
  });
});

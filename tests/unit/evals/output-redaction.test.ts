/* @vitest-environment node */
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installAndBuild } from '../../../tools/evals/browser-checks/archive';
import { run } from '../../../tools/evals/build-fixture';
import { childEnv, publicOutput } from '../../../tools/evals/redact';
import { printed, resultRecord } from '../../../tools/evals/run-browser-checks';

/* All values are synthetic. */
const token = 'ghp_' + 'A1b2'.repeat(6);
const canaries = {
  token,
  key: '-----BEGIN PRIVATE KEY-----\nSYNTHETICKEYBODY\n-----END PRIVATE KEY-----',
  email: 'synthetic@example.test',
  iban: 'SK31 1200 0000 1987 4263 7541',
  env: 'SYNTHETIC-plain-value-7f3a',
};
const forbidden = [token, 'SYNTHETICKEYBODY', canaries.email, '1987 4263', canaries.env];
const all = Object.values(canaries).join('\n');
const clean = (text: string) => { for (const value of forbidden) expect(text).not.toContain(value); };

beforeEach(() => { vi.stubEnv('SYNTHETIC_API_KEY', canaries.env); });
afterEach(() => { vi.unstubAllEnvs(); });

describe('public output', () => {
  it('hides keys, values from the environment, e-mails and IBANs, and keeps the rest', () => {
    const text = publicOutput(`src/App.tsx(3,7): error TS2322\n${all}\nCena 1200 €, 27. 12. 2026`);
    clean(text);
    expect(text).toContain('src/App.tsx(3,7): error TS2322');
    expect(text).toContain('Cena 1200 €, 27. 12. 2026');
    expect(text).toContain('[REDACTED]');
  });

  it('hides before it shortens, so a cut value cannot slip through at either end', () => {
    for (let size = 1; size <= token.length; size += 1) {
      expect(publicOutput('x'.repeat(50) + ' ' + token, { limit: 51 + size })).not.toMatch(/ghp_|A1b2/);
      expect(publicOutput(token + ' ' + 'x'.repeat(50), { limit: 51 + size, tail: true })).not.toMatch(/ghp_|A1b2/);
    }
    expect(publicOutput('x'.repeat(99), { limit: 10 }).length).toBeLessThan(40);
  });
});

describe('tools started on a tested app', () => {
  it('do not receive secrets from the environment', () => {
    const env = childEnv();
    expect(env.PATH).toBe(process.env.PATH);
    expect(Object.values(env)).not.toContain(canaries.env);
    vi.stubEnv('HTTPS_PROXY', 'http://user:pass@proxy.test');
    expect(childEnv().HTTPS_PROXY).toBeUndefined();
    expect(childEnv({ network: true }).HTTPS_PROXY).toBe('http://user:pass@proxy.test');
  });

  it('build-fixture: neither the environment nor printed secrets reach the output', () => {
    const script = `console.log(${JSON.stringify(all)}); console.error('ENV=' + process.env.SYNTHETIC_API_KEY); process.exit(2)`;
    const result = run(process.execPath, ['-e', script], process.cwd());
    expect(result.code).toBe(2);
    expect(result.output).toContain('ENV=undefined');
    clean(result.output);
  });

  it('archive: a failed build reports the reason without secrets', async () => {
    const script = `node -e "console.log(Buffer.from('${Buffer.from(all).toString('base64')}','base64').toString());console.log('ENV='+process.env.SYNTHETIC_API_KEY);process.exit(1)"`;
    const error = await installAndBuild({ 'package.json': JSON.stringify({ name: 'x', version: '1.0.0', scripts: { build: script } }) }).then(() => null, (reason: Error) => reason);
    expect(error?.message).toContain('npm run build failed');
    expect(error?.message).toContain('ENV=undefined');
    clean(error!.message);
  }, 60_000);
});

describe('browser check records', () => {
  const loaded = { id: 'edit-1', fixture: { kind: 'edit', expected: {} }, definition: { checks: [{ action: 'Klikni', regression: true }] } } as never;

  it('hides secrets in the error and in the page text', () => {
    const record = resultRecord(loaded, 'project', 0, 'FAIL', `RESULT MISMATCH: ${all}`, `Objednávky\n${all}`);
    expect(record).toMatchObject({ actual: 'FAIL', expected: 'PASS', expectationMet: false });
    expect(record.output).toContain('RESULT MISMATCH:');
    clean(JSON.stringify(record));
    expect(printed(record, false)).toContain('Objednávky');
  });

  it('leaves the page text out of JSON', () => {
    const record = resultRecord(loaded, 'project', 0, 'PASS', '', 'Objednávky');
    expect(printed(record, true)).not.toContain('Objednávky');
    expect(JSON.parse(printed(record, true))).toMatchObject({ caseId: 'edit-1', index: 0, actual: 'PASS' });
  });
});

it('top-level errors are hidden too', () => {
  const root = resolve(__dirname, '../../..');
  for (const script of ['build-fixture.ts', 'run-browser-checks.ts', 'run-evals.ts']) {
    const result = spawnSync(join(root, 'node_modules/.bin/tsx'), [`tools/evals/${script}`, `--mode=${token} ${canaries.email}`, '--case=repair-1'], { cwd: root, encoding: 'utf8' });
    expect(result.status).not.toBe(0);
    expect(result.stdout + result.stderr).toContain('BLOCKED');
    clean(result.stdout + result.stderr);
  }
}, 60_000);

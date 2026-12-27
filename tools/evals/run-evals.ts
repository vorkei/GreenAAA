import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { z } from 'zod';
import { createModelInput, assertModelInputSafe, modelInputDigest, type FileHash } from './model-input';
import { publicError } from './redact';
import { publicAttempt, summarizeAttempts, type AttemptRecord, type EvalStatus } from './metrics';

type Case = {
  id: string;
  kind: 'edit' | 'repair';
  prompt: string;
  baseline: { cause?: string } | null;
  checks: { action: string; expect: string; regression: boolean }[];
};
type JsonRecord = Record<string, unknown>;

const root = resolve(import.meta.dirname, '../..');
const fixturesRoot = join(root, 'tests/fixtures/evals');
const reportsRoot = join(root, 'docs/reports');
const cases = (JSON.parse(readFileSync(join(root, 'server/evals/generation/cases.json'), 'utf8')) as { cases: Case[] }).cases;
const modules = join(root, 'node_modules');
const tsx = join(modules, '.bin', 'tsx');

function runJson(script: string, args: string[]): { code: number; records: JsonRecord[]; output: string } {
  const result = spawnSync(tsx, [join(root, 'tools/evals', script), ...args], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
    env: { ...process.env, NO_COLOR: '1' },
  });
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  const records: JsonRecord[] = [];
  for (const line of (result.stdout ?? '').split(/\r?\n/)) {
    if (!line.startsWith('{')) continue;
    try { records.push(JSON.parse(line) as JsonRecord); }
    catch { /* Human diagnostics are retained in output. */ }
  }
  return { code: result.status ?? 1, records, output: output.trim() };
}

function status(value: unknown): EvalStatus {
  return value === 'PASS' || value === 'FAIL' || value === 'NOT TESTED' || value === 'BLOCKED' ? value : 'NOT TESTED';
}

function aggregateStatus(records: JsonRecord[]): EvalStatus {
  if (!records.length) return 'NOT TESTED';
  const values = records.map(record => status(record.actual));
  if (values.includes('BLOCKED')) return 'BLOCKED';
  if (values.includes('FAIL')) return 'FAIL';
  if (values.includes('NOT TESTED')) return 'NOT TESTED';
  return 'PASS';
}

function referenceSecrets(id: string): string[] {
  const read = (directory: string): string[] => readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? read(path) : [readFileSync(path, 'utf8')];
  });
  const fixtureRoot = join(fixturesRoot, id);
  if (!existsSync(fixtureRoot)) return [];
  return readdirSync(fixtureRoot, { withFileTypes: true }).flatMap(entry => {
    if (!entry.isDirectory() || entry.name === 'project') return [];
    return read(join(fixtureRoot, entry.name));
  });
}

function mockAttempt(id: string): { attempt: AttemptRecord; inputSha256: string } {
  const caseItem = cases.find(item => item.id === id);
  if (!caseItem) throw new Error(`Unknown case ${id}`);
  const manifest = JSON.parse(readFileSync(join(fixturesRoot, id, 'fixture.json'), 'utf8')) as { files: FileHash[] };
  const input = createModelInput(caseItem.prompt, join(fixturesRoot, id, 'project'), manifest.files);
  const secrets = [caseItem.baseline?.cause ?? '', ...caseItem.checks.flatMap(check => [check.action, check.expect]), ...referenceSecrets(id)];
  assertModelInputSafe(input, secrets);
  const inputSha256 = modelInputDigest(input);
  const started = Date.now();
  const build = runJson('build-fixture.ts', [`--case=${id}`, '--json']);
  const browser = runJson('run-browser-checks.ts', [`--case=${id}`, '--json']);
  const durationMs = Date.now() - started;
  const buildRecord = build.records[0];
  const checks = browser.records.filter(record => typeof record.index === 'number');
  const buildPass = buildRecord?.typecheck === 'PASS' && buildRecord?.build === 'PASS';
  const regressionChecks = checks.filter(record => record.regression === true);
  const newChecks = checks.filter(record => record.regression === false);
  const regressionStatus = aggregateStatus(regressionChecks);
  const newFeatureStatus = aggregateStatus(newChecks);
  const complete = checks.length === caseItem.checks.length && build.records.length > 0;
  const toolBlocked = [build.output, browser.output].some(output => /BLOCKED/.test(output))
    || aggregateStatus(checks) === 'BLOCKED';
  const behavioralStatus = caseItem.kind === 'edit'
    ? aggregateStatus([...newChecks, ...regressionChecks])
    : aggregateStatus(checks);
  const attemptStatus: EvalStatus = toolBlocked ? 'BLOCKED'
    : !complete ? 'NOT TESTED'
      : !buildPass ? 'FAIL'
        : behavioralStatus;
  return {
    inputSha256,
    attempt: {
      caseId: id,
      kind: caseItem.kind,
      attempt: 1,
      status: attemptStatus,
      regressionStatus,
      newFeatureStatus,
      durationMs,
      mode: 'mock',
    },
  };
}

const statusSchema = z.enum(['PASS', 'FAIL', 'NOT TESTED', 'BLOCKED']);
const recordedSchema = z.object({
  caseId: z.string().refine(id => cases.some(item => item.id === id)),
  kind: z.enum(['edit', 'repair']),
  attempt: z.number().int().positive(),
  status: statusSchema,
  regressionStatus: statusSchema.optional(),
  newFeatureStatus: statusSchema.optional(),
  durationMs: z.number().nonnegative().optional(),
});

/** Errors name the position and the field only: the file may hold keys or personal data, also in the wrong field. */
function readRecorded(path: string): AttemptRecord[] {
  let parsed: unknown;
  const text = readFileSync(path, 'utf8');
  try { parsed = JSON.parse(text); }
  catch { throw new Error('Recorded input is not valid JSON'); }
  const records = Array.isArray(parsed) ? parsed : (parsed as { attempts?: unknown } | null)?.attempts;
  if (!Array.isArray(records) || !records.length) throw new Error('Recorded input must be a non-empty array or an object with attempts[]');
  return records.map((value, index) => {
    const result = recordedSchema.safeParse(value);
    if (!result.success) throw new Error(`Invalid recorded attempt at ${index}: ${[...new Set(result.error.issues.map(issue => String(issue.path[0] ?? 'record')))].join(', ')}`);
    return { ...result.data, mode: 'recorded' };
  });
}

function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character);
}

function htmlReport(mode: string, attempts: AttemptRecord[], metrics: ReturnType<typeof summarizeAttempts>, inputs: { caseId: string; inputSha256: string }[]): string {
  const rows = attempts.map(attempt => `<tr><td>${escapeHtml(attempt.caseId)}</td><td>${escapeHtml(attempt.kind)}</td><td>${attempt.attempt}</td><td>${escapeHtml(attempt.status)}</td><td>${escapeHtml(attempt.regressionStatus)}</td><td>${escapeHtml(attempt.newFeatureStatus)}</td><td>${escapeHtml(attempt.durationMs)}</td></tr>`).join('');
  const inputRows = inputs.map(input => `<tr><td>${escapeHtml(input.caseId)}</td><td><code>${escapeHtml(input.inputSha256)}</code></td></tr>`).join('');
  return `<!doctype html><html lang="sk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>VORKEI eval ${escapeHtml(mode)}</title><style>body{font-family:system-ui,sans-serif;margin:2rem;color:#18181b}table{border-collapse:collapse;width:100%;margin:1rem 0}th,td{border:1px solid #d4d4d8;padding:.5rem;text-align:left}th{background:#f4f4f5}.metric{font-weight:700}</style></head><body><h1>VORKEI eval — ${escapeHtml(mode)}</h1><p>Mock je deterministický no-op model, nie meranie kvality AI. PASS, FAIL, NOT TESTED a BLOCKED sa vykazujú zvlášť; NOT TESTED a BLOCKED sa nikdy nepočítajú ako PASS ani ako chyba AI.</p><h2>Metriky</h2><ul><li class="metric">First-pass: ${metrics.firstPass.pass}/${metrics.firstPass.total}</li><li class="metric">After repair: ${metrics.afterRepair.pass}/${metrics.afterRepair.total}</li><li class="metric">Edit without regression: ${metrics.editWithoutRegression.pass}/${metrics.editWithoutRegression.total}</li><li>Failed cases: ${metrics.failedCases}; NOT TESTED cases: ${metrics.notTestedCases}; BLOCKED cases: ${metrics.blockedCases}</li><li>Time p50/p95: ${metrics.p50Ms ?? 'NOT TESTED'} / ${metrics.p95Ms ?? 'NOT TESTED'} ms</li></ul><h2>Pokusy</h2><table><thead><tr><th>Case</th><th>Kind</th><th>Attempt</th><th>Status</th><th>Regression</th><th>New feature</th><th>ms</th></tr></thead><tbody>${rows}</tbody></table><h2>Model input SHA-256</h2><table><thead><tr><th>Case</th><th>Digest</th></tr></thead><tbody>${inputRows}</tbody></table></body></html>`;
}

function writeReports(mode: string, attempts: AttemptRecord[], inputs: { caseId: string; inputSha256: string }[], outputArg?: string) {
  const base = outputArg ? resolve(root, outputArg) : join(reportsRoot, `evals-${mode}`);
  if (!base.startsWith(`${reportsRoot}/`)) throw new Error('Report output must stay in docs/reports');
  const metrics = summarizeAttempts(attempts);
  const report = { mode, model: mode === 'mock' ? 'mock-no-op' : 'recorded', generatedAt: new Date().toISOString(), metrics, attempts: attempts.map(publicAttempt), inputs };
  writeFileSync(`${base}.json`, `${JSON.stringify(report, null, 2)}\n`);
  writeFileSync(`${base}.html`, htmlReport(mode, attempts, metrics, inputs));
  return { base, metrics };
}

async function main() {
  const args = process.argv.slice(2);
  const mode = args.find(arg => arg.startsWith('--mode='))?.slice('--mode='.length) ?? 'mock';
  if (mode === 'live') {
    process.stdout.write('BLOCKED live mode is forbidden; no network call was made.\n');
    process.exitCode = 1;
    return;
  }
  if (mode !== 'mock' && mode !== 'recorded') throw new Error(`Unknown mode ${mode}`);
  const only = args.find(arg => arg.startsWith('--case='))?.slice('--case='.length);
  const outputArg = args.find(arg => arg.startsWith('--output='))?.slice('--output='.length);
  let attempts: AttemptRecord[] = [];
  const inputs: { caseId: string; inputSha256: string }[] = [];
  if (mode === 'recorded') {
    const input = args.find(arg => arg.startsWith('--input='))?.slice('--input='.length);
    if (!input) throw new Error('recorded mode requires --input=<local JSON>');
    attempts = readRecorded(resolve(root, input));
  } else {
    const ids = only ? [only] : readdirSync(fixturesRoot).filter(id => existsSync(join(fixturesRoot, id, 'fixture.json'))).sort();
    for (const id of ids) {
      const result = mockAttempt(id);
      attempts.push(result.attempt);
      inputs.push({ caseId: id, inputSha256: result.inputSha256 });
    }
  }
  const { base, metrics } = writeReports(mode, attempts, inputs, outputArg);
  process.stdout.write(`${JSON.stringify({ mode, report: `${base}.json`, html: `${base}.html`, metrics })}\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
  main().catch(error => { console.error(`BLOCKED ${publicError(error)}`); process.exitCode = 1; });
}

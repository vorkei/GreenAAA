import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

type FixtureDocument = {
  id: string;
  kind: 'edit' | 'repair';
  expected: { projectBuild: 'PASS' | 'FAIL'; referenceBuild: 'PASS' | 'FAIL' | 'NOT TESTED' };
};

type RunResult = {
  caseId: string;
  mode: 'project' | 'reference';
  typecheck: 'PASS' | 'FAIL';
  build: 'PASS' | 'FAIL' | 'NOT TESTED';
  expected: 'PASS' | 'FAIL' | 'NOT TESTED';
  status: 'PASS' | 'FAIL';
  command: string;
  output: string;
};

const root = resolve(import.meta.dirname, '../..');
const fixturesRoot = join(root, 'tests/fixtures/evals');

function modulesPath(): string {
  const candidates = [join(root, 'node_modules'), process.env.GREENAAA_NODE_MODULES].filter((value): value is string => Boolean(value));
  const found = candidates.find(candidate => existsSync(join(candidate, '.bin', 'tsc')) && existsSync(join(candidate, '.bin', 'vite')));
  if (!found) throw new Error('Local node_modules with tsc and vite is required; no install or network fallback is allowed.');
  return found;
}

function run(command: string, args: string[], cwd: string) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', maxBuffer: 12 * 1024 * 1024, env: { ...process.env, NO_COLOR: '1' } });
  return { code: result.status ?? 1, output: `${result.stdout ?? ''}${result.stderr ?? ''}`.trim() };
}

export function buildFixture(caseId: string, reference = false): RunResult {
  const fixtureRoot = join(fixturesRoot, caseId);
  const document = JSON.parse(readFileSync(join(fixtureRoot, 'fixture.json'), 'utf8')) as FixtureDocument;
  if (document.id !== caseId) throw new Error(`Fixture ID mismatch for ${caseId}`);
  if (reference && document.kind !== 'repair') throw new Error(`${caseId} has no reference build`);
  const mode = reference ? 'reference' : 'project';
  const expected = reference ? document.expected.referenceBuild : document.expected.projectBuild;
  const temp = mkdtempSync(join(tmpdir(), `vorkei-${caseId}-${mode}-`));
  const project = join(temp, 'project');
  const modules = modulesPath();
  try {
    cpSync(join(fixtureRoot, 'project'), project, { recursive: true });
    if (reference) cpSync(join(fixtureRoot, 'reference'), project, { recursive: true });
    symlinkSync(modules, join(project, 'node_modules'), 'dir');
    const tsc = run(join(modules, '.bin', 'tsc'), ['--noEmit'], project);
    const typecheck = tsc.code === 0 ? 'PASS' : 'FAIL';
    const vite = typecheck === 'PASS' ? run(join(modules, '.bin', 'vite'), ['build'], project) : { code: 1, output: 'NOT TESTED: typecheck failed' };
    const build = typecheck === 'FAIL' ? 'NOT TESTED' : vite.code === 0 ? 'PASS' : 'FAIL';
    const actual = typecheck === 'FAIL' ? 'FAIL' : build;
    const status = actual === expected ? 'PASS' : 'FAIL';
    const command = `tsc --noEmit && vite build (cwd: temporary ${mode} copy)`;
    const output = [`$ tsc --noEmit\n${tsc.output || '(no output)'}`, `$ vite build\n${vite.output || '(no output)'}`].join('\n');
    return { caseId, mode, typecheck, build, expected, status, command, output };
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

async function main() {
  const args = process.argv.slice(2);
  const only = args.find(arg => arg.startsWith('--case='))?.slice('--case='.length);
  const reference = args.includes('--reference');
  const json = args.includes('--json');
  const ids = only ? [only] : existsSync(fixturesRoot) ? readdirSync(fixturesRoot).filter(id => existsSync(join(fixturesRoot, id, 'fixture.json'))).sort() : [];
  const results: RunResult[] = [];
  for (const id of ids) {
    const document = JSON.parse(readFileSync(join(fixturesRoot, id, 'fixture.json'), 'utf8')) as FixtureDocument;
    results.push(buildFixture(id, false));
    if (reference && document.kind === 'repair') results.push(buildFixture(id, true));
  }
  for (const result of results) {
    if (json) process.stdout.write(`${JSON.stringify(result)}\n`);
    else process.stdout.write(`\n${result.status} ${result.caseId} ${result.mode}: typecheck=${result.typecheck} build=${result.build} expected=${result.expected}\n${result.command}\n${result.output}\n`);
  }
  if (results.some(result => result.status === 'FAIL')) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}

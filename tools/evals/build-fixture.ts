import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import type { BrowserMode } from './browser-checks/types';

type Status = 'PASS' | 'FAIL' | 'NOT TESTED';
type FixtureDocument = {
  id: string;
  kind: 'edit' | 'repair';
  expected: {
    projectBuild: Status;
    referenceBuild?: Status;
    referenceAltBuild?: Status;
    brokenBuild?: Status;
    modes?: Partial<Record<BrowserMode, { build: Status; steps: Status[] }>>;
  };
};

type RunResult = {
  caseId: string;
  mode: BrowserMode;
  typecheck: 'PASS' | 'FAIL';
  build: Status;
  expected: Status;
  status: Status;
  command: string;
  output: string;
};

const root = resolve(import.meta.dirname, '../..');
const fixturesRoot = join(root, 'tests/fixtures/evals');
const modes: BrowserMode[] = ['project', 'reference', 'reference-alt', 'broken'];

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

function expectedBuild(document: FixtureDocument, mode: BrowserMode): Status {
  const fromModes = document.expected.modes?.[mode]?.build;
  if (fromModes) return fromModes;
  if (mode === 'project') return document.expected.projectBuild;
  if (mode === 'reference') return document.expected.referenceBuild ?? 'NOT TESTED';
  if (mode === 'reference-alt') return document.expected.referenceAltBuild ?? 'NOT TESTED';
  return document.expected.brokenBuild ?? 'NOT TESTED';
}

export function buildFixture(caseId: string, mode: BrowserMode | boolean = 'project'): RunResult {
  const normalized = mode === true ? 'reference' : mode === false ? 'project' : mode;
  const fixtureRoot = join(fixturesRoot, caseId);
  const document = JSON.parse(readFileSync(join(fixtureRoot, 'fixture.json'), 'utf8')) as FixtureDocument;
  if (document.id !== caseId) throw new Error(`Fixture ID mismatch for ${caseId}`);
  if (normalized !== 'project' && !existsSync(join(fixtureRoot, normalized))) throw new Error(`${caseId} has no ${normalized} directory`);
  const expected = expectedBuild(document, normalized);
  const temp = mkdtempSync(join(tmpdir(), `vorkei-${caseId}-${normalized}-`));
  const project = join(temp, 'project');
  const modules = modulesPath();
  try {
    cpSync(join(fixtureRoot, 'project'), project, { recursive: true });
    if (normalized !== 'project') cpSync(join(fixtureRoot, normalized), project, { recursive: true });
    symlinkSync(modules, join(project, 'node_modules'), 'dir');
    const tsc = run(join(modules, '.bin', 'tsc'), ['--noEmit'], project);
    const typecheck = tsc.code === 0 ? 'PASS' : 'FAIL';
    const vite = typecheck === 'PASS' ? run(join(modules, '.bin', 'vite'), ['build'], project) : { code: 1, output: 'NOT TESTED: typecheck failed' };
    const build: Status = typecheck === 'FAIL' ? 'NOT TESTED' : vite.code === 0 ? 'PASS' : 'FAIL';
    const actual: Status = typecheck === 'FAIL' ? 'FAIL' : build;
    const status: Status = actual === 'NOT TESTED' ? 'NOT TESTED' : actual === expected ? 'PASS' : 'FAIL';
    const command = `tsc --noEmit && vite build (cwd: temporary ${normalized} copy)`;
    const output = [`$ tsc --noEmit\n${tsc.output || '(no output)'}`, `$ vite build\n${vite.output || '(no output)'}`].join('\n');
    return { caseId, mode: normalized, typecheck, build, expected, status, command, output };
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

async function main() {
  const args = process.argv.slice(2);
  const only = args.find(arg => arg.startsWith('--case='))?.slice('--case='.length);
  const requested = args.find(arg => arg.startsWith('--mode='))?.slice('--mode='.length) as BrowserMode | undefined;
  const allModes = args.includes('--all-modes');
  const reference = args.includes('--reference');
  const json = args.includes('--json');
  if (requested && !modes.includes(requested)) throw new Error(`Unknown mode ${requested}`);
  const ids = only ? [only] : existsSync(fixturesRoot) ? readdirSync(fixturesRoot).filter(id => existsSync(join(fixturesRoot, id, 'fixture.json'))).sort() : [];
  const results: RunResult[] = [];
  for (const id of ids) {
    if (allModes) {
      for (const mode of modes) if (mode === 'project' || existsSync(join(fixturesRoot, id, mode))) results.push(buildFixture(id, mode));
    } else if (requested) results.push(buildFixture(id, requested));
    else {
      results.push(buildFixture(id, 'project'));
      if (reference && existsSync(join(fixturesRoot, id, 'reference'))) results.push(buildFixture(id, 'reference'));
    }
  }
  for (const result of results) {
    if (json) process.stdout.write(`${JSON.stringify(result)}\n`);
    else process.stdout.write(`\n${result.status} ${result.caseId} ${result.mode}: typecheck=${result.typecheck} build=${result.build} expected=${result.expected}\n${result.command}\n${result.output}\n`);
  }
  if (results.some(result => result.status !== 'PASS')) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}

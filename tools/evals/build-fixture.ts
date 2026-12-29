import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import type { BrowserMode } from './browser-checks/types';
import { childEnv, publicError, publicOutput } from './redact';
import { meetsExpectation, type EvalStatus } from './results';

type FixtureDocument = {
  id: string;
  kind: 'edit' | 'repair';
  expected: {
    projectBuild: EvalStatus;
    referenceBuild?: EvalStatus;
    referenceAltBuild?: EvalStatus;
    brokenBuild?: EvalStatus;
    modes?: Record<BrowserMode, { build: EvalStatus; steps: EvalStatus[] }>;
  };
  solutionFiles?: Record<string, unknown>;
};

type RunResult = {
  caseId: string;
  mode: BrowserMode;
  typecheck: EvalStatus;
  build: EvalStatus;
  expected: EvalStatus;
  status: EvalStatus;
  expectationMet: boolean;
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

export function run(command: string, args: string[], cwd: string) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', maxBuffer: 12 * 1024 * 1024, env: childEnv() });
  return {
    code: result.status,
    toolError: Boolean(result.error),
    output: publicOutput(`${result.stdout ?? ''}${result.stderr ?? ''}${result.error?.message ?? ''}`.trim()),
  };
}

function readDocument(caseId: string): FixtureDocument {
  const document = JSON.parse(readFileSync(join(fixturesRoot, caseId, 'fixture.json'), 'utf8')) as FixtureDocument;
  if (document.id !== caseId) throw new Error(`Fixture ID mismatch for ${caseId}`);
  return document;
}

function expectedBuild(document: FixtureDocument, mode: BrowserMode): EvalStatus {
  const fromModes = document.expected.modes?.[mode]?.build;
  if (fromModes) return fromModes;
  if (mode === 'project') return document.expected.projectBuild;
  if (mode === 'reference') return document.expected.referenceBuild ?? 'NOT TESTED';
  if (mode === 'reference-alt') return document.expected.referenceAltBuild ?? 'NOT TESTED';
  if (mode === 'broken') return document.expected.brokenBuild ?? 'NOT TESTED';
  return 'PASS';
}

export function buildFixture(caseId: string, mode: BrowserMode | boolean = 'project'): RunResult {
  const normalized = mode === true ? 'reference' : mode === false ? 'project' : mode;
  if (!/^[a-z0-9][a-z0-9-]*$/.test(normalized)) throw new Error(`Unsafe mode ${normalized}`);
  const fixtureRoot = join(fixturesRoot, caseId);
  const document = readDocument(caseId);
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
    const typecheck: EvalStatus = tsc.toolError ? 'BLOCKED' : tsc.code === 0 ? 'PASS' : 'FAIL';
    const vite = typecheck === 'PASS'
      ? run(join(modules, '.bin', 'vite'), ['build'], project)
      : { code: null, toolError: false, output: 'NOT TESTED: typecheck did not pass' };
    const build: EvalStatus = typecheck !== 'PASS' ? 'NOT TESTED'
      : vite.toolError ? 'BLOCKED'
        : vite.code === 0 ? 'PASS' : 'FAIL';
    const actual: EvalStatus = typecheck === 'BLOCKED' || build === 'BLOCKED' ? 'BLOCKED'
      : typecheck === 'FAIL' || build === 'FAIL' ? 'FAIL'
        : typecheck === 'PASS' && build === 'PASS' ? 'PASS' : 'NOT TESTED';
    const command = `tsc --noEmit && vite build (cwd: temporary ${normalized} copy)`;
    const output = [`$ tsc --noEmit\n${tsc.output || '(no output)'}`, `$ vite build\n${vite.output || '(no output)'}`].join('\n');
    return { caseId, mode: normalized, typecheck, build, expected, status: actual, expectationMet: meetsExpectation(actual, expected), command, output };
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

function allModes(caseId: string): BrowserMode[] {
  const fixtureRoot = join(fixturesRoot, caseId);
  const document = readDocument(caseId);
  const discovered = new Set<string>(['project', ...Object.keys(document.expected.modes ?? {}), ...Object.keys(document.solutionFiles ?? {})]);
  for (const mode of ['reference', 'reference-alt', 'broken']) {
    if (existsSync(join(fixtureRoot, mode))) discovered.add(mode);
  }
  return [...discovered].filter(mode => mode === 'project' || existsSync(join(fixtureRoot, mode)));
}

async function main() {
  const args = process.argv.slice(2);
  const only = args.find(arg => arg.startsWith('--case='))?.slice('--case='.length);
  const requested = args.find(arg => arg.startsWith('--mode='))?.slice('--mode='.length);
  const all = args.includes('--all-modes');
  const reference = args.includes('--reference');
  const json = args.includes('--json');
  if (requested && !/^[a-z0-9][a-z0-9-]*$/.test(requested)) throw new Error(`Unknown mode ${requested}`);
  const ids = only ? [only] : existsSync(fixturesRoot) ? readdirSync(fixturesRoot).filter(id => existsSync(join(fixturesRoot, id, 'fixture.json'))).sort() : [];
  const results: RunResult[] = [];
  for (const id of ids) {
    if (all) {
      for (const mode of allModes(id)) results.push(buildFixture(id, mode));
    } else if (requested) results.push(buildFixture(id, requested));
    else {
      results.push(buildFixture(id, 'project'));
      if (reference && existsSync(join(fixturesRoot, id, 'reference'))) results.push(buildFixture(id, 'reference'));
    }
  }
  for (const result of results) {
    if (json) process.stdout.write(`${JSON.stringify(result)}\n`);
    else process.stdout.write(`\n${result.status} ${result.caseId} ${result.mode}: typecheck=${result.typecheck} build=${result.build} expected=${result.expected} expectationMet=${result.expectationMet}\n${result.command}\n${result.output}\n`);
  }
  const count = (status: EvalStatus) => results.filter(result => result.status === status).length;
  const mismatches = results.filter(result => !result.expectationMet).length;
  process.stdout.write(`SUMMARY builds=${results.length} pass=${count('PASS')} fail=${count('FAIL')} notTested=${count('NOT TESTED')} blocked=${count('BLOCKED')} expectationFailures=${mismatches}\n`);
  if (mismatches || count('BLOCKED')) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
  main().catch(error => { console.error(`BLOCKED ${publicError(error)}`); process.exitCode = 1; });
}

import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn, type ChildProcess } from 'node:child_process';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { chromium, type Browser, type BrowserContext, type Page } from '@playwright/test';
import type { BrowserCase, BrowserCheck, BrowserCheckContext, BrowserMode } from './browser-checks/types';
import { AmbiguousCheckError, visibleText } from './browser-checks/helpers';
import {
  captureControls,
  ControlMissingError,
  ControlUnrecognizedError,
  ResultMismatchError,
  type ControlSnapshot,
  type Locale,
} from './browser-checks/controls';
import { EvalToolError, meetsExpectation, type EvalStatus } from './results';

type ModeExpectation = { build: 'PASS' | 'FAIL'; steps: EvalStatus[] };
type Fixture = {
  id: string;
  kind: 'edit' | 'repair';
  locale: Locale;
  expected: {
    projectBuild?: 'PASS' | 'FAIL';
    projectFailures?: number[];
    modes?: Record<string, ModeExpectation>;
  };
  solutionFiles?: Record<string, unknown>;
};
type Case = { id: string; kind: 'edit' | 'repair'; checks: { action: string; regression: boolean }[] };
type CheckResult = {
  caseId: string;
  mode: BrowserMode;
  index: number;
  name: string;
  regression: boolean;
  actual: EvalStatus;
  expected: EvalStatus;
  status: EvalStatus;
  expectationMet: boolean;
  output: string;
};
type LoadedCase = {
  id: string;
  fixtureRoot: string;
  fixture: Fixture;
  definition: Case;
  browserCase: BrowserCase;
  checks: BrowserCheck[];
};

const root = resolve(import.meta.dirname, '../..');
const fixturesRoot = join(root, 'tests/fixtures/evals');
const cases = (JSON.parse(readFileSync(join(root, 'server/evals/generation/cases.json'), 'utf8')) as { cases: Case[] }).cases;
const systemChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

function modulesPath(): string {
  const candidates = [join(root, 'node_modules'), process.env.GREENAAA_NODE_MODULES].filter((value): value is string => Boolean(value));
  const found = candidates.find(candidate => existsSync(join(candidate, '.bin', 'vite')));
  if (!found) throw new Error('Local Vite installation is required.');
  return found;
}

function freePort(): Promise<number> {
  return new Promise((resolvePort, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') { reject(new Error('No TCP port')); return; }
      const port = address.port;
      server.close(error => error ? reject(error) : resolvePort(port));
    });
  });
}

async function ping(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(700) });
    return response.ok;
  } catch { return false; }
}

async function startVite(project: string, modules: string): Promise<{ baseURL: string; stop: () => Promise<void>; logs: () => string }> {
  const port = await freePort();
  const child: ChildProcess = spawn(join(modules, '.bin', 'vite'), ['--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    cwd: project,
    env: { ...process.env, NO_COLOR: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let logs = '';
  child.stdout?.on('data', chunk => { logs += String(chunk); });
  child.stderr?.on('data', chunk => { logs += String(chunk); });
  const baseURL = `http://127.0.0.1:${port}/`;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (await ping(baseURL)) return {
      baseURL,
      logs: () => logs,
      stop: async () => {
        if (child.exitCode === null && child.signalCode === null) {
          child.kill('SIGTERM');
          await Promise.race([once(child, 'exit'), new Promise(resolveStop => setTimeout(resolveStop, 2000))]);
          if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
        }
      },
    };
    if (child.exitCode !== null) break;
    await new Promise(resolveWait => setTimeout(resolveWait, 100));
  }
  child.kill('SIGTERM');
  throw new Error(`Vite did not start.\n${logs}`);
}

async function launchBrowser(): Promise<Browser> {
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ?? (existsSync(systemChrome) ? systemChrome : undefined);
  return chromium.launch({ headless: true, executablePath, args: ['--no-sandbox'] });
}

async function startFixtureServer(id: string, mode: BrowserMode, modules: string) {
  const fixtureRoot = join(fixturesRoot, id);
  const temp = mkdtempSync(join(tmpdir(), `vorkei-browser-${id}-${mode.replace(/[^a-z0-9-]/gi, '-')}-`));
  const project = join(temp, 'project');
  let server: { baseURL: string; stop: () => Promise<void>; logs: () => string } | undefined;
  try {
    cpSync(join(fixtureRoot, 'project'), project, { recursive: true });
    if (mode !== 'project') {
      const overlay = join(fixtureRoot, mode);
      if (!existsSync(overlay)) throw new Error(`Missing ${mode} directory for ${id}`);
      cpSync(overlay, project, { recursive: true });
    }
    symlinkSync(modules, join(project, 'node_modules'), 'dir');
    server = await startVite(project, modules);
    return {
      baseURL: server.baseURL,
      stop: async () => {
        try { if (server) await server.stop(); } finally { rmSync(temp, { recursive: true, force: true }); }
      },
    };
  } catch (error) {
    if (server) await server.stop().catch(() => undefined);
    rmSync(temp, { recursive: true, force: true });
    throw error;
  }
}

async function openReadyPage(browser: Browser, baseURL: string, allowEmpty = false): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(2500);
    await page.goto(baseURL, { waitUntil: 'domcontentloaded' });
    if (!allowEmpty) await page.waitForFunction(() => Boolean(document.body?.innerText.trim()), undefined, { timeout: 5000 });
    await page.evaluate(() => new Promise<void>(resolveFrame => requestAnimationFrame(() => requestAnimationFrame(() => resolveFrame()))));
    return { context, page };
  } catch (error) {
    await context.close().catch(() => undefined);
    throw error;
  }
}

async function captureBaseline(browser: Browser, id: string, modules: string, allowEmpty = false): Promise<ControlSnapshot> {
  const server = await startFixtureServer(id, 'project', modules);
  let opened: { context: BrowserContext; page: Page } | undefined;
  try {
    opened = await openReadyPage(browser, server.baseURL, allowEmpty);
    return await captureControls(opened.page);
  } finally {
    if (opened) await opened.context.close().catch(() => undefined);
    await server.stop().catch(() => undefined);
  }
}

export class CheckToolTimeoutError extends Error {
  constructor() { super('Check exceeded 15 seconds; tool timeout is BLOCKED, not an AI failure.'); }
}

export function classifyCheckError(error: unknown): { actual: EvalStatus; output: string } {
  const output = error instanceof Error ? error.message : String(error);
  if (error instanceof ControlMissingError) return { actual: 'FAIL', output: `CONTROL MISSING: ${output}` };
  if (error instanceof ResultMismatchError) return { actual: 'FAIL', output: `RESULT MISMATCH: ${output}` };
  if (error instanceof ControlUnrecognizedError || error instanceof AmbiguousCheckError) return { actual: 'NOT TESTED', output };
  if (error instanceof CheckToolTimeoutError || error instanceof EvalToolError) return { actual: 'BLOCKED', output };
  if (/Target closed|Page crashed|Browser has been closed|ECONNREFUSED|net::|Vite did not start/i.test(output)) {
    return { actual: 'BLOCKED', output };
  }
  if (/Timeout \d+ms exceeded|Check exceeded|waitForEvent.*timed out/i.test(output)) {
    return {
      actual: 'NOT TESTED',
      output: `${output}\nA locator/assertion timeout alone is not proof of FAIL; accessible controls must be classified.`,
    };
  }
  return { actual: 'FAIL', output: output || 'Check returned a wrong result.' };
}

async function executeCheck(page: Page, check: BrowserCheck, baseURL: string, context: BrowserCheckContext): Promise<{ actual: EvalStatus; output: string }> {
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      check.run(page, baseURL, context),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new CheckToolTimeoutError()), 15_000); }),
    ]);
    return { actual: 'PASS', output: '' };
  } catch (error) {
    return classifyCheckError(error);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function loadCase(id: string): Promise<LoadedCase> {
  const fixtureRoot = join(fixturesRoot, id);
  const fixture = JSON.parse(readFileSync(join(fixtureRoot, 'fixture.json'), 'utf8')) as Fixture;
  const definition = cases.find(item => item.id === id);
  if (!definition) throw new Error(`Missing case ${id}`);
  const modulePath = join(root, 'tools/evals/browser-checks', `${id}.ts`);
  if (!existsSync(modulePath)) throw new Error(`Missing browser checks ${id}`);
  const browserCase = (await import(pathToFileURL(modulePath).href) as { default: BrowserCase }).default;
  const checks = browserCase.sequence ?? browserCase.checks;
  if (browserCase.caseId !== id || checks.length !== definition.checks.length) throw new Error(`Browser check contract mismatch ${id}`);
  return { id, fixtureRoot, fixture, definition, browserCase, checks };
}

function expectedStep(loaded: LoadedCase, mode: BrowserMode, index: number): EvalStatus {
  const fromFixture = loaded.fixture.expected.modes?.[mode]?.steps[index];
  if (fromFixture) return fromFixture;
  const source = loaded.definition.checks[index];
  if (mode === 'project') {
    if (loaded.fixture.kind === 'repair') return loaded.fixture.expected.projectFailures?.includes(index) ? 'FAIL' : 'PASS';
    return source.regression ? 'PASS' : 'FAIL';
  }
  if (mode.startsWith('broken')) return source.regression ? 'FAIL' : 'PASS';
  return 'PASS';
}

function resultRecord(
  loaded: LoadedCase,
  mode: BrowserMode,
  index: number,
  actual: EvalStatus,
  output: string,
  snapshot = '',
): CheckResult {
  const source = loaded.definition.checks[index];
  const expected = expectedStep(loaded, mode, index);
  return {
    caseId: loaded.id,
    mode,
    index,
    name: source.action,
    regression: source.regression,
    actual,
    expected,
    status: actual,
    expectationMet: meetsExpectation(actual, expected),
    output: [output, snapshot && `VISIBLE TEXT:\n${snapshot}`].filter(Boolean).join('\n'),
  };
}

async function pageSnapshot(page: Page | undefined): Promise<string> {
  if (!page) return '';
  try { return (await visibleText(page)).slice(0, 800); } catch { return ''; }
}

async function runSequence(browser: Browser, loaded: LoadedCase, mode: BrowserMode, baseURL: string, baseline: ControlSnapshot, allowEmpty: boolean): Promise<CheckResult[]> {
  const results: CheckResult[] = [];
  let shared: { context: BrowserContext; page: Page } | undefined;
  let dependencyBlocked = false;
  const checkContext: BrowserCheckContext = { mode, locale: loaded.fixture.locale, baseline };
  const closeShared = async () => {
    if (shared) await shared.context.close().catch(() => undefined);
    shared = undefined;
  };

  try {
    for (let index = 0; index < loaded.checks.length; index += 1) {
      const check = loaded.checks[index];
      const source = loaded.definition.checks[index];
      const fresh = source.regression || check.independent === true;
      if (fresh) await closeShared();

      if (!fresh && dependencyBlocked) {
        results.push(resultRecord(loaded, mode, index, 'NOT TESTED', 'Dependent step skipped: an earlier step did not PASS.'));
        continue;
      }

      let opened: { context: BrowserContext; page: Page } | undefined;
      try {
        if (fresh) opened = await openReadyPage(browser, baseURL, allowEmpty);
        else {
          if (!shared) shared = await openReadyPage(browser, baseURL, allowEmpty);
          opened = shared;
        }
        const executed = await executeCheck(opened.page, check, baseURL, checkContext);
        const snapshot = await pageSnapshot(opened.page);
        results.push(resultRecord(loaded, mode, index, executed.actual, executed.output, snapshot));
        dependencyBlocked = executed.actual !== 'PASS';
      } catch (error) {
        const output = error instanceof Error ? error.message : String(error);
        results.push(resultRecord(loaded, mode, index, 'BLOCKED', `Browser/page tool failure: ${output}`));
        dependencyBlocked = true;
      } finally {
        if (fresh && opened) await opened.context.close().catch(() => undefined);
      }
    }
  } finally {
    await closeShared();
  }
  return results;
}

async function runLegacy(browser: Browser, loaded: LoadedCase, mode: BrowserMode, baseURL: string, baseline: ControlSnapshot, allowEmpty: boolean): Promise<CheckResult[]> {
  const results: CheckResult[] = [];
  const checkContext: BrowserCheckContext = { mode, locale: loaded.fixture.locale, baseline };
  for (let index = 0; index < loaded.checks.length; index += 1) {
    let opened: { context: BrowserContext; page: Page } | undefined;
    try {
      opened = await openReadyPage(browser, baseURL, allowEmpty);
      const executed = await executeCheck(opened.page, loaded.checks[index], baseURL, checkContext);
      results.push(resultRecord(loaded, mode, index, executed.actual, executed.output, await pageSnapshot(opened.page)));
    } catch (error) {
      const output = error instanceof Error ? error.message : String(error);
      results.push(resultRecord(loaded, mode, index, 'BLOCKED', `Browser/page tool failure: ${output}`));
    } finally {
      if (opened) await opened.context.close().catch(() => undefined);
    }
  }
  return results;
}

async function runMode(browser: Browser, loaded: LoadedCase, mode: BrowserMode, baseline: ControlSnapshot, modules: string): Promise<CheckResult[]> {
  if (loaded.browserCase.sequence && !loaded.fixture.expected.modes?.[mode]) {
    throw new Error(`Missing sequence expectations for ${loaded.id} ${mode}`);
  }
  const server = await startFixtureServer(loaded.id, mode, modules);
  try {
    const allowEmpty = mode === 'project' && loaded.fixture.expected.projectBuild === 'FAIL';
    return loaded.browserCase.sequence
      ? await runSequence(browser, loaded, mode, server.baseURL, baseline, allowEmpty)
      : await runLegacy(browser, loaded, mode, server.baseURL, baseline, allowEmpty);
  } finally {
    await server.stop().catch(() => undefined);
  }
}

function blockedResults(loaded: LoadedCase, mode: BrowserMode, error: unknown): CheckResult[] {
  const output = error instanceof Error ? error.message : String(error);
  return loaded.definition.checks.map((_, index) => resultRecord(loaded, mode, index, 'BLOCKED', output));
}

function selectedModes(loaded: LoadedCase, args: string[]): BrowserMode[] {
  const requested = args.find(arg => arg.startsWith('--mode='))?.slice('--mode='.length);
  const allModes = args.includes('--all-modes');
  const includeReference = args.includes('--reference');
  if (requested) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(requested)) throw new Error(`Unknown mode ${requested}`);
    return [requested];
  }
  if (allModes) {
    const discovered = new Set<string>(['project', ...Object.keys(loaded.fixture.expected.modes ?? {}), ...Object.keys(loaded.fixture.solutionFiles ?? {})]);
    for (const mode of ['reference', 'reference-alt', 'broken']) {
      if (existsSync(join(loaded.fixtureRoot, mode))) discovered.add(mode);
    }
    return [...discovered].filter(mode => mode === 'project' || existsSync(join(loaded.fixtureRoot, mode)));
  }
  const modes = ['project'];
  if (includeReference && existsSync(join(loaded.fixtureRoot, 'reference'))) modes.push('reference');
  return modes;
}

async function main() {
  const args = process.argv.slice(2);
  const only = args.find(arg => arg.startsWith('--case='))?.slice('--case='.length);
  const json = args.includes('--json');
  const ids = only ? [only] : readdirSync(fixturesRoot).filter(id => existsSync(join(fixturesRoot, id, 'fixture.json'))).sort();
  const browser = await launchBrowser();
  const results: CheckResult[] = [];
  try {
    for (const id of ids) {
      let loaded: LoadedCase;
      try { loaded = await loadCase(id); }
      catch (error) {
        process.stdout.write(`BLOCKED ${id} ${error instanceof Error ? error.message : String(error)}\n`);
        process.exitCode = 1;
        continue;
      }
      let modes: BrowserMode[];
      try { modes = selectedModes(loaded, args); }
      catch (error) {
        process.stdout.write(`BLOCKED ${id} ${error instanceof Error ? error.message : String(error)}\n`);
        process.exitCode = 1;
        continue;
      }
      const modules = modulesPath();
      let baseline: ControlSnapshot;
      try { baseline = await captureBaseline(browser, id, modules, loaded.fixture.expected.projectBuild === 'FAIL'); }
      catch (error) {
        for (const mode of modes) results.push(...blockedResults(loaded, mode, error));
        continue;
      }
      for (const mode of modes) {
        try { results.push(...await runMode(browser, loaded, mode, baseline, modules)); }
        catch (error) { results.push(...blockedResults(loaded, mode, error)); }
      }
    }
  } finally {
    await browser.close();
  }

  let unjustifiedFailures = 0;
  for (const result of results) {
    const reasoned = /CONTROL MISSING:|RESULT MISMATCH:/.test(result.output);
    if (result.expected === 'FAIL' && result.actual === 'FAIL' && !reasoned && (!result.output.trim() || /Check exceeded|Timeout \d+ms exceeded/i.test(result.output))) {
      result.expectationMet = false;
      result.output = `${result.output}\nMISSING FAIL REASON: timeout or empty output is not proof.`.trim();
      unjustifiedFailures += 1;
    }
    if (json) process.stdout.write(`${JSON.stringify(result)}\n`);
    else process.stdout.write(`${result.status} ${result.caseId} ${result.mode} check=${result.index} expected=${result.expected} expectationMet=${result.expectationMet} regression=${result.regression}\n${result.name}${result.output ? `\n${result.output}` : ''}\n`);
  }
  const count = (status: EvalStatus) => results.filter(result => result.actual === status).length;
  const expectationFailures = results.filter(result => !result.expectationMet).length;
  process.stdout.write(`SUMMARY checks=${results.length} pass=${count('PASS')} fail=${count('FAIL')} notTested=${count('NOT TESTED')} blocked=${count('BLOCKED')} expectationFailures=${expectationFailures} unjustifiedFailures=${unjustifiedFailures}\n`);
  if (expectationFailures || count('BLOCKED') || unjustifiedFailures) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
  main().catch(error => {
    console.error(`BLOCKED ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  });
}

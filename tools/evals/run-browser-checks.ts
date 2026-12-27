import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn, type ChildProcess } from 'node:child_process';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { chromium, type Browser } from '@playwright/test';
import type { BrowserCase } from './browser-checks/types';

type Status = 'PASS' | 'FAIL' | 'NOT TESTED';
type Fixture = {
  id: string;
  kind: 'edit' | 'repair';
  expected: { projectFailures?: number[] };
};
type Case = { id: string; kind: 'edit' | 'repair'; checks: { action: string; regression: boolean }[] };
type CheckResult = {
  caseId: string;
  mode: 'project' | 'reference';
  index: number;
  name: string;
  regression: boolean;
  actual: Status;
  expected: Status;
  status: Status;
  output: string;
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

async function runCheck(browser: Browser, check: BrowserCase['checks'][number], baseURL: string): Promise<{ actual: Status; output: string }> {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  page.setDefaultTimeout(2500);
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      check.run(page, baseURL),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('Check exceeded 15 seconds')), 15_000); }),
    ]);
    return { actual: 'PASS', output: '' };
  } catch (error) {
    return { actual: 'FAIL', output: error instanceof Error ? error.message : String(error) };
  } finally {
    if (timer) clearTimeout(timer);
    await context.close();
  }
}

async function runMode(browser: Browser, id: string, reference: boolean): Promise<CheckResult[]> {
  const fixtureRoot = join(fixturesRoot, id);
  const fixture = JSON.parse(readFileSync(join(fixtureRoot, 'fixture.json'), 'utf8')) as Fixture;
  const definition = cases.find(item => item.id === id);
  if (!definition) throw new Error(`Missing case ${id}`);
  const modulePath = join(root, 'tools/evals/browser-checks', `${id}.ts`);
  if (!existsSync(modulePath)) throw new Error(`Missing browser checks ${id}`);
  const browserCase = (await import(pathToFileURL(modulePath).href) as { default: BrowserCase }).default;
  if (browserCase.caseId !== id || browserCase.checks.length !== definition.checks.length) throw new Error(`Browser check contract mismatch ${id}`);
  const modules = modulesPath();
  const temp = mkdtempSync(join(tmpdir(), `vorkei-browser-${id}-`));
  const project = join(temp, 'project');
  let server: { baseURL: string; stop: () => Promise<void>; logs: () => string } | undefined;
  try {
    cpSync(join(fixtureRoot, 'project'), project, { recursive: true });
    if (reference) cpSync(join(fixtureRoot, 'reference'), project, { recursive: true });
    symlinkSync(modules, join(project, 'node_modules'), 'dir');
    server = await startVite(project, modules);
    const results: CheckResult[] = [];
    for (let index = 0; index < browserCase.checks.length; index += 1) {
      const check = browserCase.checks[index];
      const sourceCheck = definition.checks[index];
      const { actual, output } = await runCheck(browser, check, server.baseURL);
      const expected: Status = fixture.kind === 'edit'
        ? sourceCheck.regression ? 'PASS' : 'FAIL'
        : reference ? 'PASS' : fixture.expected.projectFailures?.includes(index) ? 'FAIL' : 'PASS';
      results.push({
        caseId: id,
        mode: reference ? 'reference' : 'project',
        index,
        name: sourceCheck.action,
        regression: sourceCheck.regression,
        actual,
        expected,
        status: actual === expected ? 'PASS' : 'FAIL',
        output: output || (server.logs().includes('error') ? server.logs().slice(-1200) : ''),
      });
    }
    return results;
  } finally {
    if (server) await server.stop();
    rmSync(temp, { recursive: true, force: true });
  }
}

async function main() {
  const args = process.argv.slice(2);
  const only = args.find(arg => arg.startsWith('--case='))?.slice('--case='.length);
  const includeReference = args.includes('--reference');
  const json = args.includes('--json');
  const ids = only ? [only] : readdirSync(fixturesRoot).filter(id => existsSync(join(fixturesRoot, id, 'fixture.json'))).sort();
  const browser = await launchBrowser();
  const results: CheckResult[] = [];
  try {
    for (const id of ids) {
      const fixture = JSON.parse(readFileSync(join(fixturesRoot, id, 'fixture.json'), 'utf8')) as Fixture;
      results.push(...await runMode(browser, id, false));
      if (includeReference && fixture.kind === 'repair') results.push(...await runMode(browser, id, true));
    }
  } finally {
    await browser.close();
  }
  for (const result of results) {
    if (json) process.stdout.write(`${JSON.stringify(result)}\n`);
    else process.stdout.write(`${result.status} ${result.caseId} ${result.mode} check=${result.index} actual=${result.actual} expected=${result.expected} regression=${result.regression}\n${result.name}${result.output ? `\n${result.output}` : ''}\n`);
  }
  const failed = results.filter(result => result.status !== 'PASS').length;
  process.stdout.write(`SUMMARY checks=${results.length} expectationFailures=${failed}\n`);
  if (failed) process.exitCode = 1;
}

main().catch(error => {
  console.error(`BLOCKED ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});

import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import type { Page } from '@playwright/test';
import JSZip from 'jszip';
import { childEnv, publicOutput } from '../redact';
import { EvalToolError } from '../results';
import { ControlUnrecognizedError, ResultMismatchError } from './controls';

/** Only packages a small React and Vite project needs. Anything else is not installed here. */
const ALLOWED = new Set(['react', 'react-dom', 'vite', 'typescript', '@types/react', '@types/react-dom', '@types/node', '@vitejs/plugin-react', '@vitejs/plugin-react-swc']);
const NETWORK = /ENOTFOUND|ETIMEDOUT|ECONN|EAI_AGAIN|E40[13]|E5\d\d|ERR_SOCKET|network/i;

export async function downloadZip(page: Page, button: RegExp): Promise<Record<string, string>> {
  const control = page.getByRole('button', { name: button }).or(page.getByRole('link', { name: button }));
  if (await control.count() !== 1) throw new ResultMismatchError(`Download control ${String(button)} is missing or not unique.`);
  const waiting = page.waitForEvent('download', { timeout: 5000 }).catch(() => null);
  await control.click();
  const download = await waiting;
  if (!download) throw new ResultMismatchError('The button did not download anything.');
  let zip: JSZip;
  try { zip = await JSZip.loadAsync(readFileSync(await download.path())); }
  catch { throw new ResultMismatchError('The downloaded file is not a readable ZIP.'); }
  const entries = Object.values(zip.files).filter(file => !file.dir);
  const manifest = entries.map(file => file.name).filter(name => /(^|\/)package\.json$/.test(name)).sort((a, b) => a.length - b.length)[0];
  const prefix = manifest?.slice(0, -'package.json'.length) ?? '';
  const files: Record<string, string> = {};
  for (const file of entries) files[file.name.startsWith(prefix) ? file.name.slice(prefix.length) : file.name] = await file.async('string');
  return files;
}

function run(command: string, args: string[], cwd: string, network = false): Promise<{ code: number | null; output: string }> {
  return new Promise((done, fail) => {
    const child = spawn(command, args, { cwd, env: { ...childEnv({ network }), NODE_ENV: 'development' } });
    let output = '';
    child.stdout.on('data', chunk => { output += String(chunk); });
    child.stderr.on('data', chunk => { output += String(chunk); });
    child.once('error', error => fail(new EvalToolError(`${command} did not start: ${error.message}`)));
    child.once('close', code => done({ code, output: output.trim() }));
  });
}

/** Installs and builds the project in an empty folder outside the repo, as the user would. */
export async function installAndBuild(files: Record<string, string>): Promise<void> {
  let manifest: { dependencies?: Record<string, string>; devDependencies?: Record<string, string>; scripts?: Record<string, string> };
  try { manifest = JSON.parse(files['package.json']) as typeof manifest; }
  catch { throw new ResultMismatchError('package.json is not valid JSON.'); }
  const packages = Object.entries({ ...manifest.dependencies, ...manifest.devDependencies });
  const unknown = packages.filter(([name, version]) => !ALLOWED.has(name) || !/^[\^~]?\d[\w.+-]*$/.test(version));
  if (unknown.length) throw new ControlUnrecognizedError(`Packages outside the allowed list are not installed: ${unknown.map(item => item.join('@')).join(', ')}`);
  if (!manifest.scripts?.build) throw new ResultMismatchError('package.json has no build script.');

  const root = mkdtempSync(join(tmpdir(), 'vorkei-archive-'));
  try {
    for (const [path, content] of Object.entries(files)) {
      const target = resolve(root, path);
      if (!target.startsWith(root + sep)) throw new ResultMismatchError(`Unsafe path in the archive: ${path}`);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, content);
    }
    const install = await run('npm', ['install', '--ignore-scripts', '--prefer-offline', '--no-audit', '--no-fund'], root, true);
    if (install.code !== 0) {
      if (NETWORK.test(install.output)) throw new EvalToolError(`npm could not reach the registry: ${publicOutput(install.output, { limit: 300, tail: true })}`);
      throw new ResultMismatchError(`npm install failed: ${publicOutput(install.output, { limit: 500, tail: true })}`);
    }
    const build = await run('npm', ['run', 'build', '--ignore-scripts'], root);
    if (build.code !== 0) throw new ResultMismatchError(`npm run build failed: ${publicOutput(build.output, { limit: 500, tail: true })}`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

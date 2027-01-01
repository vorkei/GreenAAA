// @vitest-environment node
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';

// A hook timeout must not let its still-running setup mutate the next fixture.
// The child intentionally has one timed-out hook; the second contract must pass.
it('drains and isolates a timed-out publish setup before the next test', async () => {
  const root = resolve(import.meta.dirname, '../../..');
  const dir = await mkdtemp(join(tmpdir(), 'publish-setup-isolation-'));
  try {
    const trace = join(dir, 'trace.json'), report = join(dir, 'result.json');
    const source = `
import { afterAll, beforeEach, vi } from 'vitest';
import { writeFileSync } from 'node:fs';
import { newDb } from 'pg-mem';
import { dbFromPool } from ${JSON.stringify(join(root, 'server/db/pool.ts'))};
import { registerProjectByteLength } from ${JSON.stringify(join(root, 'tests/helpers/projectMemoryDb.ts'))};
import { publishStorageContract } from ${JSON.stringify(join(root, 'tests/helpers/publishStorageContract.ts'))};
const state = vi.hoisted(() => ({ migrations: 0, connections: [], lateQueries: [] }));
vi.mock(${JSON.stringify(join(root, 'server/db/migrate.ts'))}, async original => {
  const actual = await original();
  return { ...actual, applyMigrations: async db => {
    if (++state.migrations === 1) await new Promise(resolve => setTimeout(resolve, 12000));
    return actual.applyMigrations(db);
  }};
});
beforeEach(() => { vi.stubGlobal('fetch', vi.fn()); });
publishStorageContract('timeout isolation probe', async () => {
  const mem = newDb(); registerProjectByteLength(mem);
  const pool = new (mem.adapters.createPg().Pool)(), raw = dbFromPool(pool);
  const record = { closed: false, closes: 0, inserts: 0 }; state.connections.push(record);
  const db = { ...raw, query: async (...args) => {
    if (record.closed) state.lateQueries.push(String(args[0]));
    if (String(args[0]).startsWith('INSERT INTO users')) record.inserts++;
    return raw.query(...args);
  }};
  return { db, close: async () => { record.closed = true; record.closes++; await pool.end(); } };
});
beforeEach(async ({ task }) => {
  if (task.name.startsWith('also sweeps')) await new Promise(resolve => setTimeout(resolve, 3500));
});
afterAll(() => writeFileSync(${JSON.stringify(trace)}, JSON.stringify(state)));
`;
    const file = join(dir, 'probe.test.ts');
    await writeFile(file, source);
    // Dependencies resolve from the project, even though the fixture is temporary.
    const { symlink } = await import('node:fs/promises');
    await symlink(join(root, 'node_modules'), join(dir, 'node_modules'), 'dir');
    const config = join(dir, 'vitest.config.mjs');
    await writeFile(config, `export default { test: { environment: 'node', include: [${JSON.stringify(file)}], maxWorkers: 1 } };`);
    const child = spawn(process.execPath, [join(root, 'node_modules/vitest/vitest.mjs'), 'run',
      '--config', config, '-t', 'expires an unknown-receipt|also sweeps expired compilation',
      '--reporter=json', '--outputFile', report], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '';
    child.stdout.on('data', chunk => { output += chunk; });
    child.stderr.on('data', chunk => { output += chunk; });
    const deadline = setTimeout(() => child.kill('SIGTERM'), 40000);
    const status = await new Promise<number | null>((resolve, reject) => {
      child.once('error', reject); child.once('close', resolve);
    }).finally(() => clearTimeout(deadline));
    expect(status, output).toBe(1); // only the deliberately interrupted first hook
    const result = JSON.parse(await readFile(report, 'utf8'));
    const state = JSON.parse(await readFile(trace, 'utf8'));
    expect(state.lateQueries.length, 'timed-out setup queried its already-closed database').toBe(0);
    expect(result.numFailedTests, output).toBe(1);
    expect(result.numPassedTests, output).toBe(1);
    expect(state.connections).toHaveLength(2);
    expect(state.connections.map((c: { closes: number }) => c.closes)).toEqual([1, 1]);
    expect(state.lateQueries).toEqual([]);
    expect(state.connections[1].inserts).toBe(2); // alice and bob, exactly once
  } finally { await rm(dir, { recursive: true, force: true }); }
}, 45000);

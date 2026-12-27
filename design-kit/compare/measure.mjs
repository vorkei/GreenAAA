import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { arch, cpus, platform, release, totalmem } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = fileURLToPath(new URL('..', import.meta.url));
const runs = { a: [], b: [] };
for (const variant of ['a', 'b']) rmSync(join(root, `node_modules/.vite-compare-${variant}`), { recursive: true, force: true });
// The order alternates, so a slower moment of the computer does not hurt only one variant.
for (let round = 0; round < 8; round += 1) for (const variant of round % 2 ? ['b', 'a'] : ['a', 'b']) {
  const start = performance.now();
  const inner = JSON.parse(execFileSync(process.execPath, [join(root, 'compare/build-one.mjs'), variant], { encoding: 'utf8', env: { ...process.env, NODE_ENV: 'production' } }));
  runs[variant].push({ ...inner, totalMs: performance.now() - start });
}
const sorted = values => [...values].sort((x, y) => x - y);
const median = values => { const list = sorted(values); return (list[Math.floor((list.length - 1) / 2)] + list[Math.ceil((list.length - 1) / 2)]) / 2; };
const p95 = values => sorted(values)[Math.ceil(values.length * 0.95) - 1];
const files = variant => {
  const folder = join(root, 'dist-compare', variant);
  return readdirSync(folder, { recursive: true }).map(String).filter(name => statSync(join(folder, name)).isFile())
    .map(name => { const body = readFileSync(join(folder, name)); return { type: name.split('.').pop(), bytes: body.length, gzip: gzipSync(body).length }; });
};
const summary = Object.fromEntries(Object.entries(runs).map(([variant, [cold, ...warm]]) => [variant, {
  coldMs: Math.round(cold.totalMs),
  warmMedianMs: Math.round(median(warm.map(run => run.totalMs))), warmP95Ms: Math.round(p95(warm.map(run => run.totalMs))),
  viteMedianMs: Math.round(median(warm.map(run => run.buildMs))), rssMedianMb: Math.round(median(warm.map(run => run.rssMb))), files: files(variant),
}]));
process.stdout.write(`${JSON.stringify({ machine: `${platform()} ${release()} ${arch()}, ${cpus().length} × ${cpus()[0].model}, ${Math.round(totalmem() / 2 ** 30)} GB`, node: process.version, warmRuns: 7, ...summary }, null, 2)}\n`);

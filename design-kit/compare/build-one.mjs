import { build } from 'vite';
import { config } from './config.mjs';

const start = performance.now();
await build(config(process.argv[2]));
process.stdout.write(JSON.stringify({ buildMs: performance.now() - start, rssMb: process.resourceUsage().maxRSS / 1024 }));

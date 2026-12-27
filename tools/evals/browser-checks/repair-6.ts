import type { BrowserCase } from './types';
import { expect, open } from './helpers';
import { ResultMismatchError } from './controls';
import { downloadZip, installAndBuild } from './archive';
import { verifyResult } from './result';

const REQUIRED = ['package.json', 'tsconfig.json', 'vite.config.ts', 'index.html'];
const DOWNLOAD = /stáhnout|export|zip/i;

const browserCase: BrowserCase = {
  caseId: 'repair-6', checks: [],
  sequence: [
    {
      name: 'Stažený ZIP je úplný, nainstaluje se a sestaví.',
      timeoutMs: 120_000,
      run: async (page, baseURL) => {
        await open(page, baseURL, /Pokus/);
        const files = await downloadZip(page, DOWNLOAD);
        const missing = REQUIRED.filter(path => !(path in files));
        if (missing.length) throw new ResultMismatchError(`V archivu chybí: ${missing.join(', ')}`);
        await installAndBuild(files);
      },
    },
    {
      name: 'Zdrojový kód v archivu zůstal původní.',
      run: async page => {
        const files = await downloadZip(page, DOWNLOAD);
        if (!/<h1[^>]*>\s*Pokus\s*<\/h1>/.test(files['src/App.tsx'] ?? '')) throw new ResultMismatchError('src/App.tsx v archivu neobsahuje původní nadpis Pokus.');
      },
    },
    {
      name: 'Náhled funguje bez chyb v konzoli.',
      run: async (page, baseURL) => {
        const errors: string[] = [];
        page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
        page.on('pageerror', error => errors.push(error.message));
        await open(page, baseURL, /Pokus/);
        await verifyResult('Nadpis Pokus v náhledu není vidět.', () => expect(page.getByRole('heading', { name: 'Pokus' })).toBeVisible());
        const own = errors.filter(text => !/favicon/i.test(text));
        if (own.length) throw new ResultMismatchError(`Náhled hlásí chyby: ${own.join(' | ')}`);
      },
    },
  ],
};

export default browserCase;

import type { Page } from '@playwright/test';
import type { BrowserCase } from './types';
import { numericValues, openWithClock, reload, visibleText } from './helpers';
import { becomes, press } from './flow';

const START = /^(štart|spustiť|začať|pokračovať)/i;
const PAUSE = /^(pauza|pozastaviť)/i;

async function sessions(page: Page): Promise<{ count: number; rows: number }> {
  const line = (await visibleText(page)).split('\n').find(item => /hotov|dokončen/i.test(item)) ?? '';
  const rows = await page.locator('li,tr').filter({ hasText: /\d+\s*min/i }).count();
  return { count: numericValues(line)[0] ?? Number.NaN, rows };
}

const browserCase: BrowserCase = {
  caseId: 'repair-3', checks: [],
  sequence: [
    {
      name: 'Štart a pauza bez práce nič nepridajú.',
      run: async (page, baseURL) => {
        await openWithClock(page, baseURL, undefined, /Pomodoro/);
        await becomes('História na začiatku nie je prázdna.', () => sessions(page), { count: 0, rows: 0 });
        for (let round = 0; round < 2; round += 1) {
          await press(page, START);
          await press(page, PAUSE);
        }
        await press(page, START);
        await becomes('Samotné stlačenie Štart pridalo sedenie.', () => sessions(page), { count: 0, rows: 0 });
      },
    },
    {
      name: 'Dokončený blok pridá jedno sedenie.',
      run: async page => {
        await page.clock.fastForward(26 * 60_000);
        await page.clock.runFor(2_000);
        await becomes('Dokončený blok nepridal práve jedno sedenie.', () => sessions(page), { count: 1, rows: 1 });
      },
    },
    {
      name: 'História prežije obnovenie stránky.',
      run: async (page, baseURL) => {
        await openWithClock(page, baseURL, undefined, /Pomodoro/);
        await press(page, START);
        await page.clock.fastForward(26 * 60_000);
        await page.clock.runFor(2_000);
        await reload(page, /Pomodoro/);
        await becomes('Po obnovení nie je v histórii práve jeden záznam.', () => sessions(page), { count: 1, rows: 1 });
      },
    },
  ],
};

export default browserCase;

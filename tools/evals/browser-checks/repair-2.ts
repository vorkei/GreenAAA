import type { Page } from '@playwright/test';
import type { BrowserCase } from './types';
import { ambiguous, expect, numericValues, openWithClock, reload, visibleText } from './helpers';
import { amount, ResultMismatchError } from './controls';
import { verifyResult } from './result';

async function verifyInitial(page: Page): Promise<void> {
  await verifyResult('The timer did not start with 60 seconds, 0 completed blocks and a paused state.', async () => {
    await verifyRemaining(page, 60, 0);
    await verifyCompleted(page, 0);
    await expect(page.getByText(/^Pozastavené$/)).toBeVisible();
  });
}

async function verifyRemaining(page: Page, expected: number, tolerance = 0): Promise<void> {
  await expect.poll(async () => {
    const line = (await visibleText(page)).split('\n').find(item => /zostáva|ostáva|remaining/i.test(item));
    const actual = line ? amount(line, 'sk') : Number.NaN;
    return Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance;
  }).toBe(true);
}

async function verifyCompleted(page: Page, expected: number): Promise<void> {
  await expect.poll(async () => {
    const line = (await visibleText(page)).split('\n').find(item => /dokončené bloky|completed blocks/i.test(item));
    if (!line) return Number.NaN;
    return numericValues(line)[0] ?? Number.NaN;
  }).toBe(expected);
}

async function clickTimer(page: Page, name: RegExp): Promise<void> {
  const button = page.getByRole('button', { name });
  if (await button.count() > 1) ambiguous(`Timer button ${String(name)} is not unambiguous`);
  if (await button.count() === 0) throw new ResultMismatchError(`Timer button ${String(name)} is missing.`);
  await button.click();
}

async function startFresh(page: Page, baseURL: string): Promise<void> {
  await openWithClock(page, baseURL, '2026-01-01T09:00:00Z', /Pracovný časovač/);
  await verifyInitial(page);
}

const browserCase: BrowserCase = {
  caseId: 'repair-2',
  checks: [],
  sequence: [
    {
      name: 'Spusti 60-sekundový blok a nechaj zariadenie spať 120 sekúnd.',
      run: async (page, baseURL) => {
        await startFresh(page, baseURL);
        await clickTimer(page, /štart|spustiť|start/i);
        await page.clock.fastForward(120_000);
        await page.clock.runFor(300);
        await verifyResult('After 120 seconds asleep the timer did not settle at 0 with exactly 1 completed block.', async () => {
          await verifyRemaining(page, 0, 0);
          await verifyCompleted(page, 1);
          await expect(page.getByText(/^Pozastavené$/)).toBeVisible();
        });
      },
    },
    {
      name: 'Obnov stránku po dokončení.',
      run: async (page) => {
        await reload(page, /Pracovný časovač/);
        await verifyResult('The completed block or zero remaining time did not survive reload.', async () => {
          await verifyRemaining(page, 0, 0);
          await verifyCompleted(page, 1);
        });
      },
    },
    {
      name: 'Spusti nový blok a po 10 sekundách ho pozastav.',
      run: async (page, baseURL) => {
        await startFresh(page, baseURL);
        await clickTimer(page, /štart|spustiť|start/i);
        await page.clock.runFor(10_000);
        await clickTimer(page, /pauza|pozastaviť|pause/i);
        await verifyResult('Pause did not preserve approximately 50 seconds and 0 completed blocks.', async () => {
          await verifyRemaining(page, 50, 1);
          await verifyCompleted(page, 0);
          await expect(page.getByText(/^Pozastavené$/)).toBeVisible();
        });
        await page.clock.runFor(5_000);
        await verifyResult('The paused timer kept moving instead of staying stabilized.', async () => {
          await verifyRemaining(page, 50, 1);
          await verifyCompleted(page, 0);
        });
      },
    },
  ],
};

export default browserCase;

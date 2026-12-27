import type { Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { ambiguous, expect, expectVisibleText, openWithClock, visibleText } from './helpers';
import { amount, makeContext, toggleState, type Locale } from './controls';
import { verifyResult } from './result';

const pauseName = /pauza|pause|pokrač|resume/i;

function controls(page: Page, context: BrowserCheckContext) {
  return makeContext(page, context.locale, context.baseline, pauseName);
}

async function startBlock(page: Page): Promise<void> {
  const start = page.getByRole('button', { name: /štart|start/i });
  if (await start.count() !== 1) ambiguous('Pomodoro start control is not unambiguous');
  await start.click();
}

async function expectMetric(page: Page, label: RegExp, expected: number, locale: Locale): Promise<void> {
  await expect.poll(async () => {
    const lines = (await visibleText(page)).split('\n').filter(line => label.test(line));
    return lines.some(line => {
      const value = amount(line, locale);
      return Number.isFinite(value) && Math.abs(value - expected) < 0.000001;
    });
  }).toBe(true);
}

async function historyCount(page: Page): Promise<number> {
  return page.locator('section').filter({ hasText: /história|history/i }).getByRole('listitem').count();
}

async function settledValue<T>(read: () => Promise<T>): Promise<T> {
  let previous: T | undefined;
  let hasPrevious = false;
  await expect.poll(async () => {
    const current = await read();
    if (hasPrevious && Object.is(current, previous)) return true;
    previous = current;
    hasPrevious = true;
    await new Promise(resolve => setTimeout(resolve, 60));
    return false;
  }).toBe(true);
  return read();
}

async function openTimer(page: Page, baseURL: string): Promise<void> {
  await openWithClock(page, baseURL, '2026-01-01T09:00:00Z', /pomodoro/i);
}

const browserCase: BrowserCase = {
  caseId: 'edit-6',
  checks: [],
  sequence: [
    {
      name: 'Spusti blok, po 5 minútach ho pozastav.',
      run: async (page, baseURL, context) => {
        await openTimer(page, baseURL);
        await startBlock(page);
        await page.clock.fastForward(5 * 60_000);
        await toggleState(controls(page, context), true);
        await verifyResult('Pause did not preserve 20 minutes and zero completed blocks.', async () => {
          await expectMetric(page, /zostáva|remaining/i, 20, context.locale);
          await expectMetric(page, /dokončené bloky|hotové bloky|completed blocks/i, 0, context.locale);
        });
      },
    },
    {
      name: 'Po 10 minútach pauzy pokračuj.',
      run: async (page, _baseURL, context) => {
        await page.clock.fastForward(10 * 60_000);
        await toggleState(controls(page, context), false);
        await verifyResult('Resume after a 10-minute pause did not preserve 20 minutes.', async () => {
          await expectMetric(page, /zostáva|remaining/i, 20, context.locale);
          await expectMetric(page, /dokončené bloky|hotové bloky|completed blocks/i, 0, context.locale);
          await expectVisibleText(page, /beží|aktívny|running/i);
        });
      },
    },
    {
      name: 'Nechaj aktívny blok dobehnúť.',
      run: async (page, baseURL, context) => {
        await openTimer(page, baseURL);
        await startBlock(page);
        await page.clock.fastForward(26 * 60_000);
        await verifyResult('The existing one-block completion history regression changed.', async () => {
          await expect.poll(() => historyCount(page)).toBeGreaterThan(0);
          expect(await settledValue(() => historyCount(page))).toBe(1);
          await expectMetric(page, /dokončené bloky|hotové bloky|completed blocks/i, 1, context.locale);
          await expectMetric(page, /zostáva|remaining/i, 0, context.locale);
        });
      },
    },
  ],
};

export default browserCase;

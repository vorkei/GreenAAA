import type { Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { ambiguous, expect, expectNumericLine, expectVisibleText, openWithClock, reload, visibleText } from './helpers';
import { installSoundProbe, makeContext, soundPlayed, toggleState } from './controls';
import { verifyResult } from './result';

const notification = /Přestávka skončila|Konec přestávky|Break (ended|complete)/i;
const completion = /Dokončená|Completed|Přestávka skončila|Konec přestávky/i;

async function notificationCount(page: Page): Promise<number> {
  const value = await visibleText(page);
  return (value.match(/Přestávka skončila\.|Konec přestávky\.|Break (?:ended|complete)\.?/gi) ?? []).length;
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

async function startBreak(page: Page) {
  const start = page.getByRole('button', { name: /spustit|start/i });
  if (await start.count() !== 1) ambiguous('Break start control is not unambiguous');
  await start.click();
}

async function openTimer(page: Page, baseURL: string) {
  await installSoundProbe(page);
  await openWithClock(page, baseURL, '2026-01-01T09:00:00Z', /Přestávka|Odpočinek|Break/);
}

const browserCase: BrowserCase = {
  caseId: 'edit-14',
  checks: [],
  sequence: [
    {
      name: 'Vypni zvuk a spusť desetiminutovou přestávku.',
      run: async (page, baseURL, context: BrowserCheckContext) => {
        await openTimer(page, baseURL);
        await expectNumericLine(page, /Zbývá|Remaining/i, 10);
        const state = await toggleState(makeContext(page, context.locale, context.baseline, /zvuk|sound/i), false);
        await startBreak(page);
        await verifyResult('Sound did not turn off or the break did not start.', async () => {
          expect(state).toBe(false);
          await expectVisibleText(page, /Probíhá|Running/i);
        });
      },
    },
    {
      name: 'Posuň čas o 11 minut.',
      run: async (page) => {
        await page.clock.fastForward(11 * 60_000);
        await verifyResult('With sound off, completion must notify exactly once and play zero sounds.', async () => {
          await expect.poll(() => notificationCount(page)).toBe(1);
          const notifications = await settledValue(() => notificationCount(page));
          const played = await settledValue(() => soundPlayed(page));
          expect(notifications).toBe(1);
          expect(played).toBe(0);
          await expectVisibleText(page, notification);
        });
      },
    },
    {
      name: 'Obnov stránku po dokončení.',
      run: async (page, baseURL) => {
        await openTimer(page, baseURL);
        await startBreak(page);
        await page.clock.fastForward(11 * 60_000);
        await verifyResult('Completion did not remain settled exactly once before reload.', async () => {
          await expect.poll(() => notificationCount(page)).toBe(1);
          expect(await settledValue(() => notificationCount(page))).toBe(1);
          await expectNumericLine(page, /Zbývá|Remaining/i, 0);
        });
        await reload(page, /Přestávka|Odpočinek|Break/);
        await verifyResult('The existing completion persistence regression changed after reload.', async () => {
          await expectVisibleText(page, completion);
          await expect.poll(() => notificationCount(page)).toBe(1);
          expect(await settledValue(() => notificationCount(page))).toBe(1);
          await expectNumericLine(page, /Zbývá|Remaining/i, 0);
        });
      },
    },
  ],
};

export default browserCase;

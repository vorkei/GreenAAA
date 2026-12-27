import type { Page } from '@playwright/test';
import type { BrowserCase } from './types';
import { ambiguous, expect, expectNumericLine, expectVisibleText, openWithClock, reload, visibleText } from './helpers';

const notification = /Přestávka skončila|Konec přestávky|Break (ended|complete)/i;
const completion = /Dokončená|Completed|Přestávka skončila|Konec přestávky/i;

async function soundPlays(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as { __soundPlays?: number }).__soundPlays ?? 0);
}

async function notificationCount(page: Page): Promise<number> {
  const value = await visibleText(page);
  return (value.match(/Přestávka skončila\.|Konec přestávky\.|Break (?:ended|complete)\.?/gi) ?? []).length;
}

async function turnSoundOff(page: Page) {
  const button = page.getByRole('button', { name: /zvuk|sound/i });
  const switchControl = page.getByRole('switch', { name: /zvuk|sound/i });
  const checkbox = page.getByRole('checkbox', { name: /zvuk|sound/i });
  const count = await button.count() + await switchControl.count() + await checkbox.count();
  if (count === 0) await expect(button.or(switchControl).or(checkbox).first()).toBeVisible();
  if (count !== 1) ambiguous(`Expected one sound control, found ${count}`);
  if (await button.count()) await button.click();
  else if (await switchControl.count()) await switchControl.click();
  else await checkbox.click();
  await expectVisibleText(page, /vypnut|muted|off/i);
}

async function startBreak(page: Page) {
  const start = page.getByRole('button', { name: /spustit|start/i });
  if (await start.count() !== 1) ambiguous('Break start control is not unambiguous');
  await start.click();
}

const browserCase: BrowserCase = {
  caseId: 'edit-14',
  checks: [],
  sequence: [
    {
      name: 'Vypni zvuk a spusť desetiminutovou přestávku.',
      run: async (page, baseURL) => {
        await page.addInitScript(() => {
          const target = window as unknown as { __soundPlays: number };
          target.__soundPlays = 0;
          window.HTMLMediaElement.prototype.play = function () {
            target.__soundPlays += 1;
            return Promise.resolve();
          };
        });
        await openWithClock(page, baseURL, '2026-01-01T09:00:00Z', /Přestávka|Odpočinek|Break/);
        await expectNumericLine(page, /Zbývá|Remaining/i, 10);
        await turnSoundOff(page);
        await startBreak(page);
        await expectVisibleText(page, /Probíhá|Running/i);
      },
    },
    {
      name: 'Posuň čas o 11 minut.',
      run: async (page) => {
        await expectVisibleText(page, /vypnut|muted|off/i);
        await expectVisibleText(page, /Probíhá|Running/i);
        await page.clock.fastForward(11 * 60_000);
        await expectVisibleText(page, notification);
        await expect.poll(() => notificationCount(page)).toBe(1);
        await expect.poll(() => soundPlays(page)).toBe(0);
      },
    },
    {
      name: 'Obnov stránku po dokončení.',
      run: async (page) => {
        if (!completion.test(await visibleText(page))) {
          await startBreak(page);
          await page.clock.fastForward(11 * 60_000);
        }
        await expectVisibleText(page, notification);
        await expect.poll(() => notificationCount(page)).toBe(1);
        await expectNumericLine(page, /Zbývá|Remaining/i, 0);
        await reload(page, /Přestávka|Odpočinek|Break/);
        await expectVisibleText(page, completion);
        await expect.poll(() => notificationCount(page)).toBe(1);
        await expectNumericLine(page, /Zbývá|Remaining/i, 0);
      },
    },
  ],
};

export default browserCase;

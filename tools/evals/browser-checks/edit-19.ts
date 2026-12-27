import type { Page } from '@playwright/test';
import type { BrowserCase } from './types';
import { ambiguous, expect, expectVisibleText, open, visibleText } from './helpers';
import { amount, dateValue, type Locale } from './controls';
import { verifyResult } from './result';

async function completionDates(page: Page, locale: Locale): Promise<number[]> {
  const items = await page.getByRole('listitem').allInnerTexts();
  return items.map(text => dateValue(text, locale)).filter(Number.isFinite);
}

async function hasDay(page: Page, iso: string, locale: Locale): Promise<boolean> {
  const expected = dateValue(iso, locale);
  return (await completionDates(page, locale)).some(value => value === expected);
}

async function expectStreak(page: Page, expected: number, locale: Locale): Promise<void> {
  await expect.poll(async () => {
    const lines = (await visibleText(page)).split('\n').filter(line => /streak/i.test(line));
    return lines.some(line => Math.abs(amount(line, locale) - expected) < 0.000001);
  }).toBe(true);
}

async function markComplete(page: Page, iso: string): Promise<void> {
  const date = page.getByLabel(/^Date$/i);
  if (await date.count() !== 1) ambiguous('Completion date field is not unambiguous');
  await date.fill(iso);
  const button = page.getByRole('button', { name: /mark complete|add completion/i });
  if (await button.count() !== 1) ambiguous('Completion submit is not unambiguous');
  await button.click();
}

const browserCase: BrowserCase = {
  caseId: 'edit-19',
  checks: [],
  sequence: [
    {
      name: 'Open Reading on March 2.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /Reading/);
        await verifyResult('Reading did not show the two-day streak on March 2.', async () => {
          expect(await hasDay(page, '2026-03-01', context.locale)).toBe(true);
          expect(await hasDay(page, '2026-03-02', context.locale)).toBe(true);
          expect(await hasDay(page, '2026-03-03', context.locale)).toBe(false);
          await expectStreak(page, 2, context.locale);
        });
      },
    },
    {
      name: 'Mark March 4 complete with March 3 still empty.',
      run: async (page, _baseURL, context) => {
        await markComplete(page, '2026-03-04');
        await verifyResult('March 4 did not start a new one-day streak while March 3 was empty.', async () => {
          expect(await hasDay(page, '2026-03-04', context.locale)).toBe(true);
          expect(await hasDay(page, '2026-03-03', context.locale)).toBe(false);
          await expectStreak(page, 1, context.locale);
        });
      },
    },
    {
      name: 'Mark March 4 complete again.',
      run: async (page, _baseURL, context) => {
        await markComplete(page, '2026-03-04');
        await markComplete(page, '2026-03-04');
        await verifyResult('Duplicate March 4 completion increased the count twice.', async () => {
          await expectVisibleText(page, /already marked|duplicate/i);
          const dates = await completionDates(page, context.locale);
          const march4 = dateValue('2026-03-04', context.locale);
          expect(dates).toHaveLength(3);
          expect(dates.filter(value => value === march4)).toHaveLength(1);
          const lines = (await visibleText(page)).split('\n').filter(line => /completions|completed days/i.test(line));
          expect(lines.some(line => Math.abs(amount(line, context.locale) - 3) < 0.000001)).toBe(true);
        });
      },
    },
  ],
};

export default browserCase;

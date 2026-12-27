import type { Locator, Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { ambiguous, expect, expectVisibleText, numericValues, open } from './helpers';
import { fillValue, makeContext, openView } from './controls';
import { verifyResult } from './result';

const hoursPattern = /odpracovan|čistý|cisty|hours|working/i;
const breakName = /prestávka|prestavka|break|pause/i;
const errorPattern = /neplatná|neplatna|chyba|presah|error|invalid/i;

function controls(page: Page, context: BrowserCheckContext, task: RegExp) {
  return makeContext(page, context.locale, context.baseline, task);
}

async function shiftItem(page: Page, id: string): Promise<{ toggle: Locator; item: Locator }> {
  const toggle = page.getByRole('button', { name: new RegExp(id) });
  if (await toggle.count() !== 1) ambiguous(`Shift ${id} toggle is not unambiguous`);
  const item = toggle.locator('xpath=ancestor::*[self::li or self::article][1]');
  if (await item.count() !== 1) ambiguous(`Shift ${id} container is not unambiguous`);
  return { toggle, item };
}

async function hoursLocator(item: Locator): Promise<Locator> {
  const paragraphs = item.locator('p').filter({ hasText: hoursPattern });
  if (await paragraphs.count() !== 1) ambiguous(`Expected one hours line, found ${await paragraphs.count()}`);
  return paragraphs.first();
}

async function hoursValues(item: Locator): Promise<number[]> {
  return numericValues(await (await hoursLocator(item)).innerText());
}

async function ensureShiftOpen(page: Page, context: BrowserCheckContext, id: string): Promise<Locator> {
  const { item } = await shiftItem(page, id);
  const isOpen = await item.locator('p').filter({ hasText: hoursPattern }).count() > 0;
  if (!isOpen) await openView(controls(page, context, new RegExp(id)), new RegExp(id));
  await expect(await hoursLocator(item)).toBeVisible();
  return item;
}

function hasHours(values: number[], hours: number, minutes: number): boolean {
  return values.some(value => Math.abs(value - hours) < 0.000001)
    && (minutes === 0 || values.some(value => Math.abs(value - minutes) < 0.000001))
    && !values.some(value => value < 0);
}

async function expectHours(item: Locator, hours: number, minutes: number): Promise<void> {
  await expect.poll(async () => hasHours(await hoursValues(item), hours, minutes)).toBe(true);
}

const browserCase: BrowserCase = {
  caseId: 'edit-4',
  checks: [],
  sequence: [
    {
      name: 'Do N1 zadaj prestávku 45 minút.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /N1/);
        await expectVisibleText(page, /D1/);
        const item = await ensureShiftOpen(page, context, 'N1');
        await expectHours(item, 8, 0);
        await fillValue(controls(page, context, breakName), 45);
        await verifyResult('A 45-minute break did not produce 7 hours 15 minutes for N1.', async () => {
          await expectHours(item, 7, 15);
        });
      },
    },
    {
      name: 'Skús prestávku 500 minút.',
      run: async (page, _baseURL, context) => {
        const item = await ensureShiftOpen(page, context, 'N1');
        await fillValue(controls(page, context, breakName), 500);
        await verifyResult('A 500-minute break did not show an error and preserve 7 hours 15 minutes.', async () => {
          await expectVisibleText(page, errorPattern);
          await expectHours(item, 7, 15);
        });
      },
    },
    {
      name: 'Otvor dennú zmenu D1.',
      run: async (page, _baseURL, context) => {
        await expectVisibleText(page, /N1/);
        await expectVisibleText(page, /D1/);
        const item = await ensureShiftOpen(page, context, 'D1');
        await verifyResult('The existing D1 eight-hour regression changed.', async () => {
          await expect.poll(async () => {
            const values = await hoursValues(item);
            return hasHours(values, 8, 0) && !values.some(value => Math.abs(value - 7) < 0.000001);
          }).toBe(true);
        });
      },
    },
  ],
};

export default browserCase;

import type { Locator, Page } from '@playwright/test';
import type { BrowserCase } from './types';
import { ambiguous, expect, expectVisibleText, numericValues, open } from './helpers';

const hoursPattern = /odpracovan|čistý|cisty|hours|working/i;
const breakName = /prestávka|prestavka|break|pause/i;
const errorPattern = /neplatná|neplatna|chyba|presah|error|invalid/i;

async function shiftItem(page: Page, id: string): Promise<{ toggle: Locator; item: Locator }> {
  const toggle = page.getByRole('button', { name: new RegExp(id) });
  if (await toggle.count() !== 1) ambiguous(`Shift ${id} toggle is not unambiguous`);
  const item = toggle.locator('xpath=ancestor::*[self::li or self::article][1]');
  if (await item.count() !== 1) ambiguous(`Shift ${id} container is not unambiguous`);
  return { toggle, item };
}

async function hoursLocator(item: Locator): Promise<Locator> {
  const paragraphs = item.locator('p', { hasText: hoursPattern });
  const count = await paragraphs.count();
  if (count === 0) throw new Error('Shift hours are not visible');
  if (count !== 1) ambiguous(`Expected one hours line, found ${count}`);
  return paragraphs.first();
}

async function hoursValues(item: Locator): Promise<number[]> {
  return numericValues(await (await hoursLocator(item)).innerText());
}

async function ensureShiftOpen(page: Page, id: string): Promise<Locator> {
  const { toggle, item } = await shiftItem(page, id);
  const isOpen = await item.locator('p', { hasText: hoursPattern }).count() > 0;
  if (!isOpen) await toggle.click();
  await expect(await hoursLocator(item)).toBeVisible();
  return item;
}

async function setBreak(item: Locator, value: number): Promise<void> {
  const spin = item.getByRole('spinbutton', { name: breakName });
  const slider = item.getByRole('slider', { name: breakName });
  const count = await spin.count() + await slider.count();
  if (count === 0) await expect(spin.or(slider).first()).toBeVisible();
  if (count !== 1) ambiguous(`Expected one break control, found ${count}`);
  if (await spin.count()) {
    await spin.fill(String(value));
    return;
  }
  const min = Number(await slider.getAttribute('min') ?? '0');
  const max = Number(await slider.getAttribute('max') ?? '100');
  const step = Number(await slider.getAttribute('step') ?? '1');
  const fromMin = Math.round((value - min) / step);
  const fromMax = Math.round((max - value) / step);
  await slider.focus();
  if (fromMin <= fromMax) {
    await slider.press('Home');
    for (let index = 0; index < fromMin; index += 1) await slider.press('ArrowRight');
  } else {
    await slider.press('End');
    for (let index = 0; index < fromMax; index += 1) await slider.press('ArrowLeft');
  }
  const actual = Number(await slider.inputValue());
  if (actual !== value) throw new Error(`Break slider shows ${actual} instead of ${value}`);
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
      run: async (page, baseURL) => {
        await open(page, baseURL, /N1/);
        await expectVisibleText(page, /N1/);
        await expectVisibleText(page, /D1/);
        const item = await ensureShiftOpen(page, 'N1');
        await expectHours(item, 8, 0);
        await setBreak(item, 45);
        await expectHours(item, 7, 15);
      },
    },
    {
      name: 'Skús prestávku 500 minút.',
      run: async (page) => {
        const item = await ensureShiftOpen(page, 'N1');
        await expectHours(item, 7, 15);
        await setBreak(item, 500);
        await expectVisibleText(page, errorPattern);
        await expectHours(item, 7, 15);
      },
    },
    {
      name: 'Otvor dennú zmenu D1.',
      run: async (page) => {
        await expectVisibleText(page, /N1/);
        await expectVisibleText(page, /D1/);
        const item = await ensureShiftOpen(page, 'D1');
        await expect.poll(async () => {
          const values = await hoursValues(item);
          return hasHours(values, 8, 0) && !values.some(value => Math.abs(value - 7) < 0.000001);
        }).toBe(true);
      },
    },
  ],
};

export default browserCase;

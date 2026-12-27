import type { Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { expect, numericValues, open, visibleText } from './helpers';
import { amount, chooseOption, fillValue, makeContext } from './controls';
import { verifyResult } from './result';

const GRAMS = /\bgrams?\b|\bg\b/i;
const KILOGRAMS = /\bkilograms?\b|\bkg\b/i;

function controls(page: Page, context: BrowserCheckContext, task: RegExp) {
  return makeContext(page, context.locale, context.baseline, task);
}

async function quantityLines(page: Page, unit: RegExp): Promise<string[]> {
  return (await visibleText(page)).split('\n')
    .map(line => line.trim())
    .filter(line => unit.test(line) && !/original|base/i.test(line) && Number.isFinite(amount(line, 'en')));
}

async function verifyQuantity(page: Page, unit: RegExp, expected: number): Promise<void> {
  await expect.poll(async () => {
    const lines = await quantityLines(page, unit);
    return lines.length === 1 && Math.abs(amount(lines[0], 'en') - expected) < 0.000001;
  }).toBe(true);
}

async function verifyServings(page: Page, expected: number): Promise<void> {
  await expect(page.getByRole('spinbutton', { name: /servings?|portions?/i })).toHaveValue(String(expected));
}

async function verifyOriginal(page: Page): Promise<void> {
  await expect.poll(async () => (await visibleText(page)).split('\n').some(line => {
    if (!/original|base/i.test(line)) return false;
    const values = numericValues(line);
    return values.length >= 2 && values[0] === 500 && values[1] === 2;
  })).toBe(true);
}

const browserCase: BrowserCase = {
  caseId: 'edit-20',
  checks: [],
  sequence: [
    {
      name: 'Select kilograms for Rice.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /Rice/);
        await verifyResult('The initial Rice amount or servings changed.', async () => {
          await verifyQuantity(page, GRAMS, 500);
          await verifyServings(page, 2);
          await verifyOriginal(page);
        });
        await chooseOption(controls(page, context, /unit|weight/i), /kilograms?|kg/i);
        await verifyResult('Kilograms did not show 0.5 without changing the 2 servings.', async () => {
          await verifyQuantity(page, KILOGRAMS, 0.5);
          await verifyServings(page, 2);
          await verifyOriginal(page);
        });
      },
    },
    {
      name: 'Change servings to 4.',
      run: async (page, _baseURL, context) => {
        await fillValue(controls(page, context, /servings?|portions?/i), 4);
        await verifyResult('Four servings did not scale the kilogram quantity to 1.', async () => {
          await verifyQuantity(page, KILOGRAMS, 1);
          await verifyServings(page, 4);
        });
      },
    },
    {
      name: 'Switch back to grams and 2 servings.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /Rice/);
        await verifyResult('The original gram amount is not intact.', async () => {
          await verifyQuantity(page, GRAMS, 500);
          await verifyServings(page, 2);
          await verifyOriginal(page);
        });
        await fillValue(controls(page, context, /servings?|portions?/i), 4);
        await verifyResult('Scaling to 4 servings no longer gives 1000 grams or changes the original.', async () => {
          await verifyQuantity(page, GRAMS, 1000);
          await verifyOriginal(page);
        });
        await fillValue(controls(page, context, /servings?|portions?/i), 2);
        await verifyResult('Returning to 2 servings no longer restores 500 grams.', async () => {
          await verifyQuantity(page, GRAMS, 500);
          await verifyServings(page, 2);
          await verifyOriginal(page);
        });
      },
    },
  ],
};

export default browserCase;

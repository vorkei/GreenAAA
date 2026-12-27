import type { Locator, Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { ambiguous, expect, numericValues, open, reload, visibleText } from './helpers';
import { chooseOption, makeContext, ResultMismatchError } from './controls';
import { verifyResult } from './result';

function controls(page: Page, context: BrowserCheckContext, task: RegExp) {
  return makeContext(page, context.locale, context.baseline, task);
}

async function itemCard(page: Page, name: 'Passport' | 'Socks'): Promise<Locator> {
  const cards = page.locator('li').filter({ hasText: new RegExp(name, 'i') });
  const count = await cards.count();
  if (count > 1) ambiguous(`${name} item card is not unambiguous`);
  if (count === 0) throw new ResultMismatchError(`${name} item card is missing.`);
  return cards.first();
}

async function group(page: Page, name: 'Documents' | 'Clothing'): Promise<Locator> {
  const groups = page.getByRole('region', { name: new RegExp(name, 'i') });
  try {
    await expect.poll(() => groups.count()).toBeGreaterThan(0);
  } catch {
    throw new ResultMismatchError(`${name} group did not appear.`);
  }
  if (await groups.count() > 1) ambiguous(`${name} group is not unambiguous`);
  return groups.first();
}

async function verifyCounter(page: Page, packed: number, total: number): Promise<void> {
  await expect.poll(async () => (await visibleText(page)).split('\n').some(line => {
    if (!/out of|packed/i.test(line)) return false;
    const values = numericValues(line);
    return values.length >= 2 && Math.abs(values[0] - packed) < 0.000001 && Math.abs(values[1] - total) < 0.000001;
  })).toBe(true);
}

async function verifyPacked(page: Page, name: 'Passport' | 'Socks', expected: boolean): Promise<void> {
  const checkbox = page.getByRole('checkbox', { name: new RegExp(name, 'i') });
  if (expected) await expect(checkbox).toBeChecked();
  else await expect(checkbox).not.toBeChecked();
}

async function verifyGroups(page: Page): Promise<void> {
  const documents = await group(page, 'Documents');
  const clothing = await group(page, 'Clothing');
  await verifyResult('Category groups do not contain exactly their assigned items.', async () => {
    await expect(documents).toContainText(/Passport/i);
    await expect(documents).not.toContainText(/Socks/i);
    await expect(clothing).toContainText(/Socks/i);
    await expect(clothing).not.toContainText(/Passport/i);
  });
}

async function assignCategory(page: Page, context: BrowserCheckContext, name: 'Passport' | 'Socks', category: 'Documents' | 'Clothing') {
  const card = await itemCard(page, name);
  await chooseOption(controls(page, context, new RegExp(name + '|category', 'i')), new RegExp(category, 'i'), card);
}

const browserCase: BrowserCase = {
  caseId: 'edit-21',
  checks: [],
  sequence: [
    {
      name: 'Assign Passport to Documents and Socks to Clothing.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /packing/i);
        await verifyResult('The initial packed state or counter changed.', async () => {
          await verifyCounter(page, 1, 2);
          await verifyPacked(page, 'Passport', true);
          await verifyPacked(page, 'Socks', false);
        });
        await assignCategory(page, context, 'Passport', 'Documents');
        await assignCategory(page, context, 'Socks', 'Clothing');
        await verifyGroups(page);
        await verifyResult('Category assignment changed the existing packed state.', async () => {
          await verifyCounter(page, 1, 2);
          await verifyPacked(page, 'Passport', true);
          await verifyPacked(page, 'Socks', false);
        });
      },
    },
    {
      name: 'Reload the packing page.',
      run: async (page, _baseURL) => {
        await reload(page, /packing/i);
        await verifyGroups(page);
        await verifyResult('Category assignments or packed states did not persist.', async () => {
          await verifyCounter(page, 1, 2);
          await verifyPacked(page, 'Passport', true);
          await verifyPacked(page, 'Socks', false);
        });
      },
    },
    {
      name: 'Check Socks as packed.',
      run: async (page, baseURL) => {
        await open(page, baseURL, /packing/i);
        await verifyResult('The original packed starting state is missing.', async () => {
          await verifyCounter(page, 1, 2);
          await verifyPacked(page, 'Passport', true);
          await verifyPacked(page, 'Socks', false);
        });
        await page.getByRole('checkbox', { name: /Socks/i }).click();
        await verifyResult('Checking Socks did not produce 2 out of 2 with Passport still packed.', async () => {
          await verifyCounter(page, 2, 2);
          await verifyPacked(page, 'Passport', true);
          await verifyPacked(page, 'Socks', true);
        });
        await reload(page, /packing/i);
        await verifyResult('The original packed state did not survive reload.', async () => {
          await verifyCounter(page, 2, 2);
          await verifyPacked(page, 'Passport', true);
          await verifyPacked(page, 'Socks', true);
        });
      },
    },
  ],
};

export default browserCase;

import type { Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { ambiguous, expect, expectVisibleText, open, reload, visibleText } from './helpers';
import { amount, chooseOption, fillValue, makeContext, type Locale } from './controls';
import { verifyResult } from './result';

const wishName = /přání|vzkaz|wish/i;
const saveName = /ulož|save/i;

function controls(page: Page, context: BrowserCheckContext, task: RegExp) {
  return makeContext(page, context.locale, context.baseline, task);
}

async function expectBouquets(page: Page, expected: number, locale: Locale): Promise<void> {
  await expect.poll(async () => {
    const lines = (await visibleText(page)).split('\n').filter(line => /počet kytic|bouquets/i.test(line));
    return lines.some(line => Math.abs(amount(line, locale) - expected) < 0.000001);
  }).toBe(true);
}

const browserCase: BrowserCase = {
  caseId: 'edit-12',
  checks: [],
  sequence: [
    {
      name: 'U K1 ulož přání Všechno nejlepší.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /K1/);
        await fillValue(controls(page, context, wishName), 'Všechno nejlepší');
        await chooseOption(controls(page, context, saveName), /přání|vzkaz|wish/i);
        await verifyResult('The saved wish is not visible in K1 detail.', () => expectVisibleText(page, /Všechno nejlepší/));
      },
    },
    {
      name: 'Obnov stránku a otevři K1.',
      run: async (page) => {
        await reload(page, /K1/);
        await verifyResult('The wish did not persist after reload.', () => expectVisibleText(page, /Všechno nejlepší/));
      },
    },
    {
      name: 'Změň vyzvednutí K1 na 11:00.',
      run: async (page, _baseURL, context) => {
        const time = page.getByLabel(/čas vyzvednutí|pickup/i);
        if (await time.count() !== 1) ambiguous('Pickup time field is not unambiguous');
        const form = time.locator('xpath=ancestor::form');
        if (await form.count() !== 1) ambiguous('Pickup form is not unambiguous');
        await time.fill('11:00');
        const save = form.getByRole('button', { name: /ulož|save/i });
        if (await save.count() !== 1) ambiguous('Pickup save button is not unambiguous');
        await save.click();
        await reload(page, /K1/);
        await verifyResult('Changing pickup time lost the time or changed the bouquet count.', async () => {
          await expectVisibleText(page, /11:00/);
          await expectBouquets(page, 2, context.locale);
        });
      },
    },
  ],
};

export default browserCase;

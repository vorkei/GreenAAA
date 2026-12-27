import type { Locator, Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { ambiguous, expect, open, reload } from './helpers';
import { chooseOption, makeContext } from './controls';
import { verifyResult } from './result';

const sortName = /raď|rad|řad|řaz|sort|order/i;
const ascending = /vzostupne|vzestupně|od A do Z|ascending|asc|A–Z/i;
const descending = /zostupne|sestupně|od Z do A|descending|desc|Z–A/i;

function controls(page: Page, context: BrowserCheckContext) {
  return makeContext(page, context.locale, context.baseline, sortName);
}

async function bookTitles(page: Page): Promise<string[]> {
  const headings = await page.getByRole('heading', { name: /Atlas|Zebra/i }).allInnerTexts();
  return headings.map(text => /Atlas/i.test(text) ? 'Atlas' : 'Zebra');
}

async function expectOrder(page: Page, expected: ['Atlas', 'Zebra'] | ['Zebra', 'Atlas']): Promise<void> {
  await expect.poll(async () => (await bookTitles(page)).join('>')).toBe(expected.join('>'));
}

async function bookCard(page: Page, title: 'Atlas' | 'Zebra'): Promise<Locator> {
  const heading = page.getByRole('heading', { name: new RegExp(title, 'i') });
  if (await heading.count() !== 1) ambiguous(`${title} heading is not unambiguous`);
  const card = heading.locator('xpath=ancestor::*[self::li or self::article or self::section][1]');
  if (await card.count() !== 1) ambiguous(`${title} card is not unambiguous`);
  return card;
}

const browserCase: BrowserCase = {
  caseId: 'edit-10',
  checks: [],
  sequence: [
    {
      name: 'Zapni řazení podle názvu vzestupně.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /Zebra/);
        await chooseOption(controls(page, context), ascending);
        await verifyResult('Ascending title sort did not put Atlas before Zebra.', () => expectOrder(page, ['Atlas', 'Zebra']));
      },
    },
    {
      name: 'Přepni řazení sestupně.',
      run: async (page, _baseURL, context) => {
        await chooseOption(controls(page, context), descending);
        await verifyResult('Descending title sort did not put Zebra before Atlas.', () => expectOrder(page, ['Zebra', 'Atlas']));
      },
    },
    {
      name: 'Vrať půjčenou Zebru.',
      run: async (page) => {
        const zebra = await bookCard(page, 'Zebra');
        const button = zebra.getByRole('button', { name: /vráť|vrát|return/i });
        if (await button.count() !== 1) ambiguous('Zebra return button is not unambiguous');
        await button.click();
        await reload(page, /Zebra/);
        await verifyResult('Returning Zebra changed Atlas or did not make Zebra available.', async () => {
          await expect(await bookCard(page, 'Zebra')).toContainText(/dostupn|voln|available/i);
          await expect(await bookCard(page, 'Atlas')).toContainText(/dostupn|voln|available/i);
        });
      },
    },
  ],
};

export default browserCase;

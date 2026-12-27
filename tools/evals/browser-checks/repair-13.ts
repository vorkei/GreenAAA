import type { Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { open, visibleText } from './helpers';
import { amount } from './controls';
import { becomes, fillField } from './flow';

/** The value stands after the label, so "Tax (20 %): 20.00" is read as 20.00. */
async function value(page: Page, label: RegExp): Promise<number> {
  const line = (await visibleText(page)).split('\n').find(item => label.test(item)) ?? '';
  return amount(line.slice(line.lastIndexOf(':') + 1), 'en');
}
const total = (page: Page) => value(page, /^total/i);
const rate = (page: Page, context: BrowserCheckContext, percent: number) => fillField(page, context, /tax|rate/i, percent);
const quantity = (page: Page, context: BrowserCheckContext, count: number) => fillField(page, context, /quantity|qty/i, count);

const browserCase: BrowserCase = {
  caseId: 'repair-13', checks: [],
  sequence: [
    {
      name: 'Base 100 with 20 percent gives 120.',
      run: async (page, baseURL) => {
        await open(page, baseURL, /I1/);
        await becomes('Base, tax and total are not 100, 20 and 120.', async () => [
          await value(page, /^(base|subtotal|net)/i), await value(page, /^tax/i), await total(page),
        ], [100, 20, 120]);
      },
    },
    {
      name: 'The rate is a percentage of the base.',
      run: async (page, _baseURL, context) => {
        await rate(page, context, 0);
        await becomes('Without tax the total is not 100.', () => total(page), 100);
        await rate(page, context, 20);
        await quantity(page, context, 2);
        await becomes('Two items with 20 percent do not give 240.', () => total(page), 240);
      },
    },
    {
      name: 'Quantity still multiplies the price.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /I1/);
        await rate(page, context, 0);
        await quantity(page, context, 2);
        await becomes('Two items without tax do not give 200.', () => total(page), 200);
      },
    },
  ],
};

export default browserCase;

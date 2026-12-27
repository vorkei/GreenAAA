import type { Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { ambiguous, expect, expectVisibleText, open, reload, visibleText } from './helpers';
import { amount, fillValue, makeContext, type Locale } from './controls';
import { verifyResult } from './result';

const discountName = /zľav|zlava|discount|percento/i;
const baseLine = /základ|zaklad|medzisúčet|medzisucet|subtotal|base/i;
const vatLine = /DPH|daň|dan|VAT|tax/i;
const totalLine = /spolu|celkom|na zaplatenie|total/i;

function controls(page: Page, context: BrowserCheckContext, task: RegExp) {
  return makeContext(page, context.locale, context.baseline, task);
}

async function expectAmountLine(page: Page, label: RegExp, expected: number, locale: Locale): Promise<void> {
  await expect.poll(async () => {
    const lines = (await visibleText(page)).split('\n').filter(line => label.test(line));
    return lines.some(line => {
      const value = amount(line, locale);
      return Number.isFinite(value) && Math.abs(value - expected) < 0.000001;
    });
  }).toBe(true);
}

async function icoField(page: Page) {
  const ico = page.getByLabel(/IČO|ICO/i);
  if (await ico.count() !== 1) ambiguous('IČO field is not unambiguous');
  return ico;
}

const browserCase: BrowserCase = {
  caseId: 'edit-2',
  checks: [],
  sequence: [
    {
      name: 'Na F1 nastav zľavu 10 %.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /F1/);
        await expectVisibleText(page, /Konzultácia/);
        await fillValue(controls(page, context, discountName), 10);
        await verifyResult('A 10% discount did not produce base 90, VAT 18 and total 108.', async () => {
          await expectAmountLine(page, baseLine, 90, context.locale);
          await expectAmountLine(page, vatLine, 18, context.locale);
          await expectAmountLine(page, totalLine, 108, context.locale);
        });
      },
    },
    {
      name: 'Zľavu zruš nastavením 0 %.',
      run: async (page, _baseURL, context) => {
        await fillValue(controls(page, context, discountName), 0);
        await verifyResult('Clearing the discount did not restore base 100, VAT 20 and total 120.', async () => {
          await expectAmountLine(page, baseLine, 100, context.locale);
          await expectAmountLine(page, vatLine, 20, context.locale);
          await expectAmountLine(page, totalLine, 120, context.locale);
        });
      },
    },
    {
      name: 'Ulož F1 a obnov stránku.',
      run: async (page) => {
        await expectVisibleText(page, /F1/);
        await expectVisibleText(page, /Konzultácia/);
        const save = page.getByRole('button', { name: /ulož|uloz|save/i });
        if (await save.count() !== 1) ambiguous('Save button is not unambiguous');
        await save.click();
        await verifyResult('The existing save action did not confirm saving.', async () => {
          await expectVisibleText(page, /uložen|ulozen|saved/i);
        });
        await reload(page, /F1/);
        await verifyResult('The existing invoice persistence regression changed after reload.', async () => {
          await expect(await icoField(page)).toHaveValue('00000000');
          await expectAmountLine(page, /Konzultácia/, 100, 'sk');
        });
      },
    },
  ],
};

export default browserCase;

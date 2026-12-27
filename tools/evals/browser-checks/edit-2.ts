import type { Page } from '@playwright/test';
import type { BrowserCase } from './types';
import { ambiguous, expect, expectNumericLine, expectVisibleText, open, reload } from './helpers';

const discountName = /zľav|zlava|discount/i;
const baseLine = /základ|zaklad|medzisúčet|medzisucet|subtotal|base/i;
const vatLine = /DPH|daň|dan|VAT|tax/i;
const totalLine = /spolu|celkom|na zaplatenie|total/i;

async function setDiscount(page: Page, value: number): Promise<void> {
  const spin = page.getByRole('spinbutton', { name: discountName });
  const slider = page.getByRole('slider', { name: discountName });
  const count = await spin.count() + await slider.count();
  if (count === 0) await expect(spin.or(slider).first()).toBeVisible();
  if (count !== 1) ambiguous(`Expected one discount control, found ${count}`);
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
  if (actual !== value) throw new Error(`Discount slider shows ${actual} instead of ${value}`);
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
      run: async (page, baseURL) => {
        await open(page, baseURL, /F1/);
        await expectVisibleText(page, /F1/);
        await expectVisibleText(page, /Konzultácia/);
        await expect(await icoField(page)).toHaveValue('00000000');
        await setDiscount(page, 10);
        await expectNumericLine(page, baseLine, 90);
        await expectNumericLine(page, vatLine, 18);
        await expectNumericLine(page, totalLine, 108);
      },
    },
    {
      name: 'Zľavu zruš nastavením 0 %.',
      run: async (page) => {
        await expectVisibleText(page, /F1/);
        await expectVisibleText(page, /Konzultácia/);
        await setDiscount(page, 0);
        await expectNumericLine(page, baseLine, 100);
        await expectNumericLine(page, vatLine, 20);
        await expectNumericLine(page, totalLine, 120);
      },
    },
    {
      name: 'Ulož F1 a obnov stránku.',
      run: async (page) => {
        await expectVisibleText(page, /F1/);
        await expectVisibleText(page, /Konzultácia/);
        await expect(await icoField(page)).toHaveValue('00000000');
        const save = page.getByRole('button', { name: /ulož|uloz|save/i });
        if (await save.count() !== 1) ambiguous('Save button is not unambiguous');
        await save.click();
        await expectVisibleText(page, /uložen|ulozen|saved/i);
        await expect(await icoField(page)).toHaveValue('00000000');
        await reload(page, /F1/);
        await expect(await icoField(page)).toHaveValue('00000000');
        await expectNumericLine(page, /Konzultácia/, 100);
      },
    },
  ],
};

export default browserCase;

import type { Page } from '@playwright/test';
import type { BrowserCase } from './types';
import { ambiguous, expect, expectNumericLine, expectVisibleText, open, visibleText } from './helpers';

const warningPattern = /nízky stav|nizky stav|pod hranicou|low stock|below (the )?threshold/i;
const errorPattern = /nedostatoč|nedostatec|nedostatok|dostatok|insufficient|not enough/i;

function thresholdName(item: string): RegExp {
  return new RegExp('^(?=.*' + item + ')(?=.*(?:hranica|prah|limit|minim|threshold)).*$', 'i');
}

async function warningLineCount(page: Page, item: string): Promise<number> {
  const name = new RegExp(item, 'i');
  const lines = (await visibleText(page)).split('\n');
  return lines.filter(line => name.test(line) && warningPattern.test(line)).length;
}

async function setThreshold(page: Page, item: string, value: number): Promise<void> {
  const name = thresholdName(item);
  const spin = page.getByRole('spinbutton', { name });
  const slider = page.getByRole('slider', { name });
  const count = await spin.count() + await slider.count();
  if (count === 0) await expect(spin.or(slider).first()).toBeVisible();
  if (count !== 1) ambiguous(`Expected one threshold control for ${item}, found ${count}`);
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
  if (actual !== value) throw new Error(`Threshold slider for ${item} shows ${actual} instead of ${value}`);
}

async function moveStock(page: Page, item: string, amount: string, action: 'receive' | 'issue'): Promise<void> {
  const itemSelect = page.getByLabel(/položka|polozka|item/i);
  if (await itemSelect.count() !== 1) ambiguous('Stock item select is not unambiguous');
  await itemSelect.selectOption({ label: item });
  const amountInput = page.getByLabel(/množstvo|mnozstvo|amount|quantity/i);
  if (await amountInput.count() !== 1) ambiguous('Amount field is not unambiguous');
  await amountInput.fill(amount);
  const button = page.getByRole('button', { name: action === 'receive' ? /príjem|prijem|receive/i : /výdaj|vydaj|issue/i });
  if (await button.count() !== 1) ambiguous('Stock move button is not unambiguous');
  await button.click();
}

const browserCase: BrowserCase = {
  caseId: 'edit-3',
  checks: [],
  sequence: [
    {
      name: 'Pre Matice nastav hranicu 5 kusov.',
      run: async (page, baseURL) => {
        await open(page, baseURL, /Skrutky/);
        await expectVisibleText(page, /Skrutky/);
        await expectVisibleText(page, /Matice/);
        await expectNumericLine(page, /Skrutky/, 10);
        await expectNumericLine(page, /Matice/, 3);
        await expect.poll(() => warningLineCount(page, 'Matice')).toBe(0);
        await expect.poll(() => warningLineCount(page, 'Skrutky')).toBe(0);
        await setThreshold(page, 'Matice', 5);
        await expect.poll(() => warningLineCount(page, 'Matice')).toBe(1);
        await expect.poll(() => warningLineCount(page, 'Skrutky')).toBe(0);
      },
    },
    {
      name: 'Prijmi ďalšie 3 matice.',
      run: async (page) => {
        await expectNumericLine(page, /Matice/, 3);
        await expect.poll(() => warningLineCount(page, 'Matice')).toBe(1);
        await moveStock(page, 'Matice', '3', 'receive');
        await expectNumericLine(page, /Matice/, 6);
        await expect.poll(() => warningLineCount(page, 'Matice')).toBe(0);
      },
    },
    {
      name: 'Pokús sa vydať 11 skrutiek.',
      run: async (page) => {
        await expectNumericLine(page, /Skrutky/, 10);
        await moveStock(page, 'Skrutky', '11', 'issue');
        await expectVisibleText(page, errorPattern);
        await expectNumericLine(page, /Skrutky/, 10);
      },
    },
  ],
};

export default browserCase;

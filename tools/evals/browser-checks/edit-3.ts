import type { Locator, Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { ambiguous, expect, expectVisibleText, open, visibleText } from './helpers';
import { amount, fillValue, makeContext, type Locale } from './controls';
import { verifyResult } from './result';

const warningPattern = /nízky stav|nizky stav|pod hranicou|low stock|below (the )?threshold/i;
const errorPattern = /nedostatoč|nedostatec|nedostatok|dostatok|insufficient|not enough/i;

function thresholdName(item: string): RegExp {
  return new RegExp('^(?=.*' + item + ')(?=.*(?:hranica|prah|limit|minim|threshold)).*$', 'i');
}

function controls(page: Page, context: BrowserCheckContext, task: RegExp) {
  return makeContext(page, context.locale, context.baseline, task);
}

async function itemCard(page: Page, item: string): Promise<Locator> {
  const cards = page.locator('li,article').filter({ hasText: new RegExp(item, 'i') });
  if (await cards.count() !== 1) ambiguous(`Stock card for ${item} is not unambiguous`);
  return cards.first();
}

async function warningVisible(page: Page, item: string): Promise<boolean> {
  const name = new RegExp(item, 'i');
  const lines = (await visibleText(page)).split('\n');
  if (lines.some(line => name.test(line) && warningPattern.test(line))) return true;
  return warningPattern.test(await (await itemCard(page, item)).innerText());
}

async function expectItemCount(page: Page, item: string, expected: number, locale: Locale): Promise<void> {
  await expect.poll(async () => {
    const lines = (await (await itemCard(page, item)).innerText()).split('\n').filter(line => {
      return new RegExp(item, 'i').test(line)
        && /ks|kus|stock|count|sklade/i.test(line)
        && !warningPattern.test(line)
        && !/hranica|prah|limit|minim|threshold/i.test(line);
    });
    return lines.some(line => {
      const value = amount(line, locale);
      return Number.isFinite(value) && Math.abs(value - expected) < 0.000001;
    });
  }).toBe(true);
}

async function moveStock(page: Page, item: string, value: string, action: 'receive' | 'issue'): Promise<void> {
  const itemSelect = page.getByLabel(/položka|polozka|item/i);
  if (await itemSelect.count() !== 1) ambiguous('Stock item select is not unambiguous');
  await itemSelect.selectOption({ label: item });
  const amountInput = page.getByLabel(/množstvo|mnozstvo|amount|quantity/i);
  if (await amountInput.count() !== 1) ambiguous('Amount field is not unambiguous');
  await amountInput.fill(value);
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
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /Skrutky/);
        await expectItemCount(page, 'Skrutky', 10, context.locale);
        await expectItemCount(page, 'Matice', 3, context.locale);
        expect(await warningVisible(page, 'Matice')).toBe(false);
        expect(await warningVisible(page, 'Skrutky')).toBe(false);
        await fillValue(controls(page, context, thresholdName('Matice')), 5);
        await verifyResult('Matice did not show exactly the expected low-stock warning.', async () => {
          await expect.poll(() => warningVisible(page, 'Matice')).toBe(true);
          expect(await warningVisible(page, 'Skrutky')).toBe(false);
        });
      },
    },
    {
      name: 'Prijmi ďalšie 3 matice.',
      run: async (page, _baseURL, context) => {
        await moveStock(page, 'Matice', '3', 'receive');
        await verifyResult('Receiving 3 Matice did not produce count 6 and clear the warning.', async () => {
          await expectItemCount(page, 'Matice', 6, context.locale);
          await expect.poll(() => warningVisible(page, 'Matice')).toBe(false);
        });
      },
    },
    {
      name: 'Pokús sa vydať 11 skrutiek.',
      run: async (page, _baseURL, context) => {
        await moveStock(page, 'Skrutky', '11', 'issue');
        await verifyResult('The existing negative-stock regression changed.', async () => {
          await expectVisibleText(page, errorPattern);
          await expectItemCount(page, 'Skrutky', 10, context.locale);
        });
      },
    },
  ],
};

export default browserCase;

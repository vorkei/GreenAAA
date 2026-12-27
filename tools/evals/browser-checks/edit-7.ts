import type { Locator, Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { ambiguous, expect, expectVisibleText, open, reload } from './helpers';
import { amount, chooseOption, fillValue, makeContext, ResultMismatchError, type Locale } from './controls';
import { verifyResult } from './result';

const copyName = /duplik|kopíro|copy|akcia/i;
const quantityName = /množstvo|počet|quantity|kus/i;
const totalName = /spolu|celkom|total/i;

type QuoteState = { parent: Locator; original: Locator; originalText: string; copy?: Locator };
const states = new WeakMap<Page, QuoteState>();

function controls(page: Page, context: BrowserCheckContext, task: RegExp) {
  return makeContext(page, context.locale, context.baseline, task);
}

function normalized(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function childCards(parent: Locator): Locator {
  return parent.locator(':scope > li, :scope > article, :scope > section');
}

async function prepareOriginal(page: Page): Promise<QuoteState> {
  const heading = page.getByRole('heading', { name: /C1/i });
  if (await heading.count() !== 1) ambiguous('Original C1 heading is not unambiguous');
  const card = heading.locator('xpath=ancestor::*[self::li or self::article or self::section][1]');
  if (await card.count() !== 1) ambiguous('Original C1 card is not unambiguous');
  const parent = card.locator('xpath=parent::*');
  if (await parent.count() !== 1) ambiguous('Quote list is not unambiguous');
  const cards = childCards(parent);
  if (await cards.count() !== 1) ambiguous('Expected exactly one original quote card');
  const original = cards.first();
  const state = { parent, original, originalText: normalized(await original.innerText()) };
  states.set(page, state);
  return state;
}

async function expectCardTotal(card: Locator, expected: number, locale: Locale): Promise<void> {
  await expect.poll(async () => {
    const lines = (await card.innerText()).split('\n').filter(line => totalName.test(line));
    return lines.some(line => {
      const value = amount(line, locale);
      return Number.isFinite(value) && Math.abs(value - expected) < 0.000001;
    });
  }).toBe(true);
}

async function expectQuantity(card: Locator, expected: string): Promise<void> {
  const input = card.getByLabel(quantityName);
  if (await input.count() !== 1) ambiguous('Quote quantity input is not unambiguous');
  await expect(input).toHaveValue(expected);
}

const browserCase: BrowserCase = {
  caseId: 'edit-7',
  checks: [],
  sequence: [
    {
      name: 'Skopíruj ponuku C1.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /C1/);
        const state = await prepareOriginal(page);
        await chooseOption(controls(page, context, copyName), /C1/i);
        const cards = childCards(state.parent);
        const texts = (await cards.allInnerTexts()).map(normalized);
        const different = texts.map((text, index) => ({ text, index })).filter(item => item.text !== state.originalText);
        if (texts.length !== 2 || different.length !== 1) {
          throw new ResultMismatchError(`Duplicate must create exactly one quote with a different visible identifier; cards=${texts.length}, different=${different.length}.`);
        }
        state.copy = cards.nth(different[0].index);
        await verifyResult('The copied quote did not start with quantity 2 and total 30.', async () => {
          await expectQuantity(state.copy!, '2');
          await expectCardTotal(state.copy!, 30, context.locale);
        });
      },
    },
    {
      name: 'V kópii nastav množstvo na 3.',
      run: async (page, _baseURL, context) => {
        const state = states.get(page);
        if (!state?.copy) ambiguous('Copied card is not available for the dependent step');
        await fillValue(controls(page, context, quantityName), 3, state.copy);
        await verifyResult('Editing the copy did not produce total 45 or changed the original.', async () => {
          await expectCardTotal(state.copy!, 45, context.locale);
          await expectQuantity(state.original, '2');
          await expectCardTotal(state.original, 30, context.locale);
        });
      },
    },
    {
      name: 'Znova otvor pôvodnú C1.',
      run: async (page, _baseURL, context) => {
        const state = await prepareOriginal(page);
        await fillValue(controls(page, context, quantityName), 3, state.original);
        await verifyResult('The original C1 quantity editor no longer produces total 45.', async () => {
          await expectCardTotal(state.original, 45, context.locale);
        });
        await fillValue(controls(page, context, quantityName), 2, state.original);
        const save = state.original.getByRole('button', { name: /ulož|uloz|save/i });
        if (await save.count() !== 1) ambiguous('Original quote save button is not unambiguous');
        await save.click();
        await verifyResult('The original quote did not confirm saving.', async () => {
          await expectVisibleText(page, /uložen|ulozen|saved/i);
        });
        await reload(page, /C1/);
        const restored = await prepareOriginal(page);
        await verifyResult('The original C1 did not persist quantity 2 and total 30.', async () => {
          await expectQuantity(restored.original, '2');
          await expectCardTotal(restored.original, 30, context.locale);
        });
      },
    },
  ],
};

export default browserCase;

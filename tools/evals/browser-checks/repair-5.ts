import type { Locator, Page } from '@playwright/test';
import type { BrowserCase } from './types';
import { ambiguous, open } from './helpers';
import { makeContext, ResultMismatchError, toggleState } from './controls';
import { textContrast } from './contrast';
import { fillField, press, shows } from './flow';

/** The innermost element that shows the sum itself. */
async function sum(page: Page): Promise<Locator> {
  const text = /(?:^|\D)120(?:[.,]00)?\s*€/;
  let best: { locator: Locator; size: number } | null = null;
  for (const locator of await page.locator('main *').filter({ hasText: text }).all()) {
    if (!await locator.isVisible()) continue;
    const size = (await locator.innerText()).length;
    if (!best || size <= best.size) best = { locator, size };
  }
  if (!best) throw new ResultMismatchError('Suma 120 € na stránke nie je.');
  return best.locator;
}

async function readable(page: Page, theme: string): Promise<void> {
  const ratio = await textContrast(await sum(page));
  if (ratio === 'image') return ambiguous('Suma je na obrázku alebo prechode, kontrast sa nedá spoľahlivo zmerať.');
  if (ratio < 4.5) throw new ResultMismatchError(`Suma 120 € má v ${theme} téme kontrast ${ratio.toFixed(2)} : 1, treba aspoň 4,5 : 1.`);
}

const browserCase: BrowserCase = {
  caseId: 'repair-5', checks: [],
  sequence: [
    {
      name: 'Suma je čitateľná v svetlej téme.',
      run: async (page, baseURL) => {
        await open(page, baseURL, /120/);
        await readable(page, 'svetlej');
      },
    },
    {
      name: 'Suma je čitateľná v tmavej téme.',
      run: async (page, _baseURL, context) => {
        await toggleState(makeContext(page, context.locale, context.baseline, /tmav|téma/i), true);
        await page.waitForTimeout(400);
        await readable(page, 'tmavej');
      },
    },
    {
      name: 'Nová položka zvýši súčet na 150 €.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /120/);
        await fillField(page, context, /názov/i, 'Káva');
        await fillField(page, context, /suma|cena/i, 30);
        await press(page, /^pridať/i);
        await shows(page, 'Súčet sa nezmenil na 150 €.', /(?:^|\D)150(?:[.,]00)?\s*€/);
      },
    },
  ],
};

export default browserCase;

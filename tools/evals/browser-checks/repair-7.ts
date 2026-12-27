import type { Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { expect, open, reload } from './helpers';
import { ResultMismatchError } from './controls';
import { becomes, card, fillField, press, rowCount } from './flow';
import { verifyResult } from './result';

const SAVE = /^(uložit|přidat|odeslat)/i;
const saved = (page: Page) => rowCount(page, /O-TEST/);

async function fill(page: Page, context: BrowserCheckContext): Promise<void> {
  await fillField(page, context, /označení|objednávk/i, 'O-TEST', page.locator('form'));
  await fillField(page, context, /kus|množství/i, 2, page.locator('form'));
}

async function detailShowsTwo(page: Page): Promise<void> {
  const order = await card(page, /O-TEST/);
  await press(page, /podrobnosti|detail/i, order);
  await verifyResult('Podrobnosti neukazují 2 kusy.', () => expect(order).toContainText(/(kus\D*\b2\b)|(\b2\s*(ks|kus))/i));
}

const browserCase: BrowserCase = {
  caseId: 'repair-7', checks: [],
  sequence: [
    {
      name: 'Dvojí rychlé kliknutí uloží jednu objednávku.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /Objednávky/);
        await fill(page, context);
        const button = page.getByRole('button', { name: SAVE });
        if (await button.count() !== 1) throw new ResultMismatchError('Tlačítko Uložit chybí.');
        await button.dblclick({ delay: 0 });
        await becomes('Objednávka se neuložila.', async () => await saved(page) > 0, true);
        await page.waitForTimeout(1200);
        await becomes('Dvojí kliknutí nevytvořilo právě jednu objednávku.', () => saved(page), 1);
      },
    },
    {
      name: 'Po obnovení zůstane jediná a má 2 kusy.',
      run: async page => {
        await reload(page, /Objednávky/);
        await becomes('Po obnovení není právě jedna objednávka O-TEST.', () => saved(page), 1);
        await detailShowsTwo(page);
      },
    },
    {
      name: 'Podrobnosti ukazují původní počet kusů.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /Objednávky/);
        await fill(page, context);
        await press(page, SAVE);
        await becomes('Objednávka se neuložila.', () => saved(page), 1);
        await detailShowsTwo(page);
      },
    },
  ],
};

export default browserCase;

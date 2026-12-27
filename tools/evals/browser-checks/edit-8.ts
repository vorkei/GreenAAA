import type { Locator, Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { ambiguous, expect, expectNoVisibleText, expectVisibleText, open, reload, visibleText } from './helpers';
import { amount, chooseOption, clearFilter, makeContext, type Locale } from './controls';
import { verifyResult } from './result';

const zoneName = /zón|zon|zone|filter/i;
const totalName = /spolu|celkom|total/i;

function controls(page: Page, context: BrowserCheckContext) {
  return makeContext(page, context.locale, context.baseline, zoneName);
}

async function expectTotal(page: Page, expected: number, locale: Locale): Promise<void> {
  await expect.poll(async () => {
    const lines = (await visibleText(page)).split('\n').filter(line => totalName.test(line));
    return lines.some(line => {
      const value = amount(line, locale);
      return Number.isFinite(value) && Math.abs(value - expected) < 0.000001;
    });
  }).toBe(true);
}

async function deliveryCard(page: Page, id: 'R1' | 'R2'): Promise<Locator> {
  const cards = page.locator('li,article').filter({ hasText: new RegExp(id, 'i') });
  if (await cards.count() !== 1) ambiguous(`${id} delivery card is not unambiguous`);
  return cards.first();
}

async function expectStates(page: Page): Promise<void> {
  await expect(await deliveryCard(page, 'R1')).toContainText(/doruč|delivered/i);
  await expect(await deliveryCard(page, 'R2')).toContainText(/čak|pending|waiting/i);
}

const browserCase: BrowserCase = {
  caseId: 'edit-8',
  checks: [],
  sequence: [
    {
      name: 'Vyber zónu B.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /R1/);
        await expectVisibleText(page, /R2/);
        await chooseOption(controls(page, context), /^B$/);
        await verifyResult('Zone B did not show only R2 with four lunches.', async () => {
          await expectVisibleText(page, /R2/);
          await expectNoVisibleText(page, /R1/);
          await expectTotal(page, 4, context.locale);
        });
      },
    },
    {
      name: 'Vráť filter na všetky zóny.',
      run: async (page, _baseURL, context) => {
        await clearFilter(controls(page, context), /všetky|všetci|all/i);
        await verifyResult('Clearing the zone filter did not restore both deliveries and six lunches.', async () => {
          await expectVisibleText(page, /R1/);
          await expectVisibleText(page, /R2/);
          await expectTotal(page, 6, context.locale);
        });
      },
    },
    {
      name: 'Označ R1 za doručený.',
      run: async (page) => {
        const first = await deliveryCard(page, 'R1');
        const button = first.getByRole('button', { name: /doruč|dorúč|deliver/i });
        if (await button.count() !== 1) ambiguous('R1 delivery button is not unambiguous');
        await button.click();
        await verifyResult('Marking R1 delivered changed R2 or did not change R1.', expectStates.bind(null, page));
        await reload(page, /R1/);
        await verifyResult('Delivery states did not persist after reload.', expectStates.bind(null, page));
      },
    },
  ],
};

export default browserCase;

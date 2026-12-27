import type { Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { ambiguous, expectNoVisibleText, expectVisibleText, open } from './helpers';
import { chooseOption, clearFilter, makeContext } from './controls';
import { verifyResult } from './result';

const filterName = /filter.*pracovn|pracovn.*filter/i;

function controls(page: Page, context: BrowserCheckContext) {
  return makeContext(page, context.locale, context.baseline, filterName);
}

const browserCase: BrowserCase = {
  caseId: 'edit-1',
  checks: [],
  sequence: [
    {
      name: 'Vyber pracovníka A.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /R1/);
        await chooseOption(controls(page, context), /^A$/);
        await verifyResult('Worker A filter did not show exactly the A reservations.', async () => {
          await expectVisibleText(page, 'R1');
          await expectNoVisibleText(page, /R2/);
        });
      },
    },
    {
      name: 'Zruš filter pracovníka.',
      run: async (page, _baseURL, context) => {
        await clearFilter(controls(page, context), /všetci|všetky|all/i);
        await verifyResult('Clearing the worker filter did not restore every reservation.', async () => {
          await expectVisibleText(page, 'R1');
          await expectVisibleText(page, 'R2');
        });
      },
    },
    {
      name: 'Skús pridať k A termín o 09:00 cez existujúci formulár.',
      run: async (page) => {
        await expectVisibleText(page, 'R1');
        await expectVisibleText(page, 'R2');
        const time = page.getByLabel(/^Čas$/);
        if (await time.count() !== 1) ambiguous('Existing time field is not unambiguous');
        const form = time.locator('xpath=ancestor::form');
        if (await form.count() !== 1) ambiguous('Existing reservation form is not unambiguous');
        await form.getByLabel(/^Pracovník$/).selectOption('A');
        await time.fill('09:00');
        const submit = form.getByRole('button');
        if (await submit.count() !== 1) ambiguous('Existing reservation submit is not unambiguous');
        await submit.click();
        await verifyResult('The existing collision regression changed: A at 09:00 was not rejected.', async () => {
          await expectVisibleText(page, /obsaden|occup|collis/i);
          await expectNoVisibleText(page, /R3/);
        });
      },
    },
  ],
};

export default browserCase;

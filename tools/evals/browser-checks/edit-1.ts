import type { Page } from '@playwright/test';
import type { BrowserCase } from './types';
import { ambiguous, expect, expectNoVisibleText, expectVisibleText, open } from './helpers';

const filterName = /filter.*pracovn|pracovn.*filter/i;

async function chooseWorker(page: Page) {
  const combo = page.getByRole('combobox', { name: filterName });
  const group = page.getByRole('group', { name: filterName });
  const count = await combo.count() + await group.count();
  if (count === 0) await expect(combo.or(group).first()).toBeVisible();
  if (count !== 1) ambiguous(`Expected one worker filter, found ${count}`);
  if (await combo.count()) await combo.selectOption('A');
  else {
    const radio = group.getByRole('radio', { name: /^A$/ });
    if (await radio.count() !== 1) ambiguous('Worker A radio is not unambiguous');
    await radio.check();
  }
}

async function clearWorkerFilter(page: Page) {
  const button = page.getByRole('button', { name: /zruš.*filter|clear.*filter|reset.*filter/i });
  const radio = page.getByRole('radio', { name: /všetci|all/i });
  const count = await button.count() + await radio.count();
  if (count === 0) await expect(button.or(radio).first()).toBeVisible();
  if (count !== 1) ambiguous(`Expected one clear-filter control, found ${count}`);
  if (await button.count()) await button.click();
  else await radio.check();
}

const browserCase: BrowserCase = {
  caseId: 'edit-1',
  checks: [],
  sequence: [
    {
      name: 'Vyber pracovníka A.',
      run: async (page, baseURL) => {
        await open(page, baseURL, /R1/);
        await expectVisibleText(page, 'R1');
        await expectVisibleText(page, 'R2');
        await chooseWorker(page);
        await expectVisibleText(page, 'R1');
        await expectNoVisibleText(page, /R2/);
      },
    },
    {
      name: 'Zruš filter pracovníka.',
      run: async (page) => {
        await expectVisibleText(page, 'R1');
        await clearWorkerFilter(page);
        await expectVisibleText(page, 'R1');
        await expectVisibleText(page, 'R2');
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
        await expectVisibleText(page, /obsaden|occup|collis/i);
        await expectNoVisibleText(page, /R3/);
      },
    },
  ],
};

export default browserCase;

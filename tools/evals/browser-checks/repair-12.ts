import type { Page } from '@playwright/test';
import type { BrowserCase } from './types';
import { expect, open } from './helpers';
import { ResultMismatchError } from './controls';
import { becomes, press, rowCount } from './flow';
import { verifyResult } from './result';

const opener = (page: Page) => page.getByRole('button', { name: /^add client$/i });
const dialog = (page: Page) => page.getByRole('dialog');

async function openWithKeyboard(page: Page): Promise<void> {
  if (await opener(page).count() !== 1) throw new ResultMismatchError('The Add client button is missing.');
  for (let step = 0; step < 15; step += 1) {
    await page.keyboard.press('Tab');
    if (await opener(page).evaluate(element => element === document.activeElement)) {
      await page.keyboard.press('Enter');
      return verifyResult('The dialog did not open.', () => expect(dialog(page)).toBeVisible());
    }
  }
  throw new ResultMismatchError('Add client cannot be reached with the Tab key.');
}

const browserCase: BrowserCase = {
  caseId: 'repair-12', checks: [],
  sequence: [
    {
      name: 'Opening moves focus into the name field.',
      run: async (page, baseURL) => {
        await open(page, baseURL, /Clients/);
        await openWithKeyboard(page);
        await verifyResult('Focus is not in the name field.', () => expect(dialog(page).getByRole('textbox')).toBeFocused());
      },
    },
    {
      name: 'Escape closes the dialog and returns focus.',
      run: async page => {
        await page.keyboard.press('Escape');
        await verifyResult('Escape did not close the dialog.', () => expect(dialog(page)).toBeHidden());
        await verifyResult('Focus did not return to Add client.', () => expect(opener(page)).toBeFocused());
      },
    },
    {
      name: 'Saving still adds the client once.',
      run: async (page, baseURL) => {
        await open(page, baseURL, /Clients/);
        await openWithKeyboard(page);
        await dialog(page).getByRole('textbox').fill('Demo Client');
        await press(page, /^save/i, dialog(page));
        await becomes('Demo Client was not added exactly once.', () => rowCount(page, /Demo Client/), 1);
      },
    },
  ],
};

export default browserCase;

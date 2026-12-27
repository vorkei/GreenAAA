import type { BrowserCase } from './types';
import { expect, open } from './helpers';

const browserCase: BrowserCase = {
  caseId: 'edit-11',
  checks: [
    {
      name: 'Otevři kurz Keramika.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await expect(page.getByTestId('course-name')).toHaveText('Keramika');
        await expect(page.getByTestId('course-capacity')).toHaveText('Kapacita: 4');
        await expect(page.getByTestId('registration-TEST-1')).toBeVisible();
        await expect(page.getByTestId('registration-TEST-2')).toBeVisible();
        await expect(page.getByTestId('course-remaining')).toHaveText('Zbývají 2 místa');
      },
    },
    {
      name: 'Přihlas TEST-3.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('registration-name').fill('TEST-3');
        await page.getByTestId('add-registration').click();
        await expect(page.getByTestId('registration-TEST-3')).toBeVisible();
        await expect(page.getByTestId('course-remaining')).toHaveText('Zbývá 1 místo');
      },
    },
    {
      name: 'Zkus znovu přihlásit TEST-1.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('registration-name').fill('TEST-3');
        await page.getByTestId('add-registration').click();
        await expect(page.getByTestId('registration-TEST-3')).toBeVisible();
        await page.getByTestId('registration-name').fill('TEST-1');
        await page.getByTestId('add-registration').click();
        await expect(page.getByRole('alert')).toHaveText('Toto jméno je již přihlášené.');
        await expect(page.getByTestId('registration-TEST-1')).toHaveCount(1);
        await expect(page.getByTestId('registration-list').locator('li')).toHaveCount(3);
      },
    },
  ],
};

export default browserCase;

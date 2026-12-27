import type { BrowserCase } from './types';
import { expect, open } from './helpers';

const browserCase: BrowserCase = {
  caseId: 'edit-1',
  checks: [
    {
      name: 'Vyber pracovníka A.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('worker-filter').selectOption('A');
        await expect(page.getByTestId('reservation-R1')).toBeVisible();
        await expect(page.getByTestId('reservation-R2')).toHaveCount(0);
      },
    },
    {
      name: 'Zruš filter pracovníka.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('clear-worker-filter').click();
        await expect(page.getByTestId('reservation-R1')).toBeVisible();
        await expect(page.getByTestId('reservation-R2')).toBeVisible();
      },
    },
    {
      name: 'Skús pridať k A termín o 09:00 cez existujúci formulár.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('new-worker').selectOption('A');
        await page.getByTestId('new-time').fill('09:00');
        await page.getByTestId('add-reservation').click();
        await expect(page.getByRole('alert')).toHaveText('Termín je obsadený.');
        await expect(page.locator('.list li')).toHaveCount(2);
      },
    },
  ],
};

export default browserCase;

import type { BrowserCase } from './types';
import { expect, open, reload } from './helpers';

const browserCase: BrowserCase = {
  caseId: 'edit-12',
  checks: [
    {
      name: 'U K1 ulož přání Všechno nejlepší.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('wish-input').fill('Všechno nejlepší');
        await page.getByTestId('save-wish').click();
        await expect(page.getByTestId('order-wish')).toContainText('Všechno nejlepší');
      },
    },
    {
      name: 'Obnov stránku a otevři K1.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('wish-input').fill('Všechno nejlepší');
        await page.getByTestId('save-wish').click();
        await expect(page.getByTestId('order-wish')).toContainText('Všechno nejlepší');
        await reload(page);
        await expect(page.getByTestId('order-K1')).toBeVisible();
        await expect(page.getByTestId('order-wish')).toContainText('Všechno nejlepší');
      },
    },
    {
      name: 'Změň vyzvednutí K1 na 11:00.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await expect(page.getByTestId('order-time')).toHaveText('Vyzvednutí: 10:00');
        await expect(page.getByTestId('order-bouquets')).toHaveText('Počet kytic: 2');
        await page.getByTestId('pickup-time').fill('11:00');
        await page.getByTestId('save-pickup').click();
        await expect(page.getByTestId('order-time')).toHaveText('Vyzvednutí: 11:00');
        await expect(page.getByTestId('order-bouquets')).toHaveText('Počet kytic: 2');
        await reload(page);
        await expect(page.getByTestId('order-time')).toHaveText('Vyzvednutí: 11:00');
        await expect(page.getByTestId('order-bouquets')).toHaveText('Počet kytic: 2');
      },
    },
  ],
};

export default browserCase;

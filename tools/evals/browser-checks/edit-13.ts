import type { BrowserCase } from './types';
import { expect, open } from './helpers';

const browserCase: BrowserCase = {
  caseId: 'edit-13',
  checks: [
    {
      name: 'Zapni filtr Čekající.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('status-filter').selectOption('waiting');
        await expect(page.getByTestId('delivery-D2')).toBeVisible();
        await expect(page.getByTestId('delivery-D2')).toContainText('5 obědů');
        await expect(page.getByTestId('delivery-D1')).toHaveCount(0);
      },
    },
    {
      name: 'Vyber Doručené.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('status-filter').selectOption('delivered');
        await expect(page.getByTestId('delivery-D1')).toBeVisible();
        await expect(page.getByTestId('delivery-D1')).toContainText('3 obědy');
        await expect(page.getByTestId('delivery-D2')).toHaveCount(0);
      },
    },
    {
      name: 'Vyber všechny rozvozy.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await expect(page.getByTestId('delivery-D1')).toBeVisible();
        await expect(page.getByTestId('delivery-D1')).toContainText('Doručený');
        await expect(page.getByTestId('delivery-D2')).toBeVisible();
        await expect(page.getByTestId('delivery-D2')).toContainText('Čeká');
        await expect(page.getByTestId('delivery-total')).toHaveText('Celkem: 8 obědů');
      },
    },
  ],
};

export default browserCase;

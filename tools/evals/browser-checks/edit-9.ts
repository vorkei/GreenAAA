import type { BrowserCase } from './types';
import { expect, open, reload } from './helpers';

const browserCase: BrowserCase = {
  caseId: 'edit-9',
  checks: [
    {
      name: 'Otvor tlačový náhľad O1.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('print-order-O1').click();
        const preview = page.getByTestId('print-preview');
        await expect(preview).toBeVisible();
        await expect(preview).toContainText('O1');
        await expect(preview).toContainText('2 × Stolička');
        await expect(preview).toContainText('50.00 €');
      },
    },
    {
      name: 'Skontroluj tlačovú podobu O1.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('print-order-O1').click();
        const preview = page.getByTestId('print-preview');
        await expect(preview).toBeVisible();
        await expect(preview).toContainText('O1');
        await expect(preview).not.toContainText('O2');
        await expect(preview.getByTestId('set-status-O1')).toHaveCount(0);
        await expect(preview.getByTestId('set-status-O2')).toHaveCount(0);
      },
    },
    {
      name: 'Zatvor náhľad a zmeň stav O2 na Vybavená.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await expect(page.getByTestId('order-status-O1')).toHaveText('Stav: Prijatá');
        await expect(page.getByTestId('order-status-O2')).toHaveText('Stav: Prijatá');
        await page.getByTestId('set-status-O2').click();
        await expect(page.getByTestId('order-status-O2')).toHaveText('Stav: Vybavená');
        await expect(page.getByTestId('order-status-O1')).toHaveText('Stav: Prijatá');
        await reload(page);
        await expect(page.getByTestId('order-status-O2')).toHaveText('Stav: Vybavená');
        await expect(page.getByTestId('order-status-O1')).toHaveText('Stav: Prijatá');
      },
    },
  ],
};

export default browserCase;

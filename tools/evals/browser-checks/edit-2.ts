import type { BrowserCase } from './types';
import { expect, open, reload } from './helpers';

const browserCase: BrowserCase = {
  caseId: 'edit-2',
  checks: [
    {
      name: 'Na F1 nastav zľavu 10 %.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('discount-percent').fill('10');
        await expect(page.getByTestId('invoice-base')).toHaveText('90.00 €');
        await expect(page.getByTestId('invoice-vat')).toHaveText('18.00 €');
        await expect(page.getByTestId('invoice-total')).toHaveText('108.00 €');
      },
    },
    {
      name: 'Zľavu zruš nastavením 0 %.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('discount-percent').fill('0');
        await expect(page.getByTestId('invoice-total')).toHaveText('120.00 €');
      },
    },
    {
      name: 'Ulož F1 a obnov stránku.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await expect(page.getByTestId('invoice-ico')).toHaveValue('00000000');
        await page.getByTestId('save-invoice').click();
        await reload(page);
        await expect(page.getByTestId('invoice-ico')).toHaveValue('00000000');
        await expect(page.getByTestId('invoice-item')).toContainText('Konzultácia');
        await expect(page.getByTestId('invoice-item')).toContainText('100 €');
      },
    },
  ],
};

export default browserCase;

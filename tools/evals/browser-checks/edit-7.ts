import type { BrowserCase } from './types';
import { expect, open, reload } from './helpers';

const browserCase: BrowserCase = {
  caseId: 'edit-7',
  checks: [
    {
      name: 'Skopíruj ponuku C1.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('copy-quote-C1').click();
        await expect(page.getByTestId('quote-C1')).toBeVisible();
        await expect(page.getByTestId('quote-C2')).toBeVisible();
        await expect(page.getByTestId('quantity-C2-P1')).toHaveValue('2');
        await expect(page.getByTestId('quote-total-C2')).toHaveText('Spolu: 30.00 €');
      },
    },
    {
      name: 'V kópii nastav množstvo na 3.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('copy-quote-C1').click();
        await page.getByTestId('quantity-C2-P1').fill('3');
        await expect(page.getByTestId('quote-total-C2')).toHaveText('Spolu: 45.00 €');
        await expect(page.getByTestId('quantity-C1-P1')).toHaveValue('2');
        await expect(page.getByTestId('quote-total-C1')).toHaveText('Spolu: 30.00 €');
      },
    },
    {
      name: 'Znova otvor pôvodnú C1.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await expect(page.getByTestId('quote-C1')).toBeVisible();
        await expect(page.getByTestId('quantity-C1-P1')).toHaveValue('2');
        await expect(page.getByTestId('quote-total-C1')).toHaveText('Spolu: 30.00 €');
        await page.getByTestId('quantity-C1-P1').fill('3');
        await expect(page.getByTestId('quote-total-C1')).toHaveText('Spolu: 45.00 €');
        await page.getByTestId('quantity-C1-P1').fill('2');
        await expect(page.getByTestId('quote-total-C1')).toHaveText('Spolu: 30.00 €');
        await page.getByTestId('save-quote-C1').click();
        await expect(page.getByRole('status')).toHaveText('Ponuka C1 je uložená.');
        await reload(page);
        await expect(page.getByTestId('quantity-C1-P1')).toHaveValue('2');
        await expect(page.getByTestId('quote-total-C1')).toHaveText('Spolu: 30.00 €');
      },
    },
  ],
};

export default browserCase;

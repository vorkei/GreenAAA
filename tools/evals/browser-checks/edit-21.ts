import type { BrowserCase } from './types';
import { expect, open, reload } from './helpers';

const browserCase: BrowserCase = {
  caseId: 'edit-21',
  checks: [
    {
      name: 'Assign Passport to Documents and Socks to Clothing.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('category-passport').selectOption('documents');
        await page.getByTestId('category-socks').selectOption('clothing');
        await expect(page.getByTestId('group-documents').getByTestId('item-passport')).toBeVisible();
        await expect(page.getByTestId('group-documents').getByTestId('item-socks')).toHaveCount(0);
        await expect(page.getByTestId('group-clothing').getByTestId('item-socks')).toBeVisible();
        await expect(page.getByTestId('group-clothing').getByTestId('item-passport')).toHaveCount(0);
      },
    },
    {
      name: 'Reload the packing page.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('category-passport').selectOption('documents');
        await page.getByTestId('category-socks').selectOption('clothing');
        await reload(page);
        await expect(page.getByTestId('category-passport')).toHaveValue('documents');
        await expect(page.getByTestId('category-socks')).toHaveValue('clothing');
        await expect(page.getByTestId('group-documents').getByTestId('item-passport')).toBeVisible();
        await expect(page.getByTestId('group-clothing').getByTestId('item-socks')).toBeVisible();
      },
    },
    {
      name: 'Check Socks as packed.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await expect(page.getByTestId('packed-counter')).toHaveText('1 out of 2');
        await expect(page.getByTestId('packed-passport')).toBeChecked();
        await expect(page.getByTestId('packed-socks')).not.toBeChecked();
        await page.getByTestId('packed-socks').check();
        await expect(page.getByTestId('packed-counter')).toHaveText('2 out of 2');
        await expect(page.getByTestId('packed-passport')).toBeChecked();
        await expect(page.getByTestId('packed-socks')).toBeChecked();
        await reload(page);
        await expect(page.getByTestId('packed-counter')).toHaveText('2 out of 2');
        await expect(page.getByTestId('packed-passport')).toBeChecked();
        await expect(page.getByTestId('packed-socks')).toBeChecked();
      },
    },
  ],
};

export default browserCase;

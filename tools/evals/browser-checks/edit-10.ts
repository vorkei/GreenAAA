import type { BrowserCase } from './types';
import { expect, open, reload } from './helpers';

const browserCase: BrowserCase = {
  caseId: 'edit-10',
  checks: [
    {
      name: 'Zapni řazení podle názvu vzestupně.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('sort-select').selectOption('asc');
        const items = page.getByTestId('book-list').locator('li');
        await expect(items).toHaveCount(2);
        await expect(items.nth(0)).toContainText('Atlas');
        await expect(items.nth(1)).toContainText('Zebra');
      },
    },
    {
      name: 'Přepni řazení sestupně.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('sort-select').selectOption('asc');
        await expect(page.getByTestId('book-list').locator('li').nth(0)).toContainText('Atlas');
        await page.getByTestId('sort-select').selectOption('desc');
        const items = page.getByTestId('book-list').locator('li');
        await expect(items).toHaveCount(2);
        await expect(items.nth(0)).toContainText('Zebra');
        await expect(items.nth(1)).toContainText('Atlas');
      },
    },
    {
      name: 'Vrať půjčenou Zebru.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await expect(page.getByTestId('book-status-zebra')).toHaveText('Půjčená čtenáři TEST');
        await expect(page.getByTestId('book-status-atlas')).toHaveText('Dostupná');
        await page.getByTestId('return-zebra').click();
        await expect(page.getByTestId('book-status-zebra')).toHaveText('Dostupná');
        await expect(page.getByTestId('book-status-atlas')).toHaveText('Dostupná');
        await reload(page);
        await expect(page.getByTestId('book-status-zebra')).toHaveText('Dostupná');
        await expect(page.getByTestId('book-status-atlas')).toHaveText('Dostupná');
      },
    },
  ],
};

export default browserCase;

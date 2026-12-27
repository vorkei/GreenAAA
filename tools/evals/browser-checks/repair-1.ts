import type { BrowserCase } from './types';
import { expect, open } from './helpers';

const browserCase: BrowserCase = {
  caseId: 'repair-1',
  checks: [
    {
      name: 'Otvor počítadlo v čistom prehliadači.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await expect(page.getByTestId('counter-value')).toHaveText('0');
        await expect(page.getByTestId('counter-add')).toBeVisible();
      },
    },
    {
      name: 'Stlač Pridať dvakrát.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('counter-add').click();
        await page.getByTestId('counter-add').click();
        await expect(page.getByTestId('counter-value')).toHaveText('2');
      },
    },
    {
      name: 'Stlač Odobrať raz.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('counter-add').click();
        await page.getByTestId('counter-add').click();
        await page.getByTestId('counter-remove').click();
        await expect(page.getByTestId('counter-value')).toHaveText('1');
      },
    },
  ],
};

export default browserCase;

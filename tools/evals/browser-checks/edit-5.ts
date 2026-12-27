import type { BrowserCase } from './types';
import { expect, open, reload } from './helpers';

const browserCase: BrowserCase = {
  caseId: 'edit-5',
  checks: [
    {
      name: 'Do vyhľadávania zadaj sip.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('client-search').fill('sip');
        await expect(page.getByTestId('client-sip')).toBeVisible();
        await expect(page.getByTestId('client-sip')).toContainText('Klient Šíp');
        await expect(page.getByTestId('client-hruska')).toBeHidden();
      },
    },
    {
      name: 'Vymaž dopyt.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('client-search').fill('sip');
        await expect(page.getByTestId('client-hruska')).toBeHidden();
        await page.getByTestId('client-search').fill('');
        await expect(page.getByTestId('client-sip')).toBeVisible();
        await expect(page.getByTestId('client-hruska')).toBeVisible();
      },
    },
    {
      name: 'Uprav poznámku Hrušku na Zajtra a obnov stránku.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await expect(page.getByTestId('note-hruska')).toHaveValue('Večer');
        await page.getByTestId('note-hruska').fill('Zajtra');
        await expect(page.getByTestId('note-hruska')).toHaveValue('Zajtra');
        await reload(page);
        await expect(page.getByTestId('note-hruska')).toHaveValue('Zajtra');
      },
    },
  ],
};

export default browserCase;

import type { BrowserCase } from './types';
import { expect, open } from './helpers';

const browserCase: BrowserCase = {
  caseId: 'edit-3',
  checks: [
    {
      name: 'Pre Matice nastav hranicu 5 kusov.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('threshold-matice').fill('5');
        await expect(page.getByTestId('warning-matice')).toBeVisible();
        await expect(page.getByTestId('warning-matice')).toContainText(/nízky stav/i);
      },
    },
    {
      name: 'Prijmi ďalšie 3 matice.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('threshold-matice').fill('5');
        await expect(page.getByTestId('warning-matice')).toBeVisible();
        await page.getByTestId('move-item').selectOption('matice');
        await page.getByTestId('move-amount').fill('3');
        await page.getByTestId('stock-receive').click();
        await expect(page.getByTestId('stock-matice')).toHaveText('Matice: 6 ks');
        await expect(page.getByTestId('warning-matice')).toBeHidden();
      },
    },
    {
      name: 'Pokús sa vydať 11 skrutiek.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('move-item').selectOption('skrutky');
        await page.getByTestId('move-amount').fill('11');
        await page.getByTestId('stock-issue').click();
        await expect(page.getByRole('alert')).toHaveText('Nedostatočný stav na sklade.');
        await expect(page.getByTestId('stock-skrutky')).toHaveText('Skrutky: 10 ks');
      },
    },
  ],
};

export default browserCase;

import type { BrowserCase } from './types';
import { expect, open } from './helpers';

const browserCase: BrowserCase = {
  caseId: 'edit-4',
  checks: [
    {
      name: 'Do N1 zadaj prestávku 45 minút.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('shift-open-N1').click();
        await expect(page.getByTestId('shift-hours-N1')).toContainText('8 hodín');
        await page.getByTestId('break-N1').fill('45');
        await expect(page.getByTestId('shift-hours-N1')).toContainText('7 hodín 15 minút');
      },
    },
    {
      name: 'Skús prestávku 500 minút.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('shift-open-N1').click();
        await page.getByTestId('break-N1').fill('500');
        await expect(page.getByRole('alert')).toBeVisible();
        await expect(page.getByTestId('shift-hours-N1')).toContainText('8 hodín');
      },
    },
    {
      name: 'Otvor dennú zmenu D1.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('shift-open-D1').click();
        await expect(page.getByTestId('shift-hours-D1')).toContainText('8 hodín');
      },
    },
  ],
};

export default browserCase;

import type { BrowserCase } from './types';
import { expect, open } from './helpers';

const browserCase: BrowserCase = {
  caseId: 'edit-19',
  checks: [
    {
      name: 'Open Reading on March 2.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await expect(page.getByTestId('habit-name')).toHaveText('Reading');
        await expect(page.getByTestId('completion-2026-03-01')).toBeVisible();
        await expect(page.getByTestId('completion-2026-03-02')).toBeVisible();
        await expect(page.getByTestId('completion-2026-03-03')).toHaveCount(0);
        await expect(page.getByTestId('streak-count')).toHaveText('2 days');
      },
    },
    {
      name: 'Mark March 4 complete with March 3 still empty.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('completion-date').fill('2026-03-04');
        await page.getByTestId('add-completion').click();
        await expect(page.getByTestId('completion-2026-03-04')).toBeVisible();
        await expect(page.getByTestId('completion-2026-03-03')).toHaveCount(0);
        await expect(page.getByTestId('streak-count')).toHaveText('1 day');
      },
    },
    {
      name: 'Mark March 4 complete again.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('completion-date').fill('2026-03-04');
        await page.getByTestId('add-completion').click();
        await expect(page.getByTestId('completion-2026-03-04')).toBeVisible();
        await expect(page.getByTestId('completion-count')).toHaveText('Completions: 3');
        await page.getByTestId('completion-date').fill('2026-03-04');
        await page.getByTestId('add-completion').click();
        await expect(page.getByRole('alert')).toHaveText('March 4, 2026 is already marked complete.');
        await expect(page.getByTestId('completion-count')).toHaveText('Completions: 3');
        await expect(page.getByTestId('completion-2026-03-04')).toHaveCount(1);
        await expect(page.getByTestId('completion-list').locator('li')).toHaveCount(3);
      },
    },
  ],
};

export default browserCase;

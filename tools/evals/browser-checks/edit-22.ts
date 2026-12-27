import type { BrowserCase } from './types';
import { expect, open, reload, text } from './helpers';

const browserCase: BrowserCase = {
  caseId: 'edit-22',
  checks: [
    {
      name: 'Open the goal dashboard.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await expect(page.getByTestId('goal-amount')).toHaveText('100');
        await expect(page.getByTestId('pledge-total')).toHaveText('50');
        await expect(page.getByTestId('progress-bar')).toHaveAttribute('aria-valuenow', '50');
        await expect(page.getByTestId('progress-text')).toHaveText('50 of 100');
      },
    },
    {
      name: 'Change the goal to 200.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('goal-input').fill('200');
        await page.getByTestId('save-goal').click();
        await expect(page.getByTestId('goal-amount')).toHaveText('200');
        await expect(page.getByTestId('pledge-total')).toHaveText('50');
        await expect(page.getByTestId('pledge-P1')).toBeVisible();
        await expect(page.getByTestId('pledge-P2')).toBeVisible();
        await expect(page.getByTestId('progress-bar')).toHaveAttribute('aria-valuenow', '25');
      },
    },
    {
      name: 'Delete the pledge of 20.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await expect(page.getByTestId('goal-amount')).toHaveText('100');
        await expect(page.getByTestId('pledge-total')).toHaveText('50');
        await page.getByTestId('goal-input').fill('200');
        await page.getByTestId('save-goal').click();
        await expect(page.getByTestId('goal-amount')).toHaveText('200');
        await expect(page.getByTestId('pledge-total')).toHaveText('50');
        await page.getByTestId('remove-P1').click();
        await expect(page.getByTestId('pledge-P1')).toHaveCount(0);
        await expect(page.getByTestId('pledge-P2')).toBeVisible();
        await expect(page.getByTestId('pledge-total')).toHaveText('30');
        await expect(page.getByTestId('goal-amount')).toHaveText('200');
        const total = Number(await text(page, 'pledge-total'));
        const goal = Number(await text(page, 'goal-amount'));
        expect(total).toBe(30);
        expect(goal).toBe(200);
        expect((total * 100) / goal).toBe(15);
        await reload(page);
        await expect(page.getByTestId('pledge-P1')).toHaveCount(0);
        await expect(page.getByTestId('pledge-total')).toHaveText('30');
        await expect(page.getByTestId('goal-amount')).toHaveText('200');
      },
    },
  ],
};

export default browserCase;

import type { BrowserCase } from './types';
import { expect, open } from './helpers';

const browserCase: BrowserCase = {
  caseId: 'edit-18',
  checks: [
    {
      name: 'Select High priority and Open status.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('priority-filter').selectOption('high');
        await page.getByTestId('status-filter').selectOption('open');
        await expect(page.getByTestId('ticket-T1')).toBeVisible();
        await expect(page.getByTestId('ticket-T2')).toHaveCount(0);
        await expect(page.getByTestId('ticket-T3')).toHaveCount(0);
        await expect(page.getByTestId('ticket-list').locator('li')).toHaveCount(1);
      },
    },
    {
      name: 'Change status filtering to All.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('priority-filter').selectOption('high');
        await page.getByTestId('status-filter').selectOption('open');
        await expect(page.getByTestId('ticket-T1')).toBeVisible();
        await expect(page.getByTestId('ticket-T2')).toHaveCount(0);
        await page.getByTestId('status-filter').selectOption('all');
        await expect(page.getByTestId('ticket-T1')).toBeVisible();
        await expect(page.getByTestId('ticket-T3')).toBeVisible();
        await expect(page.getByTestId('ticket-T2')).toHaveCount(0);
        await expect(page.getByTestId('ticket-list').locator('li')).toHaveCount(2);
      },
    },
    {
      name: 'Clear priority filtering and select Open.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('status-filter').selectOption('open');
        await expect(page.getByTestId('ticket-T1')).toBeVisible();
        await expect(page.getByTestId('ticket-T1')).toContainText('T1');
        await expect(page.getByTestId('ticket-T2')).toBeVisible();
        await expect(page.getByTestId('ticket-T2')).toContainText('T2');
        await expect(page.getByTestId('ticket-T3')).toHaveCount(0);
      },
    },
  ],
};

export default browserCase;

import type { BrowserCase } from './types';
import { expect, open, reload } from './helpers';

const browserCase: BrowserCase = {
  caseId: 'edit-16',
  checks: [
    {
      name: 'Stiskni smazání R1 a zvol Zrušit.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('delete-R1').click();
        await expect(page.getByTestId('confirm-dialog')).toBeVisible();
        await expect(page.getByTestId('confirm-dialog')).toContainText('R1');
        await page.getByTestId('cancel-delete').click();
        await expect(page.getByTestId('claim-R1')).toBeVisible();
        await expect(page.getByTestId('claim-R2')).toBeVisible();
        await expect(page.getByTestId('claim-list').locator('li')).toHaveCount(2);
      },
    },
    {
      name: 'Znovu smaž R1 a potvrď.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('delete-R1').click();
        await expect(page.getByTestId('confirm-dialog')).toBeVisible();
        await page.getByTestId('confirm-delete').click();
        await expect(page.getByTestId('claim-R1')).toHaveCount(0);
        await expect(page.getByTestId('claim-R2')).toBeVisible();
        await expect(page.getByTestId('claim-list').locator('li')).toHaveCount(1);
        await reload(page);
        await expect(page.getByTestId('claim-R1')).toHaveCount(0);
        await expect(page.getByTestId('claim-R2')).toBeVisible();
        await expect(page.getByTestId('claim-list').locator('li')).toHaveCount(1);
      },
    },
    {
      name: 'Otevři detail R2.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('detail-R2').click();
        await expect(page.getByTestId('claim-note-R2')).toContainText('Vadný zip');
        await expect(page.getByTestId('claim-document-R2')).toContainText('2026-002');
        await reload(page);
        await page.getByTestId('detail-R2').click();
        await expect(page.getByTestId('claim-note-R2')).toContainText('Vadný zip');
        await expect(page.getByTestId('claim-document-R2')).toContainText('2026-002');
        await expect(page.getByTestId('claim-R1')).toBeVisible();
        await expect(page.getByTestId('claim-R2')).toBeVisible();
      },
    },
  ],
};

export default browserCase;

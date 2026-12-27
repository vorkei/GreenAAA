import type { BrowserCase } from './types';
import { expect, open, reload } from './helpers';

const browserCase: BrowserCase = {
  caseId: 'edit-8',
  checks: [
    {
      name: 'Vyber zónu B.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('zone-filter').selectOption('B');
        await expect(page.getByTestId('delivery-R2')).toBeVisible();
        await expect(page.getByTestId('delivery-R1')).toBeHidden();
        await expect(page.getByTestId('delivery-total')).toHaveText('Spolu: 4 obedy');
      },
    },
    {
      name: 'Vráť filter na všetky zóny.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('zone-filter').selectOption('B');
        await expect(page.getByTestId('delivery-R1')).toBeHidden();
        await page.getByTestId('zone-filter').selectOption('all');
        await expect(page.getByTestId('delivery-R1')).toBeVisible();
        await expect(page.getByTestId('delivery-R2')).toBeVisible();
        await expect(page.getByTestId('delivery-total')).toHaveText('Spolu: 6 obedov');
      },
    },
    {
      name: 'Označ R1 za doručený.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await expect(page.getByTestId('delivery-R1')).toContainText('Čakajúca');
        await expect(page.getByTestId('delivery-R2')).toContainText('Čakajúca');
        await page.getByTestId('deliver-R1').click();
        await expect(page.getByTestId('delivery-R1')).toContainText('Doručená');
        await expect(page.getByTestId('delivery-R2')).toContainText('Čakajúca');
        await reload(page);
        await expect(page.getByTestId('delivery-R1')).toContainText('Doručená');
        await expect(page.getByTestId('delivery-R2')).toContainText('Čakajúca');
      },
    },
  ],
};

export default browserCase;

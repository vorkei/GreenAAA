import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import type { BrowserCase } from './types';
import { expect, open } from './helpers';

async function downloadCsv(page: Page, baseURL: string): Promise<{ content: string; filename: string }> {
  await open(page, baseURL);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('export-csv').click(),
  ]);
  const path = await download.path();
  if (path === null) throw new Error('Stažený CSV soubor není dostupný.');
  return { content: readFileSync(path, 'utf8'), filename: download.suggestedFilename() };
}

const browserCase: BrowserCase = {
  caseId: 'edit-15',
  checks: [
    {
      name: 'Stáhni výdaje jako CSV.',
      run: async (page, baseURL) => {
        const { content, filename } = await downloadCsv(page, baseURL);
        expect(filename).toMatch(/\.csv$/i);
        expect(content).toContain('Dřevo');
        expect(content).toContain('Doprava');
      },
    },
    {
      name: 'Otevři obsah staženého souboru.',
      run: async (page, baseURL) => {
        const { content } = await downloadCsv(page, baseURL);
        expect(content).toContain('125,50');
        expect(content).toContain('74,50');
      },
    },
    {
      name: 'V aplikaci vyfiltruj kategorii Doprava.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await expect(page.getByTestId('expense-total')).toHaveText('Celkem: 200,00 Kč');
        await page.getByTestId('category-filter').selectOption('Doprava');
        await expect(page.getByTestId('expense-E2')).toBeVisible();
        await expect(page.getByTestId('expense-E2')).toContainText('74,50 Kč');
        await expect(page.getByTestId('expense-E1')).toHaveCount(0);
      },
    },
  ],
};

export default browserCase;

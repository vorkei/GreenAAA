import type { BrowserCase } from './types';
import { expect, open, reload } from './helpers';

const browserCase: BrowserCase = {
  caseId: 'edit-17',
  checks: [
    {
      name: 'Přejmenuj Police na Police modrá.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('rename-input-police').fill('Police modrá');
        await page.getByTestId('rename-save-police').click();
        await expect(page.getByTestId('task-name-police')).toHaveText('Police modrá');
        await expect(page.getByTestId('column-rozpracovano').getByTestId('task-police')).toHaveCount(1);
      },
    },
    {
      name: 'Obnov stránku.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('rename-input-police').fill('Police modrá');
        await page.getByTestId('rename-save-police').click();
        await expect(page.getByTestId('task-name-police')).toHaveText('Police modrá');
        await reload(page);
        await expect(page.getByTestId('task-name-police')).toHaveText('Police modrá');
        await expect(page.getByTestId('column-rozpracovano').getByTestId('task-police')).toHaveCount(1);
        await expect(page.getByTestId('column-ceka').getByTestId('task-police')).toHaveCount(0);
        await expect(page.getByTestId('column-hotovo').getByTestId('task-police')).toHaveCount(0);
      },
    },
    {
      name: 'Přesuň Stůl do Hotovo.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await expect(page.getByTestId('column-rozpracovano').getByTestId('task-police')).toHaveCount(1);
        await expect(page.getByTestId('task-name-police')).toHaveText('Police');
        await expect(page.getByTestId('column-ceka').getByTestId('task-stul')).toHaveCount(1);
        await expect(page.getByTestId('column-hotovo').getByTestId('task-stul')).toHaveCount(0);
        await page.getByTestId('move-stul-hotovo').click();
        await expect(page.getByTestId('column-hotovo').getByTestId('task-stul')).toHaveCount(1);
        await expect(page.getByTestId('column-ceka').getByTestId('task-stul')).toHaveCount(0);
        await expect(page.getByTestId('task-stul')).toHaveCount(1);
        await expect(page.getByTestId('task-name-stul')).toHaveText('Stůl');
        await expect(page.getByTestId('column-rozpracovano').getByTestId('task-police')).toHaveCount(1);
        await expect(page.getByTestId('task-name-police')).toHaveText('Police');
        await reload(page);
        await expect(page.getByTestId('column-hotovo').getByTestId('task-stul')).toHaveCount(1);
        await expect(page.getByTestId('task-stul')).toHaveCount(1);
        await expect(page.getByTestId('column-rozpracovano').getByTestId('task-police')).toHaveCount(1);
        await expect(page.getByTestId('task-name-police')).toHaveText('Police');
      },
    },
  ],
};

export default browserCase;

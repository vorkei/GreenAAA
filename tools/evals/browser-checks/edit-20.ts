import type { BrowserCase } from './types';
import { expect, open } from './helpers';

const browserCase: BrowserCase = {
  caseId: 'edit-20',
  checks: [
    {
      name: 'Select kilograms for Rice.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await expect(page.getByTestId('recipe-name')).toHaveText('Rice');
        await page.getByTestId('unit-select').selectOption('kilograms');
        await expect(page.getByTestId('recipe-quantity')).toHaveText('0.5 kilograms');
        await expect(page.getByTestId('recipe-servings')).toHaveText('Serves 2');
      },
    },
    {
      name: 'Change servings to 4.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await page.getByTestId('unit-select').selectOption('kilograms');
        await page.getByTestId('servings-input').fill('4');
        await expect(page.getByTestId('recipe-quantity')).toHaveText('1 kilogram');
        await expect(page.getByTestId('recipe-servings')).toHaveText('Serves 4');
      },
    },
    {
      name: 'Switch back to grams and 2 servings.',
      run: async (page, baseURL) => {
        await open(page, baseURL);
        await expect(page.getByTestId('recipe-quantity')).toHaveText('500 grams');
        await expect(page.getByTestId('recipe-servings')).toHaveText('Serves 2');
        await expect(page.getByTestId('recipe-original')).toHaveText('Original: 500 grams for 2 servings');
        await page.getByTestId('servings-input').fill('4');
        await expect(page.getByTestId('recipe-quantity')).toHaveText('1000 grams');
        await expect(page.getByTestId('recipe-original')).toHaveText('Original: 500 grams for 2 servings');
        await page.getByTestId('servings-input').fill('2');
        await expect(page.getByTestId('recipe-quantity')).toHaveText('500 grams');
        await expect(page.getByTestId('recipe-servings')).toHaveText('Serves 2');
        await expect(page.getByTestId('recipe-original')).toHaveText('Original: 500 grams for 2 servings');
      },
    },
  ],
};

export default browserCase;

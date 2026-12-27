import type { Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { numericValues, open, visibleText } from './helpers';
import { becomes, fillField, hides, shows } from './flow';

const price = (page: Page, context: BrowserCheckContext, value: string | number) => fillField(page, context, /cena.*\bA\b/i, value);

async function total(page: Page): Promise<number | undefined> {
  const line = (await visibleText(page)).split('\n').find(item => /^(celkem|celkový|součet)/i.test(item)) ?? '';
  return numericValues(line)[0];
}

const browserCase: BrowserCase = {
  caseId: 'repair-9', checks: [],
  sequence: [
    {
      name: 'Prázdná cena ukáže chybu, ne NaN.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /Nabídka/);
        await becomes('Součet na začátku není 30 Kč.', () => total(page), 30);
        await price(page, context, '');
        await hides(page, 'Na stránce je NaN nebo jiná technická hodnota.', /NaN|undefined|null|Infinity/);
        await shows(page, 'Chybí srozumitelná zpráva o prázdné ceně.', /(zadejte|vyplňte|doplňte|chybí|chybějící|neplatn|prázdn|musí být|povinn)/i);
      },
    },
    {
      name: 'Nová cena dá součet 35 Kč.',
      run: async (page, _baseURL, context) => {
        await price(page, context, 15);
        await becomes('Součet není 35 Kč.', () => total(page), 35);
      },
    },
    {
      name: 'Množství násobí cenu.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /Nabídka/);
        await price(page, context, 15);
        await fillField(page, context, /množství.*\bB\b/i, 2);
        await becomes('Součet není 55 Kč.', () => total(page), 55);
      },
    },
  ],
};

export default browserCase;

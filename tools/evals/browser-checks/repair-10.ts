import type { Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { ambiguous, numericValues, open } from './helpers';
import { ResultMismatchError } from './controls';
import { becomes, card, fillField, press } from './flow';

const item = (page: Page, name: string) => card(page, new RegExp(`${name}[\\s\\S]*sklad`, 'i'));

async function stock(page: Page, name: string): Promise<number | undefined> {
  const line = (await (await item(page, name)).innerText()).split('\n').find(text => /^(skladem|zůstatek|zásoba)/i.test(text.trim())) ?? '';
  return numericValues(line)[0];
}

const amount = async (page: Page, context: BrowserCheckContext, name: string, value: number) =>
  fillField(page, context, /počet|množství|kus/i, value, await item(page, name));

const browserCase: BrowserCase = {
  caseId: 'repair-10', checks: [],
  sequence: [
    {
      name: 'Nelze vydat víc, než je skladem.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /Sklad/);
        await becomes('Na začátku není skladem 1 vrtačka.', () => stock(page, 'Vrtačka'), 1);
        await amount(page, context, 'Vrtačka', 2);
        const issue = (await item(page, 'Vrtačka')).getByRole('button', { name: /vydat|výdej/i });
        if (await issue.count() === 0) throw new ResultMismatchError('Tlačítko Vydat chybí.');
        if (await issue.count() > 1) ambiguous('Tlačítko Vydat není jednoznačné.');
        // A disabled button is also a correct way to refuse.
        if (await issue.isEnabled()) await issue.click();
        await page.waitForTimeout(200);
        await becomes('Odmítnutý výdej změnil zůstatek.', () => stock(page, 'Vrtačka'), 1);
      },
    },
    {
      name: 'Poslední vrtačku lze vydat.',
      run: async (page, _baseURL, context) => {
        await amount(page, context, 'Vrtačka', 1);
        await press(page, /vydat|výdej/i, await item(page, 'Vrtačka'));
        await becomes('Po výdeji poslední vrtačky není zůstatek 0.', () => stock(page, 'Vrtačka'), 0);
      },
    },
    {
      name: 'Příjem zvýší počet kladiv na 7.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /Sklad/);
        await amount(page, context, 'Kladivo', 3);
        await press(page, /přijmout|příjem/i, await item(page, 'Kladivo'));
        await becomes('Příjem nezvýšil počet kladiv na 7.', () => stock(page, 'Kladivo'), 7);
      },
    },
  ],
};

export default browserCase;

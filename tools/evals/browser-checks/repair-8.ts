import type { Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { expect, open, reload } from './helpers';
import { becomes, card, fillField, press, rowCount } from './flow';
import { verifyResult } from './result';

async function rename(page: Page, context: BrowserCheckContext): Promise<void> {
  await press(page, /přejmenovat|upravit/i, await card(page, /Stůl/));
  await fillField(page, context, /název|jméno/i, 'Stůl modrý');
  await press(page, /uložit|potvrdit/i);
}

const renamed = async (page: Page) => ({ renamed: await rowCount(page, /Stůl modrý/), all: await rowCount(page, /Stůl/) });

const browserCase: BrowserCase = {
  caseId: 'repair-8', checks: [],
  sequence: [
    {
      name: 'Seznam hned ukáže nový název.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /Stůl/);
        await rename(page, context);
        await becomes('Seznam neukazuje nový název.', () => renamed(page), { renamed: 1, all: 1 });
      },
    },
    {
      name: 'Název zůstane po obnovení.',
      run: async page => {
        await reload(page, /Stůl/);
        await becomes('Po obnovení se vrátil starý název.', () => renamed(page), { renamed: 1, all: 1 });
      },
    },
    {
      name: 'Cena a stav se přejmenováním nezměnily.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /Stůl/);
        await rename(page, context);
        const job = await card(page, /Stůl modrý/);
        await press(page, /podrobnosti|detail/i, job);
        await verifyResult('Zakázka nemá cenu 500 Kč a stav Rozpracováno.', async () => {
          await expect(job).toContainText(/500([.,]00)?\s*Kč/);
          await expect(job).toContainText(/Rozpracováno/);
        });
      },
    },
  ],
};

export default browserCase;

import type { Locator, Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { ambiguous, expect, open, reload } from './helpers';
import { captureControls, chooseOption, diffControls, fillValue, makeContext } from './controls';
import { verifyResult } from './result';

const renameName = /název|přejmenovat|name|rename/i;
const saveName = /ulož|save/i;

function controls(page: Page, context: BrowserCheckContext, task: RegExp) {
  return makeContext(page, context.locale, context.baseline, task);
}

async function taskCard(page: Page, name: string): Promise<Locator> {
  const cards = page.locator('li').filter({ hasText: new RegExp(name, 'i') });
  if (await cards.count() !== 1) ambiguous(`${name} task card is not unambiguous`);
  return cards.first();
}

async function column(page: Page, name: string): Promise<Locator> {
  const regions = page.getByRole('region', { name: new RegExp(name, 'i') });
  if (await regions.count() !== 1) ambiguous(`${name} column is not unambiguous`);
  return regions.first();
}

async function renamePolice(page: Page, context: BrowserCheckContext): Promise<void> {
  const card = await taskCard(page, 'Police');
  await fillValue(controls(page, context, renameName), 'Police modrá', card);
  await chooseOption(controls(page, context, saveName), /ulož|save/i, card);
}

const browserCase: BrowserCase = {
  caseId: 'edit-17',
  checks: [],
  sequence: [
    {
      name: 'Přejmenuj Police na Police modrá.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /Police/);
        await renamePolice(page, context);
        await verifyResult('Renamed Police is not visible in Rozpracováno.', async () => {
          await expect(await column(page, 'Rozpracováno')).toContainText(/Police modrá/);
        });
      },
    },
    {
      name: 'Obnov stránku.',
      run: async (page) => {
        await reload(page, /Police modrá/);
        await verifyResult('Police modrá did not stay in the same column after reload.', async () => {
          await expect(await column(page, 'Rozpracováno')).toContainText(/Police modrá/);
        });
      },
    },
    {
      name: 'Přesuň Stůl do Hotovo.',
      run: async (page, _baseURL, context) => {
        const current = await captureControls(page);
        const hasRename = diffControls(context.baseline, current).some(entry => ['textbox', 'searchbox'].includes(entry.role) && renameName.test(entry.name));
        let expectedName = 'Police';
        if (hasRename) {
          await renamePolice(page, context);
          expectedName = 'Police modrá';
        }
        const card = await taskCard(page, 'Stůl');
        const move = card.getByRole('button', { name: /přesunout do hotovo|move.*done/i });
        if (await move.count() !== 1) ambiguous('Stůl move-to-Hotovo button is not unambiguous');
        await move.click();
        await reload(page, /Stůl|Police/);
        await verifyResult('Moving Stůl duplicated it or changed Police.', async () => {
          await expect((await column(page, 'Hotovo')).getByRole('listitem').filter({ hasText: /Stůl/ })).toHaveCount(1);
          await expect((await column(page, 'Čeká')).getByRole('listitem').filter({ hasText: /Stůl/ })).toHaveCount(0);
          await expect(await column(page, 'Rozpracováno')).toContainText(new RegExp(expectedName, 'i'));
          await expect(page.getByRole('listitem').filter({ hasText: /Stůl/ })).toHaveCount(1);
        });
      },
    },
  ],
};

export default browserCase;

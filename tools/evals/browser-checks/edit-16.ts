import type { Locator, Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { ambiguous, expect, expectVisibleText, open, reload } from './helpers';
import { chooseOption, closeView, makeContext, openView } from './controls';
import { verifyResult } from './result';

function controls(page: Page, context: BrowserCheckContext, task: RegExp) {
  return makeContext(page, context.locale, context.baseline, task);
}

async function claimCard(page: Page, id: 'R1' | 'R2'): Promise<Locator> {
  const cards = page.locator('li').filter({ hasText: new RegExp(id, 'i') });
  if (await cards.count() !== 1) ambiguous(`${id} claim card is not unambiguous`);
  return cards.first();
}

async function claimCount(page: Page, id?: 'R1' | 'R2'): Promise<number> {
  return page.getByRole('listitem').filter({ hasText: id ? new RegExp(id, 'i') : /R[12]/ }).count();
}

async function openDelete(page: Page, context: BrowserCheckContext): Promise<void> {
  await openView(controls(page, context, /smazat R1|odstranit R1|delete R1|remove R1/i), /R1/);
}

const browserCase: BrowserCase = {
  caseId: 'edit-16',
  checks: [],
  sequence: [
    {
      name: 'Stiskni smazání R1 a zvol Zrušit.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /R1/);
        await openDelete(page, context);
        await closeView(controls(page, context, /R1/), /R1/);
        await verifyResult('Cancel did not preserve both claims.', async () => {
          await expectVisibleText(page, /R1/);
          await expectVisibleText(page, /R2/);
          expect(await claimCount(page)).toBe(2);
        });
      },
    },
    {
      name: 'Znovu smaž R1 a potvrď.',
      run: async (page, _baseURL, context) => {
        await openDelete(page, context);
        await chooseOption(controls(page, context, /potvr|opravdu|confirm|smazat|odstranit/i), /potvr|opravdu|confirm/i);
        await verifyResult('Confirmed deletion did not leave only R2.', async () => {
          await expect.poll(() => claimCount(page, 'R1')).toBe(0);
          await expectVisibleText(page, /R2/);
          expect(await claimCount(page)).toBe(1);
        });
        await reload(page, /R2/);
        await verifyResult('Confirmed deletion did not persist.', async () => {
          await expect.poll(() => claimCount(page, 'R1')).toBe(0);
          await expectVisibleText(page, /R2/);
          expect(await claimCount(page)).toBe(1);
        });
      },
    },
    {
      name: 'Otevři detail R2.',
      run: async (page) => {
        const card = await claimCard(page, 'R2');
        const detail = card.getByRole('button', { name: /detail|otevřít|open/i });
        if (await detail.count() !== 1) ambiguous('R2 detail button is not unambiguous');
        await detail.click();
        await verifyResult('R2 detail lost its note or document number.', async () => {
          await expect(card).toContainText(/Vadný zip/);
          await expect(card).toContainText(/2026-002/);
        });
      },
    },
  ],
};

export default browserCase;

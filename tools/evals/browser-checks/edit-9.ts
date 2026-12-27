import type { Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { ambiguous, expect, expectNoVisibleText, expectVisibleText, open } from './helpers';
import { amount, captureControls, closeView, diffControls, makeContext, openView } from './controls';
import { verifyResult } from './result';

const printButtonName = /((tlač|print|náhľad|preview|doklad).*O1|O1.*(tlač|print|náhľad|preview|doklad))/i;
const previewName = /((tlač|print|náhľad|preview).*O1|O1.*(tlač|print|náhľad|preview)|doklad O1 na tlač)/i;

function controls(page: Page, context: BrowserCheckContext, task: RegExp) {
  return makeContext(page, context.locale, context.baseline, task);
}

async function visibleButtonCount(page: Page): Promise<number> {
  return page.getByRole('button').evaluateAll(buttons => buttons.filter(button => {
    const element = button as HTMLElement;
    const style = window.getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
  }).length);
}

async function order(page: Page, id: 'O1' | 'O2') {
  const text = page.getByText(new RegExp(id)).first();
  const container = text.locator('xpath=ancestor::*[self::li or self::article][1]');
  if (await container.count() !== 1) ambiguous(`${id} container is not unambiguous`);
  return container;
}

async function expectTotal(page: Page, locale: BrowserCheckContext['locale']): Promise<void> {
  await expect.poll(async () => {
    const lines = (await page.locator('body').innerText()).split('\n').filter(line => /spolu|celkom|total/i.test(line));
    return lines.some(line => {
      try { return Math.abs(amount(line, locale) - 50) < 0.000001; }
      catch { return false; }
    });
  }).toBe(true);
}

async function openAndClosePreview(page: Page, context: BrowserCheckContext): Promise<void> {
  const current = await captureControls(page);
  const hasPrint = diffControls(context.baseline, current).some(entry => entry.role === 'button' && printButtonName.test(entry.name));
  if (!hasPrint) return;
  await openView(controls(page, context, printButtonName), previewName);
  await closeView(controls(page, context, previewName), previewName);
}

const browserCase: BrowserCase = {
  caseId: 'edit-9',
  checks: [],
  sequence: [
    {
      name: 'Otvor tlačový náhľad O1.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /O1/);
        await openView(controls(page, context, printButtonName), previewName);
        await verifyResult('O1 print view does not contain the expected order and value.', async () => {
          await expectVisibleText(page, 'O1');
          await expectVisibleText(page, /Stolička|Chair/i);
          await expectTotal(page, context.locale);
        });
      },
    },
    {
      name: 'Skontroluj tlačovú podobu O1.',
      run: async (page, _baseURL, context) => {
        await page.emulateMedia({ media: 'print' });
        await verifyResult('Print media does not show only a readable O1 document.', async () => {
          await expectVisibleText(page, 'O1');
          await expectVisibleText(page, /Stolička|Chair/i);
          await expectTotal(page, context.locale);
          await expectNoVisibleText(page, /O2/);
          await expect.poll(() => visibleButtonCount(page)).toBe(0);
        });
      },
    },
    {
      name: 'Zatvor náhľad a zmeň stav O2 na Vybavená.',
      run: async (page, _baseURL, context) => {
        await page.emulateMedia({ media: 'screen' });
        await expectVisibleText(page, 'O1');
        await openAndClosePreview(page, context);
        const second = await order(page, 'O2');
        const status = second.getByRole('button', { name: /vybaven|dokonč|completed|complete|stav|status/i });
        if (await status.count() !== 1) ambiguous('O2 status control is not unambiguous');
        await status.click();
        await verifyResult('The existing O2 status regression changed.', async () => {
          await expect(second).toContainText(/Vybavená|Hotovo|Completed|Done/i);
          const first = await order(page, 'O1');
          await expect(first).toContainText(/Prijatá|Nová|Received|New/i);
        });
      },
    },
  ],
};

export default browserCase;

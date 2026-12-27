import type { Page } from '@playwright/test';
import type { BrowserCase } from './types';
import { ambiguous, expect, expectNoVisibleText, expectVisibleText, numericValues, open } from './helpers';

const printButtonName = /((tlač|print|náhľad|preview|doklad).*O1|O1.*(tlač|print|náhľad|preview|doklad))/i;
const previewName = /((tlač|print|náhľad|preview).*O1|O1.*(tlač|print|náhľad|preview)|doklad O1 na tlač)/i;

function preview(page: Page) {
  return page.getByRole('region', { name: previewName });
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

const browserCase: BrowserCase = {
  caseId: 'edit-9',
  checks: [],
  sequence: [
    {
      name: 'Otvor tlačový náhľad O1.',
      run: async (page, baseURL) => {
        await open(page, baseURL, /O1/);
        await expectVisibleText(page, 'O1');
        await expectVisibleText(page, 'O2');
        await expectVisibleText(page, /Stolička|Chair/i);
        const button = page.getByRole('button', { name: printButtonName });
        if (await button.count() === 0) await expect(button.first()).toBeVisible();
        if (await button.count() !== 1) ambiguous('O1 print action is not unambiguous');
        await button.click();
        const document = preview(page);
        if (await document.count() !== 1) ambiguous('O1 print preview is not unambiguous');
        await expect(document).toBeVisible();
        await expect(document).toContainText(/Stolička|Chair/i);
        await expect.poll(async () => numericValues(await document.innerText()).some(value => Math.abs(value - 50) < 0.000001)).toBe(true);
      },
    },
    {
      name: 'Skontroluj tlačovú podobu O1.',
      run: async (page) => {
        const document = preview(page);
        await expect(document).toBeVisible();
        await page.emulateMedia({ media: 'print' });
        await expect(document).toBeVisible();
        await expect(document).toContainText('O1');
        await expect(document).toContainText(/Stolička|Chair/i);
        await expect.poll(async () => numericValues(await document.innerText()).some(value => Math.abs(value - 50) < 0.000001)).toBe(true);
        await expectNoVisibleText(page, /O2/);
        await expect.poll(() => visibleButtonCount(page)).toBe(0);
      },
    },
    {
      name: 'Zatvor náhľad a zmeň stav O2 na Vybavená.',
      run: async (page) => {
        await page.emulateMedia({ media: 'screen' });
        await expectVisibleText(page, 'O1');
        const document = preview(page);
        if (await document.count() > 0) {
          if (await document.count() !== 1) ambiguous('Print preview close is not unambiguous');
          const close = document.getByRole('button');
          if (await close.count() !== 1) ambiguous('Print preview close button is not unambiguous');
          await close.click();
          await expect(document).toHaveCount(0);
        }
        const second = await order(page, 'O2');
        const status = second.getByRole('button', { name: /vybaven|dokonč|completed|complete|stav|status/i });
        if (await status.count() !== 1) ambiguous('O2 status control is not unambiguous');
        await status.click();
        await expect(second).toContainText(/Vybavená|Hotovo|Completed|Done/i);
        const first = await order(page, 'O1');
        await expect(first).toContainText(/Prijatá|Nová|Received|New/i);
      },
    },
  ],
};

export default browserCase;

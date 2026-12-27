import type { Page } from '@playwright/test';
import type { BrowserCase } from './types';
import { expect, open } from './helpers';
import { becomes, press } from './flow';
import { verifyResult } from './result';

const table = (page: Page) => page.getByRole('table').or(page.locator('table'));
const quantities = async (page: Page) => (await table(page).first().locator('tbody tr').evaluateAll(rows =>
  rows.map(row => Number((row as HTMLTableRowElement).cells[(row as HTMLTableRowElement).cells.length - 1].innerText))));

const browserCase: BrowserCase = {
  caseId: 'repair-15', checks: [],
  sequence: [
    {
      name: 'The page does not slide sideways on a phone.',
      run: async (page, baseURL) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await open(page, baseURL, /Inventory/);
        await becomes('The page is wider than the phone.', () => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
        await verifyResult('The menu is not on the screen.', () => expect(page.getByRole('link', { name: 'Help' })).toBeInViewport({ ratio: 1 }));
      },
    },
    {
      name: 'The last quantity column can be reached.',
      run: async page => {
        const help = page.getByRole('link', { name: 'Help' });
        const before = await help.boundingBox();
        await table(page).first().evaluate(element => {
          for (let node: Element | null = element; node && node !== document.body; node = node.parentElement) {
            if (/auto|scroll/.test(getComputedStyle(node).overflowX) && node.scrollWidth > node.clientWidth) {
              node.scrollLeft = node.scrollWidth;
              return;
            }
          }
        });
        // A layout without sideways scrolling is fine too, as long as the quantity can be read.
        const last = table(page).first().locator('tbody tr').first().locator('td').last();
        await verifyResult('The available quantity cannot be shown on a phone.', async () => {
          await expect(last).toHaveText('12');
          await expect(last).toBeInViewport({ ratio: 0.99 });
        });
        await becomes('Scrolling the table moved the menu.', () => help.boundingBox(), before);
      },
    },
    {
      name: 'Sorting on a desktop still works.',
      run: async (page, baseURL) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await open(page, baseURL, /Inventory/);
        await becomes('The table does not start in its original order.', () => quantities(page), [12, 3, 40]);
        await press(page, /sort/i);
        await becomes('Rows are not ordered by quantity.', async () => {
          const values = await quantities(page);
          return [...values].sort((a, b) => a - b).join() === '3,12,40' && ['3,12,40', '40,12,3'].includes(values.join());
        }, true);
      },
    },
  ],
};

export default browserCase;

import type { ConsoleMessage, Page } from '@playwright/test';
import type { BrowserCase } from './types';
import { ambiguous, expect, visibleText } from './helpers';
import { amount, ResultMismatchError } from './controls';
import { verifyResult } from './result';

async function openCounter(page: Page, baseURL: string): Promise<void> {
  const errors: string[] = [];
  const onConsole = (message: ConsoleMessage) => {
    if (message.type() === 'error') errors.push(message.text());
  };
  const onPageError = (error: Error) => errors.push(error.message);
  page.on('console', onConsole);
  page.on('pageerror', onPageError);
  try {
    await page.goto(baseURL, { waitUntil: 'networkidle' });
  } finally {
    page.off('console', onConsole);
    page.off('pageerror', onPageError);
  }
  const body = await visibleText(page);
  const add = page.getByRole('button', { name: /pridať|add/i });
  if (!/počítadlo|counter/i.test(body) || await add.count() !== 1) {
    throw new ResultMismatchError(`Counter did not render its value and Pridať control. ${errors.length ? 'Browser errors: ' + errors.join(' | ') : 'No browser error was emitted.'}\nVISIBLE TEXT:\n${body.slice(0, 500)}`);
  }
}

async function verifyValue(page: Page, expected: number): Promise<void> {
  await expect.poll(async () => {
    const lines = (await visibleText(page)).split('\n').map(line => line.trim());
    const start = lines.findIndex(line => /začíname na|starting at|start at/i.test(line));
    return start > 0 ? amount(lines[start - 1], 'sk') : Number.NaN;
  }).toBe(expected);
}

async function click(page: Page, name: RegExp): Promise<void> {
  const button = page.getByRole('button', { name });
  if (await button.count() > 1) ambiguous(`Counter button ${String(name)} is not unambiguous`);
  if (await button.count() === 0) throw new ResultMismatchError(`Counter button ${String(name)} is missing.`);
  await button.click();
}

const browserCase: BrowserCase = {
  caseId: 'repair-1',
  checks: [],
  sequence: [
    {
      name: 'Otvor počítadlo v čistom prehliadači.',
      run: async (page, baseURL) => {
        await openCounter(page, baseURL);
        await verifyResult('The repaired counter did not start at 0.', () => verifyValue(page, 0));
        await expect(page.getByRole('button', { name: /pridať|add/i })).toBeVisible();
      },
    },
    {
      name: 'Stlač Pridať dvakrát.',
      run: async (page) => {
        await click(page, /pridať|add/i);
        await click(page, /pridať|add/i);
        await verifyResult('Pressing Pridať twice did not produce 2.', () => verifyValue(page, 2));
      },
    },
    {
      name: 'Stlač Odobrať raz.',
      run: async (page, baseURL) => {
        await openCounter(page, baseURL);
        await verifyResult('The fresh regression counter did not start at 0.', () => verifyValue(page, 0));
        await click(page, /pridať|add/i);
        await click(page, /pridať|add/i);
        await click(page, /odobrať|remove/i);
        await verifyResult('The original Odobrať action did not leave 1.', () => verifyValue(page, 1));
      },
    },
  ],
};

export default browserCase;

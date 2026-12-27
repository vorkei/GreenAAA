import type { Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { expect, open } from './helpers';
import { ResultMismatchError } from './controls';
import { becomes, fillField, hides, press, rowCount, shows } from './flow';
import { verifyResult } from './result';

const SAVE = /^(save|try again|retry)/i;

/** The page's own requests are answered here, nothing leaves the computer. */
async function answerSaves(page: Page, accept: () => boolean): Promise<void> {
  await page.route(url => !/\/(src|node_modules|@)/.test(url.pathname), route => {
    if (route.request().method() === 'GET') return route.fallback();
    return accept() ? route.fulfill({ status: 200, json: { ok: true } }) : route.abort('failed');
  });
}

const name = (page: Page, context: BrowserCheckContext) => fillField(page, context, /client name|^name/i, 'Demo A');
const saved = (page: Page) => rowCount(page, /Demo A/);
const accepted = new WeakMap<Page, { value: boolean }>();

const browserCase: BrowserCase = {
  caseId: 'repair-14', checks: [],
  sequence: [
    {
      name: 'A failed save shows an error and can be repeated.',
      run: async (page, baseURL, context) => {
        const state = { value: false };
        accepted.set(page, state);
        await answerSaves(page, () => state.value);
        await open(page, baseURL, /Clients/);
        await name(page, context);
        await press(page, SAVE);
        await verifyResult('Save did not become available again after the failure.', () => expect(page.getByRole('button', { name: SAVE })).toBeEnabled({ timeout: 4000 }));
        await shows(page, 'There is no readable error message.', /(could not|couldn.t|cannot|can.t|failed|unable|error|went wrong|not saved)/i);
      },
    },
    {
      name: 'The next attempt saves the client once.',
      run: async page => {
        accepted.get(page)!.value = true;
        const answered = page.waitForResponse(response => response.request().method() !== 'GET', { timeout: 4000 }).catch(() => null);
        await press(page, SAVE);
        if (!await answered) throw new ResultMismatchError('Pressing Save again did not send a new request.');
        await verifyResult('Save is still disabled.', () => expect(page.getByRole('button', { name: SAVE })).toBeEnabled());
        // The list may already contain a wrongly saved row, so it is read only after the answer is processed.
        await page.waitForTimeout(300);
        await becomes('Demo A was not saved exactly once.', () => saved(page), 1);
        await hides(page, 'The spinner did not stop.', /saving|loading/i);
      },
    },
    {
      name: 'Search finds the saved client.',
      run: async (page, baseURL, context) => {
        await answerSaves(page, () => true);
        await open(page, baseURL, /Clients/);
        await name(page, context);
        await press(page, SAVE);
        await becomes('Demo A was not saved.', () => saved(page), 1);
        await fillField(page, context, /search/i, 'Demo A');
        await becomes('Search does not show only Demo A.', async () => [await saved(page), await rowCount(page, /Northwind/)], [1, 0]);
      },
    },
  ],
};

export default browserCase;

import type { Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { open } from './helpers';
import { becomes, card, choose, press, rowCount } from './flow';

const rows = async (page: Page) => [await rowCount(page, /\bT1\b/), await rowCount(page, /\bT2\b/)];
const filter = (page: Page, context: BrowserCheckContext, option: RegExp) => choose(page, context, /filter|all tickets|^open$|^closed$/i, option);

async function status(page: Page, ticket: string): Promise<string> {
  const text = await (await card(page, new RegExp(`\\b${ticket}\\b[\\s\\S]*status`, 'i'))).innerText();
  return /status:?\s*(\w+)/i.exec(text)?.[1].toLowerCase() ?? '';
}

const browserCase: BrowserCase = {
  caseId: 'repair-11', checks: [],
  sequence: [
    {
      name: 'All tickets shows both tickets again.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /T1/);
        await filter(page, context, /^open$/i);
        await becomes('Open does not show only T1.', () => rows(page), [1, 0]);
        await filter(page, context, /^all/i);
        await becomes('A ticket is missing after All tickets.', async () => (await rows(page)).every(count => count > 0), true);
      },
    },
    {
      name: 'Repeated filtering neither loses, repeats nor resets tickets.',
      run: async (page, _baseURL, context) => {
        for (let round = 0; round < 3; round += 1) {
          await filter(page, context, /^open$/i);
          await filter(page, context, /^all/i);
        }
        await becomes('Repeated filtering changed the number of tickets.', () => rows(page), [1, 1]);
        await press(page, /reopen/i, await card(page, /\bT2\b[\s\S]*status/i));
        await filter(page, context, /^open$/i);
        await filter(page, context, /^all/i);
        await becomes('Filtering threw away a status change.', async () => [await status(page, 'T1'), await status(page, 'T2')], ['open', 'open']);
      },
    },
    {
      name: 'T1 can still be closed.',
      run: async (page, baseURL) => {
        await open(page, baseURL, /T1/);
        await press(page, /^close/i, await card(page, /\bT1\b[\s\S]*status/i));
        await becomes('T1 and T2 are not both closed.', async () => [await status(page, 'T1'), await status(page, 'T2')], ['closed', 'closed']);
      },
    },
  ],
};

export default browserCase;

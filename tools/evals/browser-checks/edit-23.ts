import type { Locator, Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { ambiguous, numericValues, open } from './helpers';
import { becomes, card, choose, fillField, findCard, press, unavailable } from './flow';

const CANCEL = /cancel|remove|withdraw|unassign|drop|delete/i;
const DISMISS = /^(no\b|keep|never ?mind|go back|back|close|dismiss|don.?t|not now)/i;
const CONFIRM = /^(yes|confirm|ok\b|continue)|cancel|remove|withdraw|unassign|drop|delete/i;

const shift = (page: Page, name: 'Morning' | 'Evening') => card(page, new RegExp(`^${name}\\b[\\s\\S]*(available|places|spots|left|free)`, 'i'));

async function available(page: Page, name: 'Morning' | 'Evening'): Promise<number> {
  const lines = (await (await shift(page, name)).innerText()).split('\n').filter(line => /available|places|spots|left|free/i.test(line));
  return numericValues(lines[0] ?? '')[0] ?? Number.NaN;
}

async function people(page: Page, name: 'Morning' | 'Evening', names: string[]): Promise<boolean[]> {
  const section = await shift(page, name);
  return Promise.all(names.map(async person => (await findCard(page, new RegExp(`^${person}\\b`), section)) !== null));
}

/** Buttons that belong to volunteer B, so a second assignment is never cancelled by mistake. */
async function askToCancelB(page: Page, context: BrowserCheckContext): Promise<{ before: string[] }> {
  const section = await shift(page, 'Morning');
  const row = await card(page, /^B\b/, section);
  const before = await page.getByRole('button').allInnerTexts();
  let trigger: Locator = row.getByRole('button', { name: CANCEL });
  if (await trigger.count() === 0) trigger = section.getByRole('button', { name: CANCEL }).filter({ hasText: /\bB\b/ });
  if (await trigger.count() === 0) return unavailable(page, context, 'Cancel volunteer B');
  if (await trigger.count() > 1) ambiguous('More than one cancel button belongs to B.');
  await trigger.click();
  return { before };
}

async function answer(page: Page, context: BrowserCheckContext, before: string[], confirm: boolean): Promise<void> {
  const dialog = page.getByRole('dialog').or(page.getByRole('alertdialog'));
  const scope = await dialog.count() === 1 ? dialog : page;
  const added: { locator: Locator; name: string }[] = [];
  for (const locator of await scope.getByRole('button').all()) {
    const name = (await locator.innerText()).trim();
    if (scope !== page || !before.includes(name) || /^(cancel|confirm)$/i.test(name)) added.push({ locator, name });
  }
  if (added.length < 2) await unavailable(page, context, 'Confirmation with a way back');
  const dismiss = added.filter(item => DISMISS.test(item.name));
  const no = dismiss.length ? dismiss : added.filter(item => /^cancel$/i.test(item.name));
  const yes = added.filter(item => CONFIRM.test(item.name) && !no.includes(item));
  const wanted = confirm ? yes : no;
  if (wanted.length !== 1) ambiguous(`Confirmation buttons are unclear: ${added.map(item => item.name).join(', ')}`);
  await wanted[0].locator.click();
}

const browserCase: BrowserCase = {
  caseId: 'edit-23', checks: [],
  sequence: [
    {
      name: 'Dismissing the confirmation keeps B.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /Morning/);
        await becomes('Morning does not start full.', () => available(page, 'Morning'), 0);
        const { before } = await askToCancelB(page, context);
        await answer(page, context, before, false);
        await becomes('Dismissing the confirmation changed Morning.', () => people(page, 'Morning', ['A', 'B']), [true, true]);
        await becomes('Dismissing the confirmation freed a place.', () => available(page, 'Morning'), 0);
      },
    },
    {
      name: 'Confirming frees one place.',
      run: async (page, _baseURL, context) => {
        const { before } = await askToCancelB(page, context);
        await answer(page, context, before, true);
        await becomes('Confirming did not free exactly one place.', () => available(page, 'Morning'), 1);
        await becomes('Confirming did not remove only B.', () => people(page, 'Morning', ['A', 'B']), [true, false]);
        await becomes('Cancelling in Morning changed Evening.', () => available(page, 'Evening'), 2);
      },
    },
    {
      name: 'Evening still accepts D.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /Evening/);
        await fillField(page, context, /volunteer|name/i, 'D');
        await choose(page, context, /shift/i, /^Evening/i);
        await press(page, /^add|assign|join/i);
        await becomes('Evening does not list C and D.', () => people(page, 'Evening', ['C', 'D']), [true, true]);
        await becomes('Evening does not have one place left.', () => available(page, 'Evening'), 1);
      },
    },
  ],
};

export default browserCase;

import type { Locator, Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { ambiguous, expect, expectNoVisibleText, expectVisibleText, open, reload } from './helpers';
import { fillValue, makeContext } from './controls';
import { verifyResult } from './result';

const searchName = /hľad|hlad|search|filter|vyhľad|vyhlad/i;
const noteName = /poznámka|poznamka|note/i;

function controls(page: Page, context: BrowserCheckContext) {
  return makeContext(page, context.locale, context.baseline, searchName);
}

async function clientCard(page: Page, name: string): Promise<Locator> {
  const heading = page.getByRole('heading', { name: new RegExp(name, 'i') });
  if (await heading.count() !== 1) ambiguous(`Client ${name} heading is not unambiguous`);
  const card = heading.locator('xpath=ancestor::*[self::li or self::article][1]');
  if (await card.count() !== 1) ambiguous(`Client ${name} card is not unambiguous`);
  return card;
}

async function noteField(card: Locator): Promise<Locator> {
  const field = card.getByLabel(noteName);
  if (await field.count() !== 1) ambiguous('Note field is not unambiguous');
  return field;
}

const browserCase: BrowserCase = {
  caseId: 'edit-5',
  checks: [],
  sequence: [
    {
      name: 'Do vyhľadávania zadaj sip.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /klient/i);
        await expectVisibleText(page, /Šíp/i);
        await expectVisibleText(page, /Hruška/i);
        await fillValue(controls(page, context), 'sip');
        await verifyResult('Accent-insensitive search for sip did not show only Klient Šíp.', async () => {
          await expectVisibleText(page, /Šíp/i);
          await expectNoVisibleText(page, /Hruška/i);
        });
      },
    },
    {
      name: 'Vymaž dopyt.',
      run: async (page, _baseURL, context) => {
        await fillValue(controls(page, context), '');
        await verifyResult('Clearing the client query did not restore both cards.', async () => {
          await expectVisibleText(page, /Šíp/i);
          await expectVisibleText(page, /Hruška/i);
        });
      },
    },
    {
      name: 'Uprav poznámku Hrušku na Zajtra a obnov stránku.',
      run: async (page) => {
        await expectVisibleText(page, /Šíp/i);
        await expectVisibleText(page, /Hruška/i);
        const card = await clientCard(page, 'Hruška');
        const note = await noteField(card);
        await expect(note).toHaveValue('Večer');
        await note.fill('Zajtra');
        await reload(page, /klient/i);
        await verifyResult('The existing client-note persistence regression changed after reload.', async () => {
          const cardAfter = await clientCard(page, 'Hruška');
          await expect(await noteField(cardAfter)).toHaveValue('Zajtra');
        });
      },
    },
  ],
};

export default browserCase;

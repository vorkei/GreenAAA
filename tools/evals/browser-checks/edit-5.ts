import type { Locator, Page } from '@playwright/test';
import type { BrowserCase } from './types';
import { ambiguous, expect, expectNoVisibleText, expectVisibleText, open, reload } from './helpers';

const searchName = /hľad|hlad|search|filter|vyhľad|vyhlad/i;
const noteName = /poznámka|poznamka|note/i;

async function searchField(page: Page): Promise<Locator> {
  const textbox = page.getByRole('textbox', { name: searchName });
  const searchbox = page.getByRole('searchbox', { name: searchName });
  const count = await textbox.count() + await searchbox.count();
  if (count === 0) await expect(textbox.or(searchbox).first()).toBeVisible();
  if (count !== 1) ambiguous(`Expected one search field, found ${count}`);
  return (await textbox.count()) ? textbox : searchbox;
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
      run: async (page, baseURL) => {
        await open(page, baseURL, /klient/i);
        await expectVisibleText(page, /Šíp/i);
        await expectVisibleText(page, /Hruška/i);
        const field = await searchField(page);
        await field.fill('sip');
        await expectVisibleText(page, /Šíp/i);
        await expectNoVisibleText(page, /Hruška/i);
      },
    },
    {
      name: 'Vymaž dopyt.',
      run: async (page) => {
        await expectVisibleText(page, /Šíp/i);
        const field = await searchField(page);
        await field.fill('');
        await expectVisibleText(page, /Šíp/i);
        await expectVisibleText(page, /Hruška/i);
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
        await expect(note).toHaveValue('Zajtra');
        await reload(page, /klient/i);
        const cardAfter = await clientCard(page, 'Hruška');
        await expect(await noteField(cardAfter)).toHaveValue('Zajtra');
      },
    },
  ],
};

export default browserCase;

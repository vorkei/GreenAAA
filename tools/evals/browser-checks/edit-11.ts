import type { Page } from '@playwright/test';
import type { BrowserCase } from './types';
import { ambiguous, expect, expectVisibleText, open, visibleText } from './helpers';
import { amount, type Locale } from './controls';
import { verifyResult } from './result';

const remainingLine = /zbýv|voln|remaining|free/i;

async function remainingValues(page: Page, locale: Locale): Promise<number[]> {
  return (await visibleText(page)).split('\n').filter(line => remainingLine.test(line)).map(line => amount(line, locale));
}

async function expectRemaining(page: Page, expected: number, locale: Locale): Promise<void> {
  await expect.poll(async () => (await remainingValues(page, locale)).some(value => Math.abs(value - expected) < 0.000001)).toBe(true);
}

async function addRegistration(page: Page, name: string): Promise<void> {
  const input = page.getByLabel(/jméno|name/i);
  if (await input.count() !== 1) ambiguous('Registration name field is not unambiguous');
  await input.fill(name);
  const button = page.getByRole('button', { name: /přihlás|register|add/i });
  if (await button.count() !== 1) ambiguous('Registration submit is not unambiguous');
  await button.click();
}

async function registrationCount(page: Page): Promise<number> {
  return page.getByRole('listitem').filter({ hasText: /TEST-\d+/ }).count();
}

const browserCase: BrowserCase = {
  caseId: 'edit-11',
  checks: [],
  sequence: [
    {
      name: 'Otevři kurz Keramika.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /Keramika|keramiky/i);
        await verifyResult('The course did not show two remaining places.', () => expectRemaining(page, 2, context.locale));
      },
    },
    {
      name: 'Přihlas TEST-3.',
      run: async (page, _baseURL, context) => {
        await addRegistration(page, 'TEST-3');
        await verifyResult('Adding TEST-3 did not leave exactly one place.', async () => {
          await expectVisibleText(page, /TEST-3/);
          await expectRemaining(page, 1, context.locale);
        });
      },
    },
    {
      name: 'Zkus znovu přihlásit TEST-1.',
      run: async (page, _baseURL, context) => {
        await addRegistration(page, 'TEST-3');
        await addRegistration(page, 'TEST-1');
        await verifyResult('Duplicate registration was accepted or the original count changed.', async () => {
          await expectVisibleText(page, /již přihlášené|už je|duplicit|already/i);
          expect(await registrationCount(page)).toBe(3);
          if ((await remainingValues(page, context.locale)).length > 0) await expectRemaining(page, 1, context.locale);
        });
      },
    },
  ],
};

export default browserCase;

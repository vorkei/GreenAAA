import type { Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { expect, expectNoVisibleText, expectVisibleText, open, visibleText } from './helpers';
import { amount, captureControls, chooseOption, diffControls, makeContext, type Locale } from './controls';
import { verifyResult } from './result';

const statusName = /filtr|stav|status|filter/i;
const waiting = /čekaj|waiting/i;
const delivered = /doruč|delivered/i;
const all = /všechny|vše|all/i;

function controls(page: Page, context: BrowserCheckContext) {
  return makeContext(page, context.locale, context.baseline, statusName);
}

async function expectTotal(page: Page, expected: number, locale: Locale): Promise<void> {
  await expect.poll(async () => {
    const lines = (await visibleText(page)).split('\n').filter(line => /celkem|spolu|total/i.test(line));
    return lines.some(line => Math.abs(amount(line, locale) - expected) < 0.000001);
  }).toBe(true);
}

const browserCase: BrowserCase = {
  caseId: 'edit-13',
  checks: [],
  sequence: [
    {
      name: 'Zapni filtr Čekající.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /D1/);
        await chooseOption(controls(page, context), waiting);
        await verifyResult('Waiting filter did not show only D2 with five lunches.', async () => {
          await expectVisibleText(page, /D2/);
          await expectVisibleText(page, /5 oběd/);
          await expectNoVisibleText(page, /D1/);
        });
      },
    },
    {
      name: 'Vyber Doručené.',
      run: async (page, _baseURL, context) => {
        await chooseOption(controls(page, context), delivered);
        await verifyResult('Delivered filter did not show only D1.', async () => {
          await expectVisibleText(page, /D1/);
          await expectVisibleText(page, /3 oběd/);
          await expectNoVisibleText(page, /D2/);
        });
      },
    },
    {
      name: 'Vyber všechny rozvozy.',
      run: async (page, _baseURL, context) => {
        const current = await captureControls(page);
        const hasAll = diffControls(context.baseline, current).some(entry => all.test(entry.name));
        if (hasAll) await chooseOption(controls(page, context), all);
        await verifyResult('The original total of eight lunches changed.', async () => {
          await expectVisibleText(page, /D1/);
          await expectVisibleText(page, /D2/);
          await expectTotal(page, 8, context.locale);
        });
      },
    },
  ],
};

export default browserCase;

import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { ambiguous, expect, expectNoVisibleText, expectVisibleText, open, visibleText } from './helpers';
import { amount, chooseOption, makeContext, ResultMismatchError, type Locale } from './controls';
import { EvalToolError } from '../results';
import { verifyResult } from './result';

const exportName = /csv|export|stáhni|download/i;
type Downloaded = { content: string; filename: string };
const downloads = new WeakMap<Page, Downloaded>();

function controls(page: Page, context: BrowserCheckContext) {
  return makeContext(page, context.locale, context.baseline, exportName);
}

async function downloadCsv(page: Page, context: BrowserCheckContext): Promise<Downloaded> {
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 5000 }).catch(error => {
      throw new ResultMismatchError(`Export control did not produce a download: ${error instanceof Error ? error.message : String(error)}`);
    }),
    chooseOption(controls(page, context), exportName),
  ]);
  try {
    const path = await download.path();
    if (path === null) throw new Error('Download has no local path');
    return { content: readFileSync(path, 'utf8'), filename: download.suggestedFilename() };
  } catch (error) {
    throw new EvalToolError(`Downloaded CSV could not be read: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function hasAmount(text: string, expected: number, locale: Locale): boolean {
  const tokens = text.match(/[+-]?\d+(?:[ \u00a0]\d{3})*(?:[.,]\d+)?/g) ?? [];
  return tokens.some(token => {
    const value = amount(token, locale);
    return Number.isFinite(value) && Math.abs(value - expected) < 0.000001;
  });
}

async function expectLineAmount(page: Page, label: RegExp, expected: number, locale: Locale): Promise<void> {
  await expect.poll(async () => {
    const lines = (await visibleText(page)).split('\n').filter(line => label.test(line));
    return lines.some(line => hasAmount(line, expected, locale));
  }).toBe(true);
}

const browserCase: BrowserCase = {
  caseId: 'edit-15',
  checks: [],
  sequence: [
    {
      name: 'Stáhni výdaje jako CSV.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /výdaj|expense/i);
        const file = await downloadCsv(page, context);
        downloads.set(page, file);
        await verifyResult('Downloaded CSV has the wrong filename or lost Czech names.', () => {
          expect(file.filename).toMatch(/\.csv$/i);
          expect(file.content).toContain('Dřevo');
          expect(file.content).toContain('Doprava');
          return Promise.resolve();
        });
      },
    },
    {
      name: 'Otevři obsah staženého souboru.',
      run: async (page, _baseURL, context) => {
        const file = downloads.get(page);
        if (!file) ambiguous('Downloaded CSV content is not available for the dependent step');
        await verifyResult('Downloaded CSV lost a decimal amount.', () => {
          const wood = file.content.split(/\r?\n/).filter(line => line.includes('Dřevo')).join('\n');
          const transport = file.content.split(/\r?\n/).filter(line => line.includes('Doprava')).join('\n');
          expect(hasAmount(wood, 125.5, context.locale)).toBe(true);
          expect(hasAmount(transport, 74.5, context.locale)).toBe(true);
          return Promise.resolve();
        });
      },
    },
    {
      name: 'V aplikaci vyfiltruj kategorii Doprava.',
      run: async (page, _baseURL, context) => {
        const filter = page.getByLabel(/kategorie|category/i);
        if (await filter.count() !== 1) ambiguous('Original category filter is not unambiguous');
        await filter.selectOption({ label: 'Doprava' });
        await verifyResult('The original Doprava filter changed.', async () => {
          await expectVisibleText(page, /Doprava/);
          await expectNoVisibleText(page, /Dřevo/);
          await expectLineAmount(page, /Doprava/, 74.5, context.locale);
          await expectLineAmount(page, /celkem|spolu|total/i, 200, context.locale);
        });
      },
    },
  ],
};

export default browserCase;

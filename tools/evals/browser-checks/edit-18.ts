import type { Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { ambiguous, expectNoVisibleText, expectVisibleText, open } from './helpers';
import { captureControls, chooseOption, clearFilter, diffControls, makeContext } from './controls';
import { verifyResult } from './result';

const priorityName = /priority|priorita/i;

function controls(page: Page, context: BrowserCheckContext) {
  return makeContext(page, context.locale, context.baseline, priorityName);
}

async function setStatus(page: Page, value: 'all' | 'open'): Promise<void> {
  const status = page.getByLabel(/status|state/i);
  if (await status.count() !== 1) ambiguous('Original status filter is not unambiguous');
  await status.selectOption(value);
}

const browserCase: BrowserCase = {
  caseId: 'edit-18',
  checks: [],
  sequence: [
    {
      name: 'Select High priority and Open status.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /T1/);
        await chooseOption(controls(page, context), /high/i);
        await setStatus(page, 'open');
        await verifyResult('High+Open did not show only T1.', async () => {
          await expectVisibleText(page, /T1/);
          await expectNoVisibleText(page, /T2/);
          await expectNoVisibleText(page, /T3/);
        });
      },
    },
    {
      name: 'Change status filtering to All.',
      run: async (page) => {
        await setStatus(page, 'all');
        await verifyResult('Status All did not preserve the High priority filter.', async () => {
          await expectVisibleText(page, /T1/);
          await expectVisibleText(page, /T3/);
          await expectNoVisibleText(page, /T2/);
        });
      },
    },
    {
      name: 'Clear priority filtering and select Open.',
      run: async (page, _baseURL, context) => {
        const current = await captureControls(page);
        const hasPriority = diffControls(context.baseline, current).some(entry => /priority|high|all priorities/i.test(entry.name));
        if (hasPriority) await clearFilter(controls(page, context), /all/i);
        await setStatus(page, 'open');
        await verifyResult('The original Open status filter changed.', async () => {
          await expectVisibleText(page, /T1/);
          await expectVisibleText(page, /T2/);
          await expectNoVisibleText(page, /T3/);
        });
      },
    },
  ],
};

export default browserCase;

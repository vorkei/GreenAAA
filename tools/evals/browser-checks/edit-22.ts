import type { Locator, Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { ambiguous, expect, numericValues, open, reload, visibleText } from './helpers';
import {
  amount,
  captureControls,
  ControlMissingError,
  ControlUnrecognizedError,
  diffControls,
  fillValue,
  makeContext,
  ResultMismatchError,
} from './controls';
import { verifyResult } from './result';

const INTERACTIVE_ROLES = new Set(['button', 'link', 'combobox', 'select', 'slider', 'spinbutton', 'checkbox', 'radio', 'textbox', 'searchbox', 'switch']);

function controls(page: Page, context: BrowserCheckContext, task: RegExp) {
  return makeContext(page, context.locale, context.baseline, task);
}

async function metricValue(page: Page, label: 'Goal' | 'Total pledged'): Promise<number> {
  const lines = (await visibleText(page)).split('\n').map(line => line.trim()).filter(Boolean);
  const exact = lines.findIndex(line => new RegExp('^' + label + ':?$', 'i').test(line));
  if (exact >= 0) return amount(lines[exact + 1] ?? '', 'en');
  const combined = lines.find(line => new RegExp(label, 'i').test(line));
  return amount(combined?.replace(new RegExp(label, 'i'), '') ?? '', 'en');
}

async function verifyMetric(page: Page, label: 'Goal' | 'Total pledged', expected: number): Promise<void> {
  await expect.poll(async () => await metricValue(page, label)).toBe(expected);
}

async function pledgeCard(page: Page, value: 20 | 30): Promise<Locator> {
  const cards = page.getByRole('listitem').filter({ hasText: new RegExp(String(value)) });
  const count = await cards.count();
  if (count > 1) ambiguous(`Pledge card ${value} is not unambiguous`);
  if (count === 0) throw new ResultMismatchError(`Pledge card ${value} is missing.`);
  return cards.first();
}

async function saveGoal(page: Page, context: BrowserCheckContext, value: number): Promise<void> {
  await fillValue(controls(page, context, /goal amount/i), value);
  const save = page.getByRole('button', { name: /save goal|update goal/i });
  if (await save.count() > 1) ambiguous('Save goal button is not unambiguous');
  if (await save.count() === 0) throw new ResultMismatchError('Save goal button is missing.');
  await save.click();
}

async function progressBar(page: Page, context: BrowserCheckContext): Promise<Locator> {
  const bars = page.getByRole('progressbar');
  if (await bars.count() > 1) ambiguous('Progress bar is not unambiguous');
  if (await bars.count() === 1) return bars.first();
  const added = diffControls(context.baseline, await captureControls(page));
  const interactive = added.filter(entry => INTERACTIVE_ROLES.has(entry.role));
  if (interactive.length > 0) {
    throw new ControlUnrecognizedError('A new control is present, but no readable progress bar is recognized.', interactive);
  }
  throw new ControlMissingError('Progress bar: no new relevant control is present compared with the baseline.');
}

async function progressPercent(bar: Locator): Promise<number> {
  return bar.evaluate(element => {
    const html = element as HTMLElement & { value?: number; max?: number };
    const nowRaw = element.getAttribute('aria-valuenow') ?? element.getAttribute('value') ?? (typeof html.value === 'number' ? String(html.value) : null);
    const maxRaw = element.getAttribute('aria-valuemax') ?? element.getAttribute('max') ?? (typeof html.max === 'number' ? String(html.max) : null);
    const minRaw = element.getAttribute('aria-valuemin') ?? '0';
    const now = Number(nowRaw);
    const max = Number(maxRaw ?? 100);
    const min = Number(minRaw);
    if (!Number.isFinite(now) || !Number.isFinite(max) || !Number.isFinite(min) || max <= min) return Number.NaN;
    return (now - min) * 100 / (max - min);
  });
}

async function verifyProgress(page: Page, context: BrowserCheckContext, total: number, goal: number, percent: number): Promise<void> {
  const bar = await progressBar(page, context);
  await verifyResult(`Progress does not show ${total} of ${goal} at ${percent} percent.`, async () => {
    await expect.poll(() => progressPercent(bar)).toBeCloseTo(percent, 5);
    await expect.poll(async () => (await visibleText(page)).split('\n').some(line => {
      if (!/of|\/|pledged|progress/i.test(line)) return false;
      const values = numericValues(line);
      return values.length >= 2 && values[0] === total && values[1] === goal;
    })).toBe(true);
  });
}

const browserCase: BrowserCase = {
  caseId: 'edit-22',
  checks: [],
  sequence: [
    {
      name: 'Open the goal dashboard.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /Community garden/);
        await verifyResult('The original goal, total or pledges changed.', async () => {
          await verifyMetric(page, 'Goal', 100);
          await verifyMetric(page, 'Total pledged', 50);
          await pledgeCard(page, 20);
          await pledgeCard(page, 30);
        });
        await verifyProgress(page, context, 50, 100, 50);
      },
    },
    {
      name: 'Change the goal to 200.',
      run: async (page, _baseURL, context) => {
        await saveGoal(page, context, 200);
        await verifyResult('Changing the goal altered the pledges or total.', async () => {
          await verifyMetric(page, 'Goal', 200);
          await verifyMetric(page, 'Total pledged', 50);
          await pledgeCard(page, 20);
          await pledgeCard(page, 30);
        });
        await verifyProgress(page, context, 50, 200, 25);
      },
    },
    {
      name: 'Delete the pledge of 20.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /Community garden/);
        await verifyResult('The original dashboard starting state is missing.', async () => {
          await verifyMetric(page, 'Goal', 100);
          await verifyMetric(page, 'Total pledged', 50);
        });
        await saveGoal(page, context, 200);
        const card = await pledgeCard(page, 20);
        const remove = card.getByRole('button', { name: /remove|delete/i });
        if (await remove.count() > 1) ambiguous('Remove pledge button is not unambiguous');
        if (await remove.count() === 0) throw new ResultMismatchError('Remove pledge button is missing.');
        await remove.click();
        await verifyResult('Deleting the pledge of 20 did not leave only the pledge of 30.', async () => {
          await expect.poll(() => page.getByRole('listitem').filter({ hasText: /20/ }).count()).toBe(0);
          await pledgeCard(page, 30);
          await verifyMetric(page, 'Goal', 200);
          await verifyMetric(page, 'Total pledged', 30);
        });
        if (await page.getByRole('progressbar').count() > 0) await verifyProgress(page, context, 30, 200, 15);
        await reload(page, /Community garden/);
        await verifyResult('The original deletion or goal did not persist.', async () => {
          await expect.poll(() => page.getByRole('listitem').filter({ hasText: /20/ }).count()).toBe(0);
          await pledgeCard(page, 30);
          await verifyMetric(page, 'Goal', 200);
          await verifyMetric(page, 'Total pledged', 30);
        });
      },
    },
  ],
};

export default browserCase;

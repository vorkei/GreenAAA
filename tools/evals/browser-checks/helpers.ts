import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

export { expect };

export class AmbiguousCheckError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = 'AmbiguousCheckError';
  }
}

export function ambiguous(reason: string): never {
  throw new AmbiguousCheckError(reason);
}

export async function visibleText(page: Page): Promise<string> {
  const value = await page.locator('body').innerText();
  return value.replace(/\r/g, '').split('\n').map(line => line.trim()).filter(Boolean).join('\n');
}

export async function expectVisibleText(page: Page, expected: string | RegExp): Promise<void> {
  if (typeof expected === 'string') await expect.poll(() => visibleText(page)).toContain(expected);
  else await expect.poll(() => visibleText(page)).toMatch(expected);
}

export async function expectNoVisibleText(page: Page, unexpected: string | RegExp): Promise<void> {
  if (typeof unexpected === 'string') await expect.poll(async () => (await visibleText(page)).includes(unexpected)).toBe(false);
  else await expect.poll(async () => unexpected.test(await visibleText(page))).toBe(false);
}

export function numericValues(value: string): number[] {
  return (value.match(/-?\d+(?:[.,]\d+)?/g) ?? []).map(part => Number(part.replace(',', '.'))).filter(Number.isFinite);
}

export async function expectNumericLine(page: Page, label: RegExp, expected: number): Promise<void> {
  await expect.poll(async () => {
    const lines = (await visibleText(page)).split('\n').filter(line => label.test(line));
    return lines.some(line => numericValues(line).some(value => Math.abs(value - expected) < 0.000001));
  }).toBe(true);
}

async function ready(page: Page, expected?: string | RegExp) {
  if (expected) return expectVisibleText(page, expected);
  return page.getByTestId('app-ready').waitFor({ state: 'visible' });
}

export async function open(page: Page, baseURL: string, expected?: string | RegExp) {
  await page.goto(baseURL, { waitUntil: 'networkidle' });
  await ready(page, expected);
}

export async function openWithClock(page: Page, baseURL: string, iso = '2026-01-01T09:00:00Z', expected?: string | RegExp) {
  await page.clock.install({ time: new Date(iso) });
  await open(page, baseURL, expected);
}

export async function reload(page: Page, expected?: string | RegExp) {
  await page.reload({ waitUntil: 'networkidle' });
  await ready(page, expected);
}

// Legacy adapter for checks that have not been migrated yet.
export async function text(page: Page, testId: string): Promise<string> {
  return (await page.getByTestId(testId).textContent()) ?? '';
}

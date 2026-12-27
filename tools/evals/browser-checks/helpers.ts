import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

export { expect };

export async function open(page: Page, baseURL: string) {
  await page.goto(baseURL, { waitUntil: 'networkidle' });
  await page.getByTestId('app-ready').waitFor({ state: 'visible' });
}

export async function openWithClock(page: Page, baseURL: string, iso = '2026-01-01T09:00:00Z') {
  await page.clock.install({ time: new Date(iso) });
  await open(page, baseURL);
}

export async function reload(page: Page) {
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByTestId('app-ready').waitFor({ state: 'visible' });
}

export async function text(page: Page, testId: string): Promise<string> {
  return (await page.getByTestId(testId).textContent()) ?? '';
}

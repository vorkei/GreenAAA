import type { Locator, Page } from '@playwright/test';
import type { BrowserCheckContext } from './types';
import { ambiguous, expect, visibleText } from './helpers';
import {
  captureControls, chooseOption, ControlMissingError, ControlUnrecognizedError, diffControls, fillValue, makeContext, ResultMismatchError,
} from './controls';
import { verifyResult } from './result';

const CONTAINERS = 'li,tr,article,section,fieldset,[role=row],[role=listitem],[role=region],[role=group]';

/** The smallest visible card, row or section that contains the given text. */
export async function findCard(page: Page, text: RegExp, within?: Locator): Promise<Locator | null> {
  const all = (within ?? page).locator(CONTAINERS);
  let best: { locator: Locator; size: number } | null = null;
  for (const locator of await all.all()) {
    if (!await locator.isVisible()) continue;
    const content = (await locator.innerText()).trim();
    if (text.test(content) && (!best || content.length < best.size)) best = { locator, size: content.length };
  }
  return best?.locator ?? null;
}

export async function card(page: Page, text: RegExp, within?: Locator): Promise<Locator> {
  const found = await findCard(page, text, within);
  if (!found) throw new ResultMismatchError(`Nothing on the page shows ${String(text)}.`);
  return found;
}

/** A control the original app already had. Its absence is a wrong result, not an unknown control. */
export async function press(page: Page, name: RegExp, scope?: Locator): Promise<void> {
  const button = (scope ?? page).getByRole('button', { name });
  const count = await button.count();
  if (count === 0) throw new ResultMismatchError(`Button ${String(name)} is missing.`);
  if (count > 1) ambiguous(`Button ${String(name)} is not unambiguous (${count}).`);
  if (await button.isDisabled()) throw new ResultMismatchError(`Button ${String(name)} is disabled.`);
  await button.click();
}

/**
 * Nothing new on the page means the function is missing. Something new we cannot use is NOT TESTED.
 * The baseline holds only the first screen, so controls of later original screens are passed in `original`.
 */
export async function unavailable(page: Page, context: BrowserCheckContext, wanted: string, original?: RegExp): Promise<never> {
  const added = diffControls(context.baseline, await captureControls(page)).filter(entry => !original?.test(entry.name));
  if (added.length === 0) throw new ControlMissingError(`${wanted}: no new control appeared.`);
  throw new ControlUnrecognizedError(`${wanted}: new controls exist, but this check does not know them.`, added);
}

export async function fillField(page: Page, context: BrowserCheckContext, task: RegExp, value: string | number, scope?: Locator): Promise<void> {
  await fillValue(makeContext(page, context.locale, context.baseline, task), value, scope);
}

export async function choose(page: Page, context: BrowserCheckContext, task: RegExp, option: RegExp, scope?: Locator): Promise<void> {
  await chooseOption(makeContext(page, context.locale, context.baseline, task), option, scope);
}

export async function shows(page: Page, reason: string, expected: RegExp): Promise<void> {
  await verifyResult(reason, () => expect.poll(() => visibleText(page), { timeout: 2500 }).toMatch(expected));
}

export async function hides(page: Page, reason: string, unexpected: RegExp): Promise<void> {
  await verifyResult(reason, () => expect.poll(() => visibleText(page), { timeout: 2500 }).not.toMatch(unexpected));
}

export async function becomes<T>(reason: string, read: () => Promise<T>, expected: T): Promise<void> {
  await verifyResult(reason, () => expect.poll(read, { timeout: 2500 }).toEqual(expected));
}

/** How many list rows or cards mention the text, counting only the innermost ones. */
export async function rowCount(page: Page, text: RegExp): Promise<number> {
  const rows = page.locator('li,tr,article,[role=row],[role=listitem]').filter({ hasText: text });
  let count = 0;
  for (const row of await rows.all()) {
    if (!await row.isVisible()) continue;
    if (await row.locator('li,tr,article,[role=row],[role=listitem]').filter({ hasText: text }).count() === 0) count += 1;
  }
  return count;
}

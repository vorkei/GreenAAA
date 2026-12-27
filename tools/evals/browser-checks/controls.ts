import type { Locator, Page } from '@playwright/test';

export type Locale = 'sk' | 'cs' | 'en';
export type ControlEntry = { role: string; name: string };
export type ControlSnapshot = { entries: ControlEntry[]; raw: string };
export type ControlContext = { page: Page; locale: Locale; baseline: ControlSnapshot; task: RegExp };

export class ControlMissingError extends Error {
  constructor(message = 'No new relevant control is present.') {
    super(message);
    this.name = 'ControlMissingError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ControlUnrecognizedError extends Error {
  readonly candidates: ControlEntry[];

  constructor(message: string | ControlEntry[], candidates: ControlEntry[] = []) {
    const entries = Array.isArray(message) ? message : candidates;
    const base = Array.isArray(message) ? 'The new control is not recognized.' : message;
    const suffix = entries.length > 0
      ? `\nCandidates: ${entries.map(entry => `${entry.role} ${JSON.stringify(entry.name)}`).join(', ')}`
      : '';
    super(`${base}${suffix}`);
    this.name = 'ControlUnrecognizedError';
    this.candidates = entries;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ResultMismatchError extends Error {
  constructor(message = 'The control exists, but its result or state is incorrect.') {
    super(message);
    this.name = 'ResultMismatchError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

const CONTROL_SELECTOR = [
  'button',
  'input',
  'select',
  'textarea',
  'a[href]',
  'summary',
  'option',
  'dialog',
  'fieldset',
  'form',
  'section',
  'article',
  'nav',
  'main',
  'ul',
  'ol',
  'li',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  '[role]',
  '[aria-label]',
  '[aria-labelledby]',
].join(',');

const INTERACTIVE_ROLES = new Set([
  'button',
  'link',
  'checkbox',
  'radio',
  'switch',
  'combobox',
  'listbox',
  'textbox',
  'searchbox',
  'spinbutton',
  'slider',
  'option',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'tab',
  'treeitem',
]);
const CHOOSE_ROLES = new Set([
  'button',
  'link',
  'radio',
  'checkbox',
  'option',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'tab',
  'treeitem',
  'article',
  'listitem',
]);
const TOGGLE_ROLES = new Set(['button', 'checkbox', 'radio', 'switch', 'menuitemcheckbox', 'menuitemradio']);
const VIEW_ROLES = new Set(['dialog', 'alertdialog', 'region']);
const RELEVANT_ROLES = new Set([
  ...INTERACTIVE_ROLES,
  ...VIEW_ROLES,
  'group',
  'radiogroup',
  'form',
  'article',
  'listitem',
]);
const IGNORED_SNAPSHOT_ROLES = new Set([
  'generic',
  'text',
  'paragraph',
  'none',
  'presentation',
  'linebreak',
  'inline',
  'strong',
  'emphasis',
  'code',
  'blockquote',
]);
const NON_CONTROL_ROLES = new Set([
  'heading',
  'main',
  'navigation',
  'list',
  'table',
  'row',
  'rowgroup',
  'cell',
  'columnheader',
  'rowheader',
  'img',
  'image',
  'figure',
  'caption',
  'separator',
]);
const DEFAULT_ALL_LABEL = /(?:^|[^a-zà-ž])(?:všetci|všetky|vsetci|vsetky|všichni|všechny|vsichni|vsechny|all)(?=$|[^a-zà-ž])/i;
const CLEAR_LABEL = /zruš|zrus|zavri.*filter|clear|reset|odstráň.*filter|odstran.*filter|remove.*filter/i;
const CLOSE_LABEL = /(?:^|[^a-zà-ž])(?:zavrieť|zavriet|zatvoriť|zatvorit|zavřít|zavrit|zrušit|zrusit|close|cancel|späť|spat|zpět|zpet|back|return)(?=$|[^a-zà-ž])/i;
const PRINT_LABEL = /(?:^|[^a-zà-ž])(?:tlačiť|tlacit|tlač|tlac|tisk|print)(?=$|[^a-zà-ž])/i;

function normalize(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function entryKey(entry: ControlEntry): string {
  return `${entry.role.toLowerCase()}\u0000${normalize(entry.name)}`;
}

function uniqueEntries(entries: ControlEntry[]): ControlEntry[] {
  const seen = new Set<string>();
  return entries.filter(entry => {
    const key = entryKey(entry);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function regexTest(expression: RegExp, value: string): boolean {
  expression.lastIndex = 0;
  const result = expression.test(value);
  expression.lastIndex = 0;
  return result;
}

function stringMatches(expression: RegExp | string, value: string): boolean {
  if (expression instanceof RegExp) return regexTest(expression, value);
  return normalize(value).toLocaleLowerCase() === normalize(expression).toLocaleLowerCase();
}

function isRelevantEntry(entry: ControlEntry): boolean {
  const role = entry.role.toLowerCase();
  if (RELEVANT_ROLES.has(role)) return true;
  return Boolean(entry.name) && !IGNORED_SNAPSHOT_ROLES.has(role) && !NON_CONTROL_ROLES.has(role);
}

function isTimeoutError(error: unknown): boolean {
  return error instanceof Error
    && (error.name === 'TimeoutError' || error.constructor.name === 'TimeoutError' || /timeout/i.test(error.message));
}

function candidateText(entry: ControlEntry): string {
  return `${entry.role} ${JSON.stringify(entry.name)}`;
}

export function diffControls(baseline: ControlSnapshot, current: ControlSnapshot): ControlEntry[] {
  const before = new Set(baseline.entries.map(entryKey));
  return uniqueEntries(current.entries.filter(entry => !before.has(entryKey(entry))));
}

export function makeContext(page: Page, locale: Locale, baseline: ControlSnapshot, task: RegExp): ControlContext {
  return { page, locale, baseline, task };
}

const runtimeContexts = new WeakSet<object>();
const runtimePages = new WeakSet<object>();

export async function installControlRuntime(page: Page): Promise<void> {
  const source = 'globalThis.__name = (fn) => fn;';
  const context = page.context();
  if (!runtimeContexts.has(context)) {
    await context.addInitScript(source);
    runtimeContexts.add(context);
  }
  if (!runtimePages.has(page)) {
    await page.evaluate(source);
    runtimePages.add(page);
  }
}

function parseAmountToken(token: string, locale: Locale): number {
  let value = token.replace(/[\s'’]/g, '').replace(/−/g, '-');
  if (!value) return Number.NaN;
  const comma = value.lastIndexOf(',');
  const dot = value.lastIndexOf('.');

  if (comma >= 0 && dot >= 0) {
    const decimal = comma > dot ? ',' : '.';
    const thousands = decimal === ',' ? '.' : ',';
    value = value.split(thousands).join('');
    const decimalAt = value.lastIndexOf(decimal);
    value = `${value.slice(0, decimalAt).split(decimal).join('')}.${value.slice(decimalAt + 1)}`;
  } else if (comma >= 0 || dot >= 0) {
    const separator = comma >= 0 ? ',' : '.';
    const parts = value.split(separator);
    const thousandsPattern = parts.length > 2 && parts.slice(1).every(part => part.length === 3);
    if (thousandsPattern) {
      value = parts.join('');
    } else if (parts.length === 2 && parts[1].length === 3) {
      const thousandsSeparator = locale === 'en' ? ',' : '.';
      value = separator === thousandsSeparator ? parts.join('') : `${parts[0]}.${parts[1]}`;
    } else {
      value = `${parts[0]}.${parts.slice(1).join('')}`;
    }
  }

  const result = Number(value);
  return Number.isFinite(result) ? result : Number.NaN;
}

export function amount(value: string, locale: Locale = 'sk'): number {
  const normalized = value.replace(/[\u00a0\u202f]/g, ' ').replace(/−/g, '-');
  const match = normalized.match(/[+-]?(?:\d(?:[\d\s.,'’]*\d)?|[.,]\d+)/);
  return match ? parseAmountToken(match[0], locale) : Number.NaN;
}

const MONTH_NUMBERS: Record<string, number> = {
  january: 1,
  february: 2,
  march: 3,
  april: 4,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  december: 12,
  januar: 1,
  februar: 2,
  marec: 3,
  maj: 5,
  jun: 6,
  jul: 7,
  oktober: 10,
  leden: 1,
  unor: 2,
  brezen: 3,
  duben: 4,
  kveten: 5,
  cerven: 6,
  cervenec: 7,
  srpen: 8,
  zari: 9,
  rijen: 10,
  listopad: 11,
  prosinec: 12,
};

function foldDiacritics(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function utcDay(year: number, month: number, day: number): number {
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return Number.NaN;
  }
  return date.getTime();
}

export function dateValue(value: string, locale: Locale = 'sk'): number {
  const text = value.replace(/[\u00a0\u202f]/g, ' ').trim();
  const iso = text.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) return utcDay(Number(iso[1]), Number(iso[2]), Number(iso[3]));

  const numeric = text.match(/(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/);
  if (numeric) return utcDay(Number(numeric[3]), Number(numeric[2]), Number(numeric[1]));

  const slash = text.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (slash) {
    return locale === 'en'
      ? utcDay(Number(slash[3]), Number(slash[1]), Number(slash[2]))
      : utcDay(Number(slash[3]), Number(slash[2]), Number(slash[1]));
  }

  const monthFirst = text.match(/([^\s\d]+)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/i);
  if (monthFirst) {
    const month = MONTH_NUMBERS[foldDiacritics(monthFirst[1])];
    return month ? utcDay(Number(monthFirst[3]), month, Number(monthFirst[2])) : Number.NaN;
  }

  const dayFirst = text.match(/(\d{1,2})(?:st|nd|rd|th)?\s+([^\s\d]+),?\s+(\d{4})/i);
  if (dayFirst) {
    const month = MONTH_NUMBERS[foldDiacritics(dayFirst[2])];
    return month ? utcDay(Number(dayFirst[3]), month, Number(dayFirst[1])) : Number.NaN;
  }
  return Number.NaN;
}

type OptionMetadata = { value: string; label: string; selected: boolean; disabled: boolean };
type ControlMetadata = {
  index: number;
  role: string;
  name: string;
  text: string;
  context: string;
  view: string;
  viewRole: string;
  tag: string;
  type: string;
  value: string;
  visible: boolean;
  disabled: boolean;
  clickable: boolean;
  inSelect: boolean;
  checked: boolean | null;
  pressed: boolean | null;
  selected: boolean | null;
  active: boolean;
  ariaChecked: string;
  ariaPressed: string;
  ariaCurrent: string;
  hasPopup: boolean;
  options: OptionMetadata[];
};

type Candidate = { locator: Locator; meta: ControlMetadata };
type OptionCandidate = { candidate: Candidate; option?: OptionMetadata };
type LocalState = {
  role: string;
  name: string;
  text: string;
  value: string;
  checked: boolean | null;
  pressed: boolean | null;
  selected: boolean | null;
  ariaChecked: string;
  ariaPressed: string;
  ariaCurrent: string;
  disabled: boolean;
};

async function readVisibleText(page: Page): Promise<string> {
  const body = page.locator('body');
  try {
    return await body.innerText();
  } catch (error) {
    if (isTimeoutError(error)) throw error;
    try {
      return (await body.textContent()) ?? '';
    } catch {
      throw error;
    }
  }
}

async function readControlMetadata(root: Page | Locator): Promise<ControlMetadata[]> {
  return root.locator(CONTROL_SELECTOR).evaluateAll(elements => elements.map((element, index) => {
    const html = element as HTMLElement;
    const clean = (value: string | null | undefined) => (value ?? '').replace(/\s+/g, ' ').trim();
    const textOf = (node: Element | null) => clean(node?.textContent);
    const headingText = (node: Element) => clean(node.querySelector('h1,h2,h3,h4,h5,h6,legend')?.textContent);
    const labelledBy = (node: HTMLElement) => clean((node.getAttribute('aria-labelledby') ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .map(id => document.getElementById(id)?.textContent ?? '')
      .join(' '));
    const labelText = (node: HTMLElement) => {
      const labels = (node as HTMLInputElement).labels;
      if (labels && labels.length > 0) return clean(Array.from(labels).map(label => label.textContent).join(' '));
      const parent = node.closest('label');
      return parent && parent !== node ? textOf(parent) : '';
    };
    const accessibleName = (node: HTMLElement): string => {
      const ariaLabel = clean(node.getAttribute('aria-label'));
      if (ariaLabel) return ariaLabel;
      const labelled = labelledBy(node);
      if (labelled) return labelled;
      const labels = labelText(node);
      if (labels) return labels;
      const nodeTag = node.tagName.toLowerCase();
      const nodeType = clean(node.getAttribute('type')).toLowerCase();
      if (nodeTag === 'input' && ['button', 'submit', 'reset'].includes(nodeType)) {
        return clean((node as HTMLInputElement).value || node.getAttribute('value'));
      }
      if (nodeTag === 'input' && nodeType === 'image') return clean(node.getAttribute('alt'));
      if (['button', 'a', 'option', 'summary', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(nodeTag)) {
        return clean(node.innerText || node.textContent);
      }
      const explicitRole = clean(node.getAttribute('role')).toLowerCase();
      if (['button', 'link', 'checkbox', 'radio', 'switch', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'option', 'tab', 'treeitem'].includes(explicitRole)) {
        return clean(node.innerText || node.textContent);
      }
      if (['section', 'article', 'fieldset', 'form'].includes(nodeTag)) return headingText(node);
      const title = clean(node.getAttribute('title'));
      if (title) return title;
      if (nodeTag === 'input' || nodeTag === 'select' || nodeTag === 'textarea') return clean(node.getAttribute('placeholder'));
      return '';
    };
    const roleFor = (node: HTMLElement, name: string): string => {
      const explicit = clean(node.getAttribute('role')).split(/\s+/)[0].toLowerCase();
      if (explicit) return explicit;
      const nodeTag = node.tagName.toLowerCase();
      const nodeType = clean(node.getAttribute('type')).toLowerCase();
      if (nodeTag === 'button' || nodeTag === 'summary') return 'button';
      if (nodeTag === 'a' && node.hasAttribute('href')) return 'link';
      if (nodeTag === 'select') return (node as HTMLSelectElement).multiple || (node as HTMLSelectElement).size > 1 ? 'listbox' : 'combobox';
      if (nodeTag === 'textarea') return 'textbox';
      if (nodeTag === 'input') {
        if (nodeType === 'checkbox') return 'checkbox';
        if (nodeType === 'radio') return 'radio';
        if (['button', 'submit', 'reset', 'image'].includes(nodeType)) return 'button';
        if (nodeType === 'range') return 'slider';
        if (nodeType === 'number') return 'spinbutton';
        if (nodeType === 'search') return 'searchbox';
        if (nodeType === 'hidden') return 'generic';
        return 'textbox';
      }
      if (nodeTag === 'option') return 'option';
      if (nodeTag === 'dialog') return 'dialog';
      if (nodeTag === 'fieldset') return 'group';
      if (nodeTag === 'section') return name ? 'region' : 'generic';
      if (nodeTag === 'article') return 'article';
      if (nodeTag === 'form') return name ? 'form' : 'generic';
      if (nodeTag === 'nav') return 'navigation';
      if (nodeTag === 'main') return 'main';
      if (/^h[1-6]$/.test(nodeTag)) return 'heading';
      if (nodeTag === 'ul' || nodeTag === 'ol') return 'list';
      if (nodeTag === 'li') return 'listitem';
      return 'generic';
    };

    const tag = html.tagName.toLowerCase();
    const type = clean(html.getAttribute('type')).toLowerCase();
    const name = accessibleName(html);
    const role = roleFor(html, name);
    const style = window.getComputedStyle(html);
    const rect = html.getBoundingClientRect();
    const hiddenByAria = Boolean(html.closest('[aria-hidden="true"]'));
    const visible = type !== 'hidden' && !html.hidden && !hiddenByAria && style.display !== 'none' && style.visibility !== 'hidden' && style.visibility !== 'collapse' && (tag === 'option' || (rect.width > 0 && rect.height > 0));
    const ariaChecked = clean(html.getAttribute('aria-checked')).toLowerCase();
    const ariaPressed = clean(html.getAttribute('aria-pressed')).toLowerCase();
    const ariaCurrent = clean(html.getAttribute('aria-current')).toLowerCase();
    let checked: boolean | null = null;
    if (tag === 'input' && (type === 'checkbox' || type === 'radio')) checked = (html as HTMLInputElement).checked;
    if (ariaChecked === 'true') checked = true;
    else if (ariaChecked === 'false') checked = false;
    else if (ariaChecked === 'mixed') checked = null;
    const pressed = ariaPressed === 'true' ? true : ariaPressed === 'false' ? false : null;
    let selected: boolean | null = null;
    if (tag === 'option') selected = (html as HTMLOptionElement).selected;
    const ariaSelected = clean(html.getAttribute('aria-selected')).toLowerCase();
    if (ariaSelected === 'true') selected = true;
    else if (ariaSelected === 'false') selected = false;
    const disabled = Boolean((html as HTMLButtonElement).disabled) || clean(html.getAttribute('aria-disabled')).toLowerCase() === 'true';
    const explicitRole = role.toLowerCase();
    const clickable = ['button', 'a', 'input', 'select', 'textarea', 'summary'].includes(tag)
      || ['button', 'link', 'checkbox', 'radio', 'switch', 'combobox', 'listbox', 'textbox', 'searchbox', 'spinbutton', 'slider', 'option', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'tab', 'treeitem'].includes(explicitRole)
      || html.hasAttribute('tabindex')
      || typeof html.onclick === 'function';
    const contextParts: string[] = [];
    let parent = html.parentElement;
    while (parent && parent !== document.body) {
      const parentName = accessibleName(parent);
      const parentHeading = headingText(parent);
      if (parent.matches('fieldset,form,section,article,[role],[aria-label],[aria-labelledby]') || parentHeading) {
        if (parentName) contextParts.push(parentName);
        if (parentHeading && parentHeading !== parentName) contextParts.push(parentHeading);
      }
      parent = parent.parentElement;
    }
    const viewElement = html.closest('dialog,[role="dialog"],[role="alertdialog"],[role="region"],section,article[aria-label],article[aria-labelledby]');
    const viewName = viewElement ? accessibleName(viewElement as HTMLElement) || headingText(viewElement) : '';
    const viewRole = viewElement ? roleFor(viewElement as HTMLElement, viewName) : '';
    const value = tag === 'select' || tag === 'input' || tag === 'textarea'
      ? String((html as HTMLInputElement).value ?? '')
      : tag === 'option'
        ? (html as HTMLOptionElement).value
        : clean(html.getAttribute('value'));
    const options: OptionMetadata[] = tag === 'select'
      ? Array.from((html as HTMLSelectElement).options).map(option => ({
        value: option.value,
        label: clean(option.textContent),
        selected: option.selected,
        disabled: option.disabled,
      }))
      : [];
    const active = checked === true || pressed === true || selected === true || (ariaCurrent !== '' && ariaCurrent !== 'false');
    return {
      index,
      role,
      name,
      text: clean(html.innerText || html.textContent),
      context: clean(contextParts.join(' ')),
      view: clean(viewName),
      viewRole,
      tag,
      type,
      value,
      visible,
      disabled,
      clickable,
      inSelect: Boolean(html.closest('select')),
      checked,
      pressed,
      selected,
      active,
      ariaChecked,
      ariaPressed,
      ariaCurrent,
      hasPopup: Boolean(html.getAttribute('aria-haspopup') && html.getAttribute('aria-haspopup') !== 'false') || html.getAttribute('target') === '_blank',
      options,
    };
  }));
}

function isInteractiveMetadata(meta: ControlMetadata): boolean {
  if (INTERACTIVE_ROLES.has(meta.role)) return true;
  return (meta.role === 'article' || meta.role === 'listitem') && meta.clickable;
}

function isViewMetadata(meta: ControlMetadata): boolean {
  if (!meta.visible) return false;
  if (VIEW_ROLES.has(meta.role)) return true;
  if (meta.tag === 'section') return Boolean(meta.name);
  if (meta.tag === 'article') return !meta.clickable && Boolean(meta.name) && Boolean(meta.view);
  return false;
}

function shouldIncludeMetadata(meta: ControlMetadata): boolean {
  if (!meta.visible || IGNORED_SNAPSHOT_ROLES.has(meta.role)) return false;
  if (isInteractiveMetadata(meta) || isViewMetadata(meta) || meta.role === 'group' || meta.role === 'radiogroup' || meta.role === 'heading') return true;
  return Boolean(meta.name) && !NON_CONTROL_ROLES.has(meta.role);
}

function parseAriaSnapshot(raw: string): ControlEntry[] {
  const entries: ControlEntry[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const match = line.match(/^\s*-\s+([A-Za-z][A-Za-z0-9_-]*)(?:\s+"((?:\\.|[^"\\])*)")?/);
    if (!match) continue;
    let name = match[2] ?? '';
    if (match[2] !== undefined) {
      try {
        name = JSON.parse(`"${match[2]}"`) as string;
      } catch {
        name = match[2].replace(/\\"/g, '"').replace(/\\\\/g, '\\');
      }
    }
    const entry = { role: match[1].toLowerCase(), name: normalize(name) };
    if (!IGNORED_SNAPSHOT_ROLES.has(entry.role) && (entry.name || INTERACTIVE_ROLES.has(entry.role))) entries.push(entry);
  }
  return entries;
}

export async function captureControls(page: Page): Promise<ControlSnapshot> {
  await installControlRuntime(page);
  const body = page.locator('body') as Locator & { ariaSnapshot?: () => Promise<string> };
  let aria = '';
  let ariaError: unknown;
  if (typeof body.ariaSnapshot === 'function') {
    try {
      aria = await body.ariaSnapshot();
    } catch (error) {
      if (isTimeoutError(error)) throw error;
      ariaError = error;
    }
  }

  let visible = '';
  let visibleError: unknown;
  try {
    visible = await readVisibleText(page);
  } catch (error) {
    if (isTimeoutError(error)) throw error;
    visibleError = error;
  }

  let metadata: ControlMetadata[] = [];
  let metadataError: unknown;
  try {
    metadata = await readControlMetadata(page);
  } catch (error) {
    if (isTimeoutError(error)) throw error;
    metadataError = error;
  }
  if (!aria && !visible && metadata.length === 0 && (ariaError || visibleError || metadataError)) {
    throw ariaError ?? visibleError ?? metadataError;
  }

  const domEntries = metadata.filter(shouldIncludeMetadata).map(meta => ({ role: meta.role, name: meta.name }));
  const entries = uniqueEntries([...parseAriaSnapshot(aria), ...domEntries]);
  const rawParts = [aria, visible ? `VISIBLE TEXT:\n${visible}` : ''];
  if (!aria && domEntries.length > 0) {
    rawParts.push(domEntries.map(entry => `- ${entry.role}${entry.name ? ` ${JSON.stringify(entry.name)}` : ''}`).join('\n'));
  }
  return { entries, raw: rawParts.filter(Boolean).join('\n') };
}

async function getCandidates(ctx: ControlContext, root: Page | Locator = ctx.page): Promise<Candidate[]> {
  await installControlRuntime(ctx.page);
  const metadata = await readControlMetadata(root);
  const locator = root.locator(CONTROL_SELECTOR);
  return metadata.filter(meta => meta.visible && isInteractiveMetadata(meta)).map(meta => ({ meta, locator: locator.nth(meta.index) }));
}

function taskMatches(ctx: ControlContext, meta: ControlMetadata): boolean {
  return regexTest(ctx.task, normalize(`${meta.name} ${meta.context} ${meta.view} ${meta.text}`));
}

function optionMatches(meta: ControlMetadata, option: RegExp | string): boolean {
  return [meta.name, meta.text, meta.value].some(value => stringMatches(option, value));
}

function optionValueMatches(option: OptionMetadata, expected: RegExp | string): boolean {
  return stringMatches(expected, option.label) || stringMatches(expected, option.value);
}

function findOptionMatches(ctx: ControlContext, option: RegExp | string, all: Candidate[]): OptionCandidate[] {
  const matches: OptionCandidate[] = [];
  for (const candidate of all) {
    const meta = candidate.meta;
    if (!taskMatches(ctx, meta)) continue;
    if (meta.tag === 'select') {
      for (const item of meta.options.filter(item => optionValueMatches(item, option))) matches.push({ candidate, option: item });
      continue;
    }
    if (meta.inSelect || !CHOOSE_ROLES.has(meta.role)) continue;
    if ((meta.role === 'article' || meta.role === 'listitem') && !meta.clickable) continue;
    if (optionMatches(meta, option)) matches.push({ candidate });
  }
  return matches;
}

function candidateEntry(candidate: Candidate): ControlEntry {
  return { role: candidate.meta.role, name: candidate.meta.name };
}

function unrecognized(action: string, candidates: Candidate[] | ControlEntry[]): never {
  const entries = candidates.length > 0 && 'locator' in candidates[0]
    ? (candidates as Candidate[]).map(candidateEntry)
    : candidates as ControlEntry[];
  throw new ControlUnrecognizedError(`${action}: the control is ambiguous or its accessible control form is not recognized.`, uniqueEntries(entries));
}

async function noCandidate(ctx: ControlContext, action: string): Promise<never> {
  const current = await captureControls(ctx.page);
  const added = diffControls(ctx.baseline, current).filter(isRelevantEntry);
  if (added.length > 0) {
    throw new ControlUnrecognizedError(`${action}: new controls are present but the library does not recognize the requested control.`, added);
  }
  throw new ControlMissingError(`${action}: no new relevant control is present compared with the baseline.`);
}

async function readLocalState(locator: Locator, fallbackRole: string): Promise<LocalState> {
  return locator.evaluate((element, roleFallback) => {
    const html = element as HTMLElement;
    const clean = (value: string | null | undefined) => (value ?? '').replace(/\s+/g, ' ').trim();
    const tag = html.tagName.toLowerCase();
    const type = clean(html.getAttribute('type')).toLowerCase();
    const labels = (html as HTMLInputElement).labels;
    const labelText = labels && labels.length > 0
      ? clean(Array.from(labels).map(label => label.textContent).join(' '))
      : clean(html.closest('label')?.textContent);
    const labelledBy = clean((html.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean)
      .map(id => document.getElementById(id)?.textContent ?? '').join(' '));
    const name = clean(html.getAttribute('aria-label')) || labelledBy || labelText || clean(html.innerText || html.textContent) || clean(html.getAttribute('value'));
    const ariaChecked = clean(html.getAttribute('aria-checked')).toLowerCase();
    const ariaPressed = clean(html.getAttribute('aria-pressed')).toLowerCase();
    const ariaCurrent = clean(html.getAttribute('aria-current')).toLowerCase();
    let checked: boolean | null = null;
    if (tag === 'input' && (type === 'checkbox' || type === 'radio')) checked = (html as HTMLInputElement).checked;
    if (ariaChecked === 'true') checked = true;
    else if (ariaChecked === 'false') checked = false;
    else if (ariaChecked === 'mixed') checked = null;
    let selected: boolean | null = null;
    if (tag === 'option') selected = (html as HTMLOptionElement).selected;
    const ariaSelected = clean(html.getAttribute('aria-selected')).toLowerCase();
    if (ariaSelected === 'true') selected = true;
    else if (ariaSelected === 'false') selected = false;
    return {
      role: clean(html.getAttribute('role')).split(/\s+/)[0].toLowerCase() || roleFallback,
      name,
      text: clean(html.innerText || html.textContent),
      value: tag === 'select' || tag === 'input' || tag === 'textarea'
        ? String((html as HTMLInputElement).value ?? '')
        : clean(html.getAttribute('value')),
      checked,
      pressed: ariaPressed === 'true' ? true : ariaPressed === 'false' ? false : null,
      selected,
      ariaChecked,
      ariaPressed,
      ariaCurrent,
      disabled: Boolean((html as HTMLButtonElement).disabled) || clean(html.getAttribute('aria-disabled')).toLowerCase() === 'true',
    };
  }, fallbackRole);
}

function stateFromText(value: string): boolean | null {
  const text = normalize(value).toLowerCase();
  // Action labels describe the opposite current state: "Zapnúť zvuk" means off.
  const actionOn = /(?:^|[^a-zà-ž])(zapnúť|zapnout|turn\s+(?:\w+\s+){0,2}on|enable|unmute)(?=$|[^a-zà-ž])/i.test(text);
  const actionOff = /(?:^|[^a-zà-ž])(vypnúť|vypnout|turn\s+(?:\w+\s+){0,2}off|disable|mute)(?=$|[^a-zà-ž])/i.test(text);
  if (actionOn !== actionOff) return actionOn ? false : true;
  const directOn = /(?:^|[^a-zà-ž])(zapnut[ýé]|zapnuto|enabled|active)(?=$|[^a-zà-ž])|(?:^|[^a-zà-ž])(?:is|status|sound)\s*:?\s*on(?=$|[^a-zà-ž])/i.test(text);
  const directOff = /(?:^|[^a-zà-ž])(vypnut[ýé]|vypnuto|disabled|inactive|muted)(?=$|[^a-zà-ž])|(?:^|[^a-zà-ž])(?:is|status|sound)\s*:?\s*off(?=$|[^a-zà-ž])/i.test(text);
  if (directOn !== directOff) return directOn;
  if (/(?:^|\s)on$/.test(text)) return true;
  if (/(?:^|\s)off$/.test(text)) return false;
  return null;
}

function toggleStateFrom(meta: ControlMetadata | LocalState): boolean | null {
  if (meta.checked !== null) return meta.checked;
  if (meta.pressed !== null) return meta.pressed;
  return stateFromText(`${meta.name} ${meta.text}`);
}

async function setCandidateChecked(candidate: Candidate, desired: boolean): Promise<void> {
  const { locator, meta } = candidate;
  if (meta.disabled) throw new ResultMismatchError(`Control ${candidateText(candidateEntry(candidate))} is disabled.`);
  const current = toggleStateFrom(await readLocalState(locator, meta.role));
  if (current === desired) return;
  // Click first and verify afterwards: check()/uncheck() can hide a broken
  // implementation behind an actionability timeout instead of a real mismatch.
  await locator.click();
}

async function waitForToggle(ctx: ControlContext, candidate: Candidate, desired: boolean): Promise<boolean | null> {
  let last: boolean | null = null;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    last = toggleStateFrom(await readLocalState(candidate.locator, candidate.meta.role));
    if (last === desired) return last;
    await ctx.page.waitForTimeout(25);
  }
  return last;
}

async function activateOption(ctx: ControlContext, match: OptionCandidate): Promise<void> {
  const { candidate, option } = match;
  const { locator, meta } = candidate;
  if (meta.disabled || option?.disabled) throw new ResultMismatchError(`Option ${candidateText(candidateEntry(candidate))} is disabled.`);
  if (meta.tag === 'select' && option) {
    if (option.value) await locator.selectOption(option.value);
    else await locator.selectOption({ label: option.label });
    let actual = '';
    for (let attempt = 0; attempt < 20; attempt += 1) {
      actual = (await readLocalState(locator, meta.role)).value;
      if (actual === option.value) return;
      await ctx.page.waitForTimeout(25);
    }
    throw new ResultMismatchError(`Select ${candidateText(candidateEntry(candidate))} has value ${JSON.stringify(actual)} instead of ${JSON.stringify(option.value)}.`);
  }
  if (meta.tag === 'input' && (meta.type === 'checkbox' || meta.type === 'radio') || meta.role === 'checkbox' || meta.role === 'radio') {
    await setCandidateChecked(candidate, true);
    const actual = await waitForToggle(ctx, candidate, true);
    if (actual === false) throw new ResultMismatchError(`Option ${candidateText(candidateEntry(candidate))} did not become checked.`);
    return;
  }
  await locator.click();
}

export async function chooseOption(ctx: ControlContext, option: RegExp | string, scope?: Locator): Promise<void> {
  const all = await getCandidates(ctx, scope);
  const matches = findOptionMatches(ctx, option, all);
  if (matches.length === 0) await noCandidate(ctx, `chooseOption(${String(option)})`);
  if (matches.length > 1) unrecognized(`chooseOption(${String(option)})`, matches.map(match => match.candidate));
  await activateOption(ctx, matches[0]);
}

function isClearCandidate(candidate: Candidate): boolean {
  return ['button', 'link', 'menuitem'].includes(candidate.meta.role)
    && regexTest(CLEAR_LABEL, `${candidate.meta.name} ${candidate.meta.text}`);
}

function isActiveCandidate(candidate: Candidate): boolean {
  return candidate.meta.active && !isClearCandidate(candidate);
}

export async function fillValue(ctx: ControlContext, value: string | number, scope?: Locator): Promise<void> {
  const all = await getCandidates(ctx, scope);
  const supported = new Set(['textbox', 'searchbox', 'spinbutton', 'slider']);
  let matches = all.filter(candidate => supported.has(candidate.meta.role) && taskMatches(ctx, candidate.meta));
  if (matches.length > 1) {
    const ownName = matches.filter(candidate => regexTest(ctx.task, normalize(`${candidate.meta.name} ${candidate.meta.text}`)));
    if (ownName.length === 1) matches = ownName;
  }
  if (matches.length === 0) await noCandidate(ctx, `fillValue(${String(value)})`);
  if (matches.length > 1) unrecognized(`fillValue(${String(value)})`, matches);
  const candidate = matches[0];
  const { locator, meta } = candidate;
  if (meta.disabled) throw new ResultMismatchError(`Input ${candidateText(candidateEntry(candidate))} is disabled.`);

  if (meta.role === 'slider') {
    const min = Number(await locator.getAttribute('min') ?? '0');
    const max = Number(await locator.getAttribute('max') ?? '100');
    const step = Number(await locator.getAttribute('step') ?? '1');
    const target = Number(value);
    if (!Number.isFinite(target) || !Number.isFinite(min) || !Number.isFinite(max) || !Number.isFinite(step) || step <= 0) {
      throw new ControlUnrecognizedError(`Slider ${candidateText(candidateEntry(candidate))} has invalid min/max/step.`, [candidateEntry(candidate)]);
    }
    const fromMin = Math.round((target - min) / step);
    const fromMax = Math.round((max - target) / step);
    await locator.focus();
    if (fromMin <= fromMax) {
      await locator.press('Home');
      for (let index = 0; index < fromMin; index += 1) await locator.press('ArrowRight');
    } else {
      await locator.press('End');
      for (let index = 0; index < fromMax; index += 1) await locator.press('ArrowLeft');
    }
  } else {
    await locator.fill(String(value));
  }

  const actual = (await readLocalState(locator, meta.role)).value;
  const matchesValue = typeof value === 'number' ? Number(actual) === value : actual === String(value);
  if (!matchesValue) {
    throw new ResultMismatchError(`Input ${candidateText(candidateEntry(candidate))} has value ${JSON.stringify(actual)} instead of ${JSON.stringify(String(value))}.`);
  }
}

export async function clearFilter(ctx: ControlContext, allLabel?: RegExp): Promise<void> {
  const all = await getCandidates(ctx);
  if (allLabel) {
    const labelled = findOptionMatches(ctx, allLabel, all);
    if (labelled.length > 1) unrecognized('clearFilter(allLabel)', labelled.map(match => match.candidate));
    if (labelled.length === 1) {
      await activateOption(ctx, labelled[0]);
      return;
    }
  }

  const clear = all.filter(isClearCandidate);
  if (clear.length > 1) unrecognized('clearFilter(clear button)', clear);
  if (clear.length === 1) {
    if (clear[0].meta.disabled) throw new ResultMismatchError(`Clear control ${candidateText(candidateEntry(clear[0]))} is disabled.`);
    await clear[0].locator.click();
    return;
  }

  const labelled = findOptionMatches(ctx, allLabel ?? DEFAULT_ALL_LABEL, all);
  if (labelled.length > 1) unrecognized('clearFilter(all)', labelled.map(match => match.candidate));
  if (labelled.length === 1) {
    await activateOption(ctx, labelled[0]);
    return;
  }

  const active = all.filter(candidate => taskMatches(ctx, candidate.meta) && isActiveCandidate(candidate));
  if (active.length > 1) unrecognized('clearFilter(active filter)', active);
  if (active.length === 0) await noCandidate(ctx, 'clearFilter');
  const candidate = active[0];
  const beforeText = await readVisibleText(ctx.page);
  await candidate.locator.click();
  let activeAfter: boolean | null = null;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const local = await readLocalState(candidate.locator, candidate.meta.role);
    const hasState = local.checked !== null || local.pressed !== null || local.selected !== null || local.ariaCurrent !== '';
    activeAfter = hasState
      ? local.checked === true || local.pressed === true || local.selected === true || (local.ariaCurrent !== '' && local.ariaCurrent !== 'false')
      : null;
    if (activeAfter !== true) break;
    await ctx.page.waitForTimeout(25);
  }
  if (activeAfter === true) throw new ResultMismatchError(`Active filter ${candidateText(candidateEntry(candidate))} remained active after repeated click.`);
  if (activeAfter === null && normalize(await readVisibleText(ctx.page)) === normalize(beforeText)) {
    throw new ResultMismatchError(`Active filter ${candidateText(candidateEntry(candidate))} did not change the view.`);
  }
}

export async function toggleState(ctx: ControlContext, desired: boolean): Promise<boolean> {
  const all = await getCandidates(ctx);
  const matches = all.filter(candidate => taskMatches(ctx, candidate.meta) && TOGGLE_ROLES.has(candidate.meta.role));
  if (matches.length === 0) await noCandidate(ctx, `toggleState(${desired})`);
  if (matches.length > 1) unrecognized(`toggleState(${desired})`, matches);
  const candidate = matches[0];
  const initial = toggleStateFrom(await readLocalState(candidate.locator, candidate.meta.role));
  if (initial === null) unrecognized(`toggleState(${desired})`, [candidate]);
  if (initial === desired) return initial;
  await setCandidateChecked(candidate, desired);
  const actual = await waitForToggle(ctx, candidate, desired);
  if (actual === null) unrecognized(`toggleState(${desired}) after the action`, [candidate]);
  if (actual !== desired) {
    throw new ResultMismatchError(`Control ${candidateText(candidateEntry(candidate))} remained ${String(actual)} instead of ${String(desired)}.`);
  }
  return actual;
}

const childViews = new WeakMap<Page, Page[]>();

function rememberChild(owner: Page, child: Page): void {
  const children = childViews.get(owner) ?? [];
  children.push(child);
  childViews.set(owner, children);
}

function trackedChild(owner: Page): Page | undefined {
  const children = childViews.get(owner) ?? [];
  return children.filter(child => !child.isClosed()).at(-1);
}

async function clickForPopup(ctx: ControlContext, candidate: Candidate): Promise<Page | null> {
  const context = ctx.page.context();
  const existing = new Set(context.pages());
  let eventPage: Page | undefined;
  const listener = (page: Page) => {
    if (!existing.has(page)) eventPage = page;
  };
  context.on('page', listener);
  try {
    await candidate.locator.click();
    for (let attempt = 0; attempt < 10 && !eventPage; attempt += 1) {
      if (context.pages().some(page => !existing.has(page))) break;
      await ctx.page.waitForTimeout(20);
    }
  } finally {
    context.off('page', listener);
  }
  return eventPage ?? context.pages().find(page => !existing.has(page)) ?? null;
}

function viewMatches(expression: RegExp, meta: ControlMetadata): boolean {
  const identity = meta.name
    ? `${meta.name} ${meta.view}`
    : `${meta.text} ${meta.context} ${meta.view}`;
  return regexTest(expression, normalize(identity));
}

function sameView(left: ControlMetadata, right: ControlMetadata): boolean {
  return left.role === right.role && left.name === right.name && left.view === right.view;
}

export async function openView(ctx: ControlContext, viewName?: RegExp): Promise<Page> {
  const all = await getCandidates(ctx);
  const expression = viewName ?? ctx.task;
  const matches = all.filter(candidate => ['button', 'link', 'menuitem', 'tab'].includes(candidate.meta.role)
    && regexTest(ctx.task, normalize(`${candidate.meta.name} ${candidate.meta.text}`)));
  if (matches.length === 0) await noCandidate(ctx, `openView(task ${String(ctx.task)}, view ${String(expression)})`);
  if (matches.length > 1) unrecognized(`openView(${String(expression)})`, matches);
  const candidate = matches[0];
  if (candidate.meta.disabled) throw new ResultMismatchError(`Open control ${candidateText(candidateEntry(candidate))} is disabled.`);

  const beforeMetadata = await readControlMetadata(ctx.page);
  const beforeViews = beforeMetadata.filter(isViewMetadata);
  const beforeText = await readVisibleText(ctx.page);
  const beforeUrl = ctx.page.url();
  const popup = await clickForPopup(ctx, candidate);
  if (popup) {
    rememberChild(ctx.page, popup);
    await popup.waitForLoadState('domcontentloaded');
    return popup;
  }

  for (let attempt = 0; attempt < 20; attempt += 1) {
    const afterMetadata = await readControlMetadata(ctx.page);
    const afterViews = afterMetadata.filter(isViewMetadata);
    const afterText = await readVisibleText(ctx.page);
    const newViews = afterViews.filter(view => !beforeViews.some(before => sameView(before, view)));
    const matchingViews = viewName ? newViews.filter(view => viewMatches(viewName, view)) : newViews;
    const changedText = normalize(afterText) !== normalize(beforeText);
    const changedUrl = ctx.page.url() !== beforeUrl;
    const viewOpened = matchingViews.length > 0
      || (newViews.length === 0 && changedText && (!viewName || regexTest(viewName, afterText)))
      || changedUrl;
    if (viewOpened) return ctx.page;
    await ctx.page.waitForTimeout(25);
  }
  throw new ResultMismatchError(`Open control ${candidateText(candidateEntry(candidate))} did not open a dialog, panel, page, or popup.`);
}

async function closeSucceeded(page: Page, beforeViews: ControlMetadata[], beforeText: string, beforeUrl: string, viewName?: RegExp): Promise<boolean> {
  if (page.isClosed()) return true;
  const afterViews = (await readControlMetadata(page)).filter(isViewMetadata);
  const afterText = await readVisibleText(page);
  if (page.url() !== beforeUrl) return true;
  const selectedBefore = viewName
    ? beforeViews.filter(view => viewMatches(viewName, view))
    : beforeViews.filter(view => view.role === 'dialog' || view.role === 'alertdialog').slice(-1);
  const targetViews = selectedBefore.length > 0 ? selectedBefore : beforeViews.slice(-1);
  if (targetViews.length > 0) return targetViews.every(view => !afterViews.some(after => sameView(view, after)));
  return normalize(afterText) !== normalize(beforeText);
}

export async function closeView(ctx: ControlContext, viewName?: RegExp): Promise<void> {
  const page = trackedChild(ctx.page) ?? ctx.page;
  if (page.isClosed()) return;
  const targetCtx = page === ctx.page ? ctx : { ...ctx, page };
  const all = await getCandidates(targetCtx);
  const beforeMetadata = await readControlMetadata(page);
  const beforeViews = beforeMetadata.filter(isViewMetadata);
  const beforeText = await readVisibleText(page);
  const beforeUrl = page.url();
  const close = all.filter(candidate => ['button', 'link', 'menuitem'].includes(candidate.meta.role)
    && regexTest(CLOSE_LABEL, `${candidate.meta.name} ${candidate.meta.text}`)
    && !regexTest(PRINT_LABEL, `${candidate.meta.name} ${candidate.meta.text}`));
  const scoped = viewName && page === ctx.page
    ? close.filter(candidate => regexTest(viewName, normalize(`${candidate.meta.view} ${candidate.meta.context} ${candidate.meta.name} ${candidate.meta.text}`)))
    : close;
  if (viewName && page === ctx.page && close.length > 0 && scoped.length === 0) unrecognized(`closeView(${String(viewName)})`, close);
  if (scoped.length > 1) unrecognized(`closeView(${String(viewName ?? '')})`, scoped);

  if (scoped.length === 1) {
    if (scoped[0].meta.disabled) throw new ResultMismatchError(`Close control ${candidateText(candidateEntry(scoped[0]))} is disabled.`);
    await scoped[0].locator.click();
  } else {
    await page.keyboard.press('Escape');
  }

  for (let attempt = 0; attempt < 20; attempt += 1) {
    if (await closeSucceeded(page, beforeViews, beforeText, beforeUrl, viewName)) {
      if (page !== ctx.page) {
        const children = childViews.get(ctx.page) ?? [];
        childViews.set(ctx.page, children.filter(child => child !== page));
      }
      return;
    }
    await page.waitForTimeout(25);
  }
  if (beforeViews.length === 0 && scoped.length === 0) await noCandidate(targetCtx, `closeView(${String(viewName ?? '')})`);
  throw new ResultMismatchError(`The view ${viewName ? String(viewName) : ''} did not close.`);
}

export async function installSoundProbe(page: Page): Promise<void> {
  await installControlRuntime(page);
  await page.addInitScript(() => {
    const scope = window as any;
    scope.__controlsSoundPlayed = 0;
    if (scope.__controlsSoundProbeInstalled) return;
    scope.__controlsSoundProbeInstalled = true;
    const increment = () => {
      scope.__controlsSoundPlayed = (scope.__controlsSoundPlayed ?? 0) + 1;
    };
    if (scope.HTMLMediaElement?.prototype) {
      scope.HTMLMediaElement.prototype.play = function () {
        increment();
        return Promise.resolve();
      };
    }
    const patchStart = (node: any) => {
      if (!node || typeof node.start !== 'function' || Object.prototype.hasOwnProperty.call(node, '__controlsSoundStartPatched')) return;
      node.__controlsSoundStartPatched = true;
      node.start = function () {
        increment();
      };
      if (typeof node.stop === 'function' && !Object.prototype.hasOwnProperty.call(node, '__controlsSoundStopPatched')) {
        node.__controlsSoundStopPatched = true;
        node.stop = function () {};
      }
    };
    patchStart(scope.OscillatorNode?.prototype);
    patchStart(scope.AudioBufferSourceNode?.prototype);
    const patchContext = (Context: any) => {
      if (!Context?.prototype || Context.prototype.__controlsSoundProbePatched) return;
      Context.prototype.__controlsSoundProbePatched = true;
      const originalOscillator = Context.prototype.createOscillator;
      if (typeof originalOscillator === 'function') {
        Context.prototype.createOscillator = function (this: any, ...args: any[]) {
          const node = originalOscillator.apply(this, args);
          patchStart(node);
          return node;
        };
      }
      const originalBufferSource = Context.prototype.createBufferSource;
      if (typeof originalBufferSource === 'function') {
        Context.prototype.createBufferSource = function (this: any, ...args: any[]) {
          const node = originalBufferSource.apply(this, args);
          patchStart(node);
          return node;
        };
      }
    };
    patchContext(scope.AudioContext);
    patchContext(scope.webkitAudioContext);
  });
}

export async function soundPlayed(page: Page): Promise<number> {
  await installControlRuntime(page);
  const state = await page.evaluate(() => {
    const scope = window as unknown as { __controlsSoundPlayed?: number; __controlsSoundProbeInstalled?: boolean };
    return { installed: scope.__controlsSoundProbeInstalled === true, count: scope.__controlsSoundPlayed };
  });
  if (!state.installed || typeof state.count !== 'number' || !Number.isFinite(state.count)) {
    throw new ControlUnrecognizedError('The sound probe is not installed on this page.');
  }
  return state.count;
}

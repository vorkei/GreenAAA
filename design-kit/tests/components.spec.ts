import { expect, test, type Page } from '@playwright/test';

const part = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
test.beforeEach(async ({ page }) => { await page.goto('/?view=components'); });

test('all 27 components are in the package and 26 in the gallery', async ({ page }) => {
  const names = (await page.getByRole('heading', { level: 2 }).allInnerTexts()).sort();
  expect(names).toEqual(['Alert', 'Button', 'Card', 'Chart', 'Checkbox', 'DateField', 'Dialog', 'Drawer', 'EmptyState', 'Form', 'IconButton', 'Link', 'NumberField', 'Pagination', 'Progress', 'RadioGroup', 'Search', 'Select', 'Skeleton', 'Stat', 'Switch', 'Table', 'Tabs', 'TextField', 'Textarea', 'Toast'].sort());
});

test('IconButton shows its name on keyboard focus', async ({ page }) => {
  const button = part(page, 'IconButton').getByRole('button', { name: 'Otvoriť kalendár' });
  await page.keyboard.press('Shift');
  await button.focus();
  await expect(part(page, 'IconButton').getByText('Otvoriť kalendár')).toBeVisible();
  await expect(part(page, 'IconButton').getByRole('button', { name: 'Odstrániť' })).toHaveAttribute('aria-busy', 'true');
});

test('Link: external says so, unavailable is not a link', async ({ page }) => {
  const external = part(page, 'Link').getByRole('link', { name: /WCAG/ });
  await expect(external).toHaveAccessibleName(/otvorí sa v novej karte/);
  await expect(external).toHaveAttribute('rel', /noopener/);
  await expect(part(page, 'Link').getByRole('link')).toHaveCount(2);
  await expect(part(page, 'Link')).toContainText('nedostupné');
});

test('Textarea counts characters and respects the limit', async ({ page }) => {
  const area = part(page, 'Textarea').getByLabel('Správa');
  await area.fill('Žltučký kôň');
  await expect(area).toHaveAccessibleDescription('11 z 200 znakov');
  await expect(area).toHaveAttribute('maxlength', '200');
});

test('Select: choice, loading, no options and retry', async ({ page }) => {
  const select = part(page, 'Select');
  await select.getByLabel('Služba').selectOption({ label: 'Farbenie' });
  await expect(select.getByLabel('Služba')).toHaveValue('farba');
  await expect(select.getByLabel('Pobočka')).toBeDisabled();
  await expect(select.getByLabel('Pobočka')).toContainText('Načítava sa');
  await expect(select.getByLabel('Zamestnanec')).toContainText('Žiadne možnosti');
  await select.getByRole('button', { name: 'Skúsiť znova' }).click();
  await expect(page.getByText('Opakované pokusy: 1')).toBeVisible();
});

test('Checkbox: the whole label works, mixed state and error', async ({ page }) => {
  const box = part(page, 'Checkbox');
  await expect(box.getByLabel('Súhlasím s podmienkami')).toHaveAccessibleDescription('Bez súhlasu sa nedá pokračovať.');
  await box.getByText('Súhlasím s podmienkami').click();
  await expect(box.getByLabel('Súhlasím s podmienkami')).toBeChecked();
  await expect(box.getByLabel(/Všetky pobočky/)).toBeChecked({ indeterminate: true });
});

test('RadioGroup moves with arrow keys', async ({ page }) => {
  const group = page.getByRole('radiogroup', { name: 'Čas návštevy' });
  await group.getByLabel(/Ráno/).focus();
  await page.keyboard.press('ArrowDown');
  await expect(group.getByLabel('Popoludní')).toBeChecked();
  await expect(group.getByLabel('Večer')).toBeDisabled();
  await expect(page.getByRole('radiogroup', { name: /Platba/ })).toHaveAccessibleDescription('Vyber spôsob platby.');
});

test('Switch saves with the keyboard and goes back after a failure', async ({ page }) => {
  const mail = page.getByRole('switch', { name: 'Potvrdenie e-mailom' });
  await mail.focus();
  await page.keyboard.press('Space');
  await expect(mail).toHaveAttribute('aria-busy', 'true');
  await expect(mail).not.toHaveAttribute('aria-busy', 'true');
  await expect(mail).toHaveAttribute('aria-checked', 'false');
  const reminder = page.getByRole('switch', { name: 'Pripomienka deň vopred' });
  await reminder.click();
  await expect(reminder).toHaveAccessibleDescription(/vrátili sme pôvodný stav/);
  await expect(reminder).toHaveAttribute('aria-checked', 'false');
});

test('DateField writes the full Slovak date', async ({ page }) => {
  const field = part(page, 'DateField').getByLabel('Deň návštevy');
  await expect(field).toHaveAccessibleDescription('piatok 8. januára 2027');
  await field.fill('2027-02-28');
  await expect(field).toHaveAccessibleDescription('nedeľa 28. februára 2027');
  await expect(part(page, 'DateField').getByLabel('Dátum narodenia')).toHaveAccessibleDescription('Bez dátumu');
});

test('NumberField keeps limits and blank is not zero', async ({ page }) => {
  const part1 = part(page, 'NumberField');
  const field = part1.getByLabel('Počet osôb', { exact: true });
  const more = part1.getByRole('button', { name: 'Viac: Počet osôb' });
  await more.click();
  await more.click();
  await expect(field).toHaveValue('4');
  await expect(more).toBeDisabled();
  await field.fill('');
  await expect(field).toHaveValue('');
  await part1.getByRole('button', { name: 'Menej: Počet osôb' }).click();
  await expect(field).toHaveValue('1');
});

test('Form: summary, focus, failure keeps values, one submit for a double click', async ({ page }) => {
  const form = part(page, 'Form');
  const send = form.getByRole('button', { name: 'Odoslať objednávku' });
  await send.click();
  const summary = form.getByRole('alert');
  await expect(summary).toBeFocused();
  await expect(summary).toContainText('Oprav 1 pole');
  await summary.getByRole('link', { name: 'Zákazník: zadaj meno' }).click();
  const name = form.getByLabel(/^Zákazník/);
  await expect(name).toBeFocused();
  await name.fill('Chyba');
  await send.click();
  await expect(form.getByRole('alert')).toContainText('Údaje zostali vyplnené');
  await expect(name).toHaveValue('Chyba');
  await form.getByRole('button', { name: 'Skúsiť znova' }).dblclick();
  await expect(form.getByText('Odoslané objednávky: 1')).toBeVisible();
  await page.waitForTimeout(500);
  await expect(form.getByText('Odoslané objednávky: 1')).toBeVisible();
});

test('Card and Stat show loading, empty, error and missing values', async ({ page }) => {
  const cards = part(page, 'Card');
  await expect(cards.getByRole('region', { name: 'Zákazníci' }).getByText('Načítava sa…')).toBeAttached();
  await expect(cards.getByRole('region', { name: 'Faktúry' })).toContainText('Zatiaľ žiadna faktúra');
  await expect(cards.getByRole('region', { name: 'Sklad' }).getByRole('alert')).toBeVisible();
  const stats = part(page, 'Stat');
  await expect(stats).toContainText('rast: o 4 viac ako včera');
  await expect(stats).toContainText('Nedostupné');
});

test('Table sorts Slovak names, selects rows and scrolls inside itself', async ({ page }) => {
  const table = part(page, 'Table').getByRole('table').first();
  const names = () => table.locator('tbody tr td:nth-child(2)').allInnerTexts();
  await table.getByRole('button', { name: 'Zoradiť podľa: Meno' }).click();
  expect(await names()).toEqual(['Cyril', 'Ľubica', 'Štefan']);
  await expect(table.getByRole('columnheader', { name: /Meno/ })).toHaveAttribute('aria-sort', 'ascending');
  await table.getByRole('button', { name: 'Zoradiť podľa: Meno' }).click();
  expect(await names()).toEqual(['Štefan', 'Ľubica', 'Cyril']);
  await table.getByLabel('Vybrať Ľubica').click();
  await expect(table.getByLabel('Vybrať všetko')).toBeChecked({ indeterminate: true });
  await table.getByLabel('Vybrať všetko').click();
  await expect(part(page, 'Table').getByText('Vybrané: Štefan, Ľubica, Cyril')).toBeVisible();
  await page.setViewportSize({ width: 320, height: 700 });
  const region = page.getByRole('region', { name: 'Zákazníci podľa návštev' });
  expect(await region.evaluate(element => element.scrollWidth > element.clientWidth && getComputedStyle(element).overflowX === 'auto')).toBe(true);
});

test('Pagination stops at both ends', async ({ page }) => {
  const pages = page.getByRole('navigation', { name: 'Stránkovanie' });
  await expect(pages).toHaveCount(1);
  await expect(pages.getByRole('button', { name: 'Predchádzajúca' })).toBeDisabled();
  await pages.getByRole('button', { name: 'Ďalšia' }).click();
  await pages.getByRole('button', { name: 'Ďalšia' }).click();
  await expect(pages).toContainText('Strana 3 z 3');
  await expect(pages.getByRole('button', { name: 'Ďalšia' })).toBeDisabled();
});

test('Search waits for typing to stop, reports results and clears', async ({ page }) => {
  const search = part(page, 'Search');
  const field = search.getByLabel('Hľadať zákazníka');
  await field.pressSequentially('ľub', { delay: 20 });
  await expect(field).toHaveAccessibleDescription('Nájdené: 1');
  await expect(search.getByText('Počet hľadaní: 1')).toBeVisible();
  await field.fill('xyz');
  await expect(field).toHaveAccessibleDescription('Nič sme nenašli.');
  await search.getByRole('button', { name: 'Vymazať hľadanie' }).click();
  await expect(field).toHaveValue('');
  await expect(field).toBeFocused();
});

test('Tabs move with arrows, Home and End, one tab stop', async ({ page }) => {
  const tabs = part(page, 'Tabs');
  await tabs.getByRole('tab', { name: 'Údaje' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(tabs.getByRole('tab', { name: 'História' })).toBeFocused();
  await expect(tabs.getByRole('tabpanel')).toContainText('Bez návštev');
  await page.keyboard.press('End');
  await expect(tabs.getByRole('tabpanel')).toContainText('Platby sa nenačítali.');
  await page.keyboard.press('ArrowRight');
  await expect(tabs.getByRole('tab', { name: 'Údaje' })).toHaveAttribute('aria-selected', 'true');
  await expect(tabs.locator('[role=tab][tabindex="0"]')).toHaveCount(1);
});

test('Drawer opens at the edge, closes with Escape and returns focus', async ({ page }) => {
  const opener = page.getByRole('button', { name: 'Otvoriť filter' });
  await opener.click();
  const drawer = page.getByRole('dialog', { name: 'Filter' });
  await expect(drawer).toBeVisible();
  const box = (await drawer.boundingBox())!;
  const size = page.viewportSize()!;
  expect(Math.round(box.x + box.width)).toBe(size.width);
  expect(Math.round(box.height)).toBe(size.height);
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(opener).toBeFocused();
});

test('Toast: success leaves, waits under the pointer, error stays', async ({ page, isMobile }) => {
  await page.getByRole('button', { name: 'Ukázať úspech' }).click();
  const success = page.getByRole('status').filter({ hasText: 'Zmeny sú uložené.' });
  await expect(success).toBeVisible();
  if (!isMobile) {
    await success.hover();
    await page.waitForTimeout(2000);
    await expect(success).toBeVisible();
    await page.mouse.move(5, 5);
  }
  await expect(success).toBeHidden({ timeout: 4000 });
  await page.getByRole('button', { name: 'Ukázať chybu' }).click();
  const failure = page.getByRole('alert').filter({ hasText: 'Zmeny sa neuložili.' });
  await page.waitForTimeout(2000);
  await expect(failure).toBeVisible();
  await failure.getByRole('button', { name: 'Zavrieť' }).click();
  await expect(failure).toBeHidden();
});

test('Progress: known, unknown, zero and failed', async ({ page }) => {
  const bar = (name: string) => page.getByRole('progressbar', { name });
  await expect(bar('Nahrávanie')).toHaveAttribute('aria-valuenow', '40');
  await expect(bar('Príprava')).not.toHaveAttribute('aria-valuenow');
  await expect(bar('Úlohy')).toHaveAttribute('aria-valuenow', '0');
  await expect(bar('Export')).toHaveAttribute('aria-valuetext', 'Zlyhalo');
});

test('Chart: bar heights match the values and the table has the same numbers', async ({ page }) => {
  const chart = page.getByRole('figure', { name: 'Rezervácie podľa dňa' });
  const heights = await chart.locator('span.bg-accent').evaluateAll(bars => bars.map(bar => bar.getBoundingClientRect().height));
  expect(heights).toHaveLength(5);
  for (const [index, value] of [8, 12, 9, 15, 21].entries()) expect(heights[index] / heights[4]).toBeCloseTo(value / 21, 1);
  await chart.getByText('Zobraziť údaje v tabuľke').click();
  await expect(chart.getByRole('row', { name: 'Pi 21' })).toBeVisible();
});

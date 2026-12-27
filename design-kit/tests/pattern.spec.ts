import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => { await page.goto('/?view=components'); });

test('Button: mouse, keyboard, loading, disabled and retry', async ({ page }) => {
  const count = page.getByText(/^Počet kliknutí/);
  const save = page.getByRole('button', { name: 'Uložiť zmeny' });
  await save.click();
  await save.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(count).toHaveText('Počet kliknutí: 3');
  const loading = page.getByRole('button', { name: 'Ukladá sa' });
  await expect(loading).toHaveAttribute('aria-busy', 'true');
  await loading.focus();
  await expect(loading).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(count).toHaveText('Počet kliknutí: 3');
  await expect(page.getByRole('button', { name: 'Neaktívne' })).toBeDisabled();
  await expect(page.getByRole('region', { name: 'Button', exact: true }).getByRole('button', { name: 'Skúsiť znova' })).toBeVisible();
});

test('TextField: label, hint, error and disabled are announced', async ({ page }) => {
  const field = page.getByRole('region', { name: 'TextField', exact: true });
  const name = field.getByLabel('Meno a priezvisko');
  await name.fill('Ľubomíra Šťastná');
  await expect(name).toHaveValue('Ľubomíra Šťastná');
  await expect(name).toHaveAccessibleDescription('Tak, ako ho uvidí zákazník.');
  await expect(name).toHaveAttribute('required', '');
  const mail = field.getByLabel('E-mail');
  await expect(mail).toHaveAttribute('aria-invalid', 'true');
  await expect(mail).toHaveAccessibleDescription('Zadaj celú e-mailovú adresu.');
  await expect(field.getByLabel('IČO')).toBeDisabled();
});

test('Dialog: focus moves in, stays in and returns', async ({ page, browserName }) => {
  const opener = page.getByRole('button', { name: 'Otvoriť dialóg' });
  await opener.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Zrušiť rezerváciu?' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleDescription('Zákazníkovi pošleme správu o zrušení.');
  const inside = () => page.evaluate(() => document.querySelector('dialog[open]')!.contains(document.activeElement));
  expect(await inside()).toBe(true);
  // Safari skips buttons with Tab unless the user turns it on, so the loop is checked in Chromium.
  if (browserName === 'chromium') for (let step = 0; step < 8; step += 1) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => { const active = document.activeElement; return active === document.body || document.querySelector('dialog[open]')!.contains(active); })).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  await opener.click();
  await dialog.getByRole('button', { name: 'Ponechať' }).click();
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

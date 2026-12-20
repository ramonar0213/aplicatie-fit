// Teste end-to-end pentru panoul antrenoarei.
import { test, expect } from '@playwright/test';

test('panoul arată clienții, cu cei cu alerte primii @smoke', async ({ page }) => {
  await page.goto('/#antrenor');
  const clients = page.getByTestId('client');
  await expect(clients).toHaveCount(5);
  await expect(clients.first().locator('.alert').first()).toBeVisible();
  await expect(page.getByTestId('kpi-alerts')).toHaveText('3'); // Ioana, Mihai și „Tu” (fără jurnal azi)
});

test('selectarea unui client îi arată jurnalul', async ({ page }) => {
  await page.goto('/#antrenor');
  await page.getByTestId('client').filter({ hasText: 'Andreea' }).click();
  await expect(page.getByTestId('client-name')).toHaveText('Andreea M.');
  await expect(page.locator('#cdet').getByTestId('meal')).toHaveCount(2);
});

test('feedback-ul antrenoarei ajunge la client', async ({ page }) => {
  await page.goto('/#client');
  await page.getByRole('button', { name: '+ Adaugă' }).click();
  await page.getByLabel('Caută aliment').fill('paine');
  await page.locator('#res').getByRole('button', { name: /Pâine albă/ }).click();
  await page.getByRole('button', { name: 'Salvează masa' }).click();

  await page.getByRole('link', { name: 'Panoul antrenoarei' }).click();
  await page.getByTestId('client').filter({ hasText: 'Tu' }).click();
  await page.getByLabel('Feedback pentru această masă').fill('Adaugă un ou la micul dejun.');
  await page.getByRole('button', { name: 'Trimite' }).click();

  await page.getByRole('link', { name: 'Aplicația clientului' }).click();
  await expect(page.getByTestId('meal-feedback')).toContainText('Adaugă un ou');
});

test('alerta „Fără jurnal azi” dispare după ce notez o masă', async ({ page }) => {
  await page.goto('/#antrenor');
  await expect(page.getByTestId('client').filter({ hasText: 'Tu' })).toContainText('Fără jurnal azi');
  await page.goto('/#client');
  await page.getByRole('button', { name: '+ Adaugă' }).click();
  await page.getByLabel('Caută aliment').fill('ou');
  await page.locator('#res').getByRole('button', { name: /Ou fiert/ }).click();
  await page.getByRole('button', { name: 'Salvează masa' }).click();
  await page.goto('/#antrenor');
  await expect(page.getByTestId('client').filter({ hasText: 'Tu' })).not.toContainText('Fără jurnal azi');
});

test('pe telefon nu apare scroll orizontal', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const h of ['#client', '#antrenor']) {
    await page.goto('/' + h);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow, h).toBeLessThanOrEqual(0);
  }
});

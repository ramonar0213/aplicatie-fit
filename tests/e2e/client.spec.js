// Teste end-to-end pentru aplicația clientului. Fiecare test pornește cu un browser curat (localStorage gol).
import { test, expect } from '@playwright/test';

async function addMeal(page, type, foods) {
  await page.getByRole('button', { name: '+ Adaugă' }).click();
  await page.locator('#mtype').selectOption(type);
  for (const [query, name, grams] of foods) {
    await page.getByLabel('Caută aliment').fill(query);
    await page.locator('#res').getByRole('button', { name: new RegExp(name) }).click();
    if (grams) await page.getByLabel(`Grame ${name}`).fill(String(grams));
  }
  await page.getByRole('button', { name: 'Salvează masa' }).click();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/#client');
});

test('pagina se încarcă și arată ziua de azi @smoke', async ({ page }) => {
  await expect(page.getByTestId('day-title')).toHaveText('Azi');
  await expect(page.getByTestId('no-meals')).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Azi' })).toHaveAttribute('aria-selected', 'true');
});

test('adaug o masă dezechilibrată și primesc semafor roșu cu sfat @smoke', async ({ page }) => {
  await addMeal(page, 'Mic dejun', [['paine', 'Pâine albă', 120], ['suc', 'Suc de portocale', 300]]);
  const meal = page.getByTestId('meal').first();
  await expect(meal.getByTestId('glyc')).toHaveAttribute('data-level', 'r');
  await expect(meal.getByTestId('meal-tip')).toContainText('proteină');
});

test('o masă echilibrată primește semafor verde', async ({ page }) => {
  await addMeal(page, 'Prânz', [['linte', 'Linte fiartă', 200], ['salata', 'Salată verde', 100]]);
  await expect(page.getByTestId('glyc').first()).toHaveAttribute('data-level', 'g');
});

test('caloriile rămase scad după ce adaug o masă', async ({ page }) => {
  const before = Number((await page.getByTestId('kcal-left').innerText()).match(/\d+/)[0]);
  await addMeal(page, 'Prânz', [['pui', 'Piept de pui', 100]]); // 165 kcal
  await expect(page.getByTestId('kcal-left')).toContainText(String(before - 165));
});

test('previzualizarea din dialog se actualizează când schimb gramajul', async ({ page }) => {
  await page.getByRole('button', { name: '+ Adaugă' }).click();
  await page.getByLabel('Caută aliment').fill('ou');
  await page.locator('#res').getByRole('button', { name: /Ou fiert/ }).click();
  await expect(page.getByTestId('draft-kcal')).toHaveText('155 kcal');
  await page.getByLabel('Grame Ou fiert').fill('200');
  await expect(page.getByTestId('draft-kcal')).toHaveText('310 kcal');
});

test('nu pot salva o masă goală', async ({ page }) => {
  await page.getByRole('button', { name: '+ Adaugă' }).click();
  await page.getByRole('button', { name: 'Salvează masa' }).click();
  await expect(page.locator('#live')).toContainText('cel puțin un aliment');
  await page.getByRole('button', { name: 'Renunță' }).click();
  await expect(page.getByTestId('no-meals')).toBeVisible();
});

test('pot șterge o masă', async ({ page }) => {
  await addMeal(page, 'Gustare', [['mar', 'Măr', 150]]);
  await expect(page.getByTestId('meal')).toHaveCount(1);
  await page.getByRole('button', { name: 'Șterge' }).click();
  await expect(page.getByTestId('no-meals')).toBeVisible();
});

test('apa se adaugă și se scade din pahare', async ({ page }) => {
  await page.getByRole('button', { name: '750 ml', exact: true }).click();
  await expect(page.getByTestId('water-ml')).toContainText('750 /');
  await page.getByRole('button', { name: '750 ml', exact: true }).click();
  await expect(page.getByTestId('water-ml')).toContainText('500 /');
});

test('datele rămân după reîncărcarea paginii (regresie persistență)', async ({ page }) => {
  await addMeal(page, 'Cină', [['somon', 'Somon', 150]]);
  await page.getByRole('button', { name: '500 ml', exact: true }).click();
  await page.reload();
  await expect(page.getByTestId('meal')).toHaveCount(1);
  await expect(page.getByTestId('water-ml')).toContainText('500 /');
});

test('navigarea pe zile: ieri e gol, mâine e blocat', async ({ page }) => {
  await addMeal(page, 'Prânz', [['pui', 'Piept de pui', 100]]);
  await expect(page.getByRole('button', { name: 'Ziua următoare' })).toBeDisabled();
  await page.getByRole('button', { name: 'Ziua anterioară' }).click();
  await expect(page.getByTestId('day-title')).toHaveText('Ieri');
  await expect(page.getByTestId('no-meals')).toBeVisible();
  await page.getByRole('button', { name: 'Ziua următoare' }).click();
  await expect(page.getByTestId('meal')).toHaveCount(1);
});

test('profilul recalculează țintele', async ({ page }) => {
  await page.getByRole('tab', { name: 'Profil' }).click();
  const before = await page.getByTestId('target-kcal').innerText();
  await page.locator('#p-goal').selectOption('masa');
  await expect(page.getByTestId('target-kcal')).not.toHaveText(before);
  await page.locator('#p-w').fill('80');
  await page.locator('#p-w').blur();
  await expect(page.getByTestId('target-p')).toHaveText('152 g'); // 80 kg × 1,9
});

test('cântărirea apare în istoric și graficul apare de la două valori', async ({ page }) => {
  await page.getByRole('tab', { name: 'Progres' }).click();
  await page.locator('#nw').fill('71.5');
  await page.locator('#c-talie').fill('80');
  await page.getByRole('button', { name: 'Salvează' }).click();
  await expect(page.getByTestId('flash')).toContainText('salvate');
  await expect(page.getByTestId('weight-row')).toHaveCount(1);
  await expect(page.getByTestId('weight-row')).toContainText('talie 80 cm');
  await expect(page.locator('#wchart')).toHaveCount(0);

  await page.getByRole('tab', { name: 'Profil' }).click();
  await page.getByRole('button', { name: 'Încarcă date demo' }).click();
  await page.getByRole('tab', { name: 'Progres' }).click();
  await expect(page.locator('#wchart polyline')).toBeVisible();
});

test('bifele de antrenament se numără', async ({ page }) => {
  await page.getByRole('tab', { name: 'Antrenament' }).click();
  await expect(page.getByTestId('sets-done')).toHaveText('0 / 15 serii');
  await page.getByRole('checkbox').first().check();
  await page.getByRole('checkbox').nth(1).check();
  await expect(page.getByTestId('sets-done')).toHaveText('2 / 15 serii');
});

test('ștergerea tuturor datelor cere confirmare', async ({ page }) => {
  await addMeal(page, 'Prânz', [['pui', 'Piept de pui', 100]]);
  await page.getByRole('tab', { name: 'Profil' }).click();
  await page.getByRole('button', { name: 'Șterge toate datele' }).click();
  await page.getByRole('button', { name: 'Nu' }).click();
  await page.getByRole('tab', { name: 'Azi' }).click();
  await expect(page.getByTestId('meal')).toHaveCount(1);
  await page.getByRole('tab', { name: 'Profil' }).click();
  await page.getByRole('button', { name: 'Șterge toate datele' }).click();
  await page.getByRole('button', { name: 'Da, șterge' }).click();
  await page.getByRole('tab', { name: 'Azi' }).click();
  await expect(page.getByTestId('no-meals')).toBeVisible();
});

test('textul introdus de utilizator nu se execută ca HTML (securitate)', async ({ page }) => {
  await page.getByRole('tab', { name: 'Antrenament' }).click();
  await page.locator('#ci-tx').fill('<img src=x onerror="window.__xss=1">');
  await page.getByRole('button', { name: 'Salvează check-in' }).click();
  await page.goto('/#antrenor');
  await page.getByTestId('client').filter({ hasText: 'Tu' }).click();
  await expect(page.locator('#cdet')).toContainText('<img src=x');
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
});

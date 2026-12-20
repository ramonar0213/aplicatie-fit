// Teste end-to-end pentru jurnalul personal. Fiecare test pornește cu un browser curat (localStorage gol).
import { test, expect } from '@playwright/test';
import { addFood, sectionOf } from './helpers.js';

test.describe('Azi', () => {
  test('pagina se încarcă cu ecuația caloriilor @smoke', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Bună!' })).toBeVisible();
    await expect(page.getByTestId('day-title')).toHaveText('Azi');
    const goal = await page.getByTestId('goal-kcal').innerText();
    await expect(page.getByTestId('kcal-left')).toHaveText(goal);
    await expect(page.getByTestId('pal')).toContainText('Hai să începem');
  });

  test('vechea adresă #client duce la Azi (regresie)', async ({ page }) => {
    await page.goto('/#client');
    await expect(page).toHaveURL(/#azi$/);
  });

  test('apa se adaugă și se scade din pahare', async ({ page }) => {
    await page.goto('/#azi');
    await page.getByRole('button', { name: '750 ml', exact: true }).click();
    await expect(page.getByTestId('water-ml')).toContainText('750 /');
    await page.getByRole('button', { name: '750 ml', exact: true }).click();
    await expect(page.getByTestId('water-ml')).toContainText('500 /');
  });

  test('ecuația: obiectiv − mâncare + exerciții = rămase', async ({ page }) => {
    await addFood(page, 'pranz', 'pui', 'Piept de pui', 100); // 165 kcal
    await page.getByRole('button', { name: '+ Adaugă exercițiu' }).click();
    await page.locator('#ex-n').selectOption('Mers alert');
    await page.locator('#ex-min').fill('60'); // 4,3 × 70 kg × 1 h = 301 kcal
    await page.getByRole('button', { name: 'Adaugă exercițiul' }).click();
    await page.goto('/#azi');
    const goal = Number(await page.getByTestId('goal-kcal').innerText());
    await expect(page.getByTestId('food-kcal')).toHaveText('165');
    await expect(page.getByTestId('ex-kcal')).toHaveText('301');
    await expect(page.getByTestId('kcal-left')).toHaveText(String(goal - 165 + 301));
  });

  test('seria de zile apare după prima masă', async ({ page }) => {
    await addFood(page, 'mic-dejun', 'ou', 'Ou fiert', 100);
    await page.goto('/#azi');
    await expect(page.getByTestId('streak')).toHaveText(/1 zi/);
  });
});

test.describe('Jurnal', () => {
  test('adaug alimente într-o masă și văd semaforul roșu cu sfat @smoke', async ({ page }) => {
    await addFood(page, 'mic-dejun', 'paine', 'Pâine albă', 120);
    await addFood(page, 'mic-dejun', 'suc', 'Suc de portocale', 300);
    const s = sectionOf(page, 'mic-dejun');
    await expect(s.getByTestId('food-row')).toHaveCount(2);
    await expect(s.getByTestId('glyc')).toHaveAttribute('data-level', 'r');
    await expect(s.getByTestId('meal-tip')).toContainText('proteină');
  });

  test('o masă echilibrată primește verde', async ({ page }) => {
    await addFood(page, 'pranz', 'linte', 'Linte fiartă', 200);
    await addFood(page, 'pranz', 'salata', 'Salată verde', 100);
    await expect(sectionOf(page, 'pranz').getByTestId('glyc')).toHaveAttribute('data-level', 'g');
  });

  test('porțiile rapide și gramajul actualizează caloriile', async ({ page }) => {
    await page.goto('/#jurnal');
    await sectionOf(page, 'cina').getByRole('button', { name: '+ Adaugă aliment' }).click();
    await page.getByRole('button', { name: 'Caută', exact: true }).click();
    await page.getByLabel('Caută aliment').fill('ou');
    await page.locator('#food-res').getByRole('button', { name: /Ou fiert/ }).click();
    await expect(page.getByTestId('serving-kcal')).toHaveText('155');
    await page.getByRole('button', { name: '200 g' }).click();
    await expect(page.getByTestId('serving-kcal')).toHaveText('310');
    await page.getByLabel('Grame Ou fiert').fill('50');
    await expect(page.getByTestId('serving-kcal')).toHaveText('78');
  });

  test('alimentele folosite apar la Recente', async ({ page }) => {
    await addFood(page, 'pranz', 'somon', 'Somon', 150);
    await sectionOf(page, 'cina').getByRole('button', { name: '+ Adaugă aliment' }).click();
    await expect(page.getByRole('button', { name: 'Recente' })).toHaveAttribute('aria-pressed', 'true');
    await page.locator('.list').getByRole('button', { name: /Somon/ }).click();
    await expect(page.getByLabel('Grame Somon')).toHaveValue('150');
  });

  test('adăugarea rapidă cere calorii și apoi apare în masă', async ({ page }) => {
    await page.goto('/#jurnal');
    await sectionOf(page, 'gustari').getByRole('button', { name: '+ Adaugă aliment' }).click();
    await page.getByRole('button', { name: 'Rapid' }).click();
    await page.getByLabel('Denumire').fill('Prăjitură de casă');
    await page.getByRole('button', { name: 'Adaugă rapid' }).click();
    await expect(page.locator('#qa-err')).toHaveText('Introdu caloriile.');
    await page.getByLabel('Calorii (kcal)').fill('320');
    await page.getByRole('button', { name: 'Adaugă rapid' }).click();
    await expect(sectionOf(page, 'gustari').getByTestId('section-kcal')).toHaveText('320 kcal');
  });

  test('pot șterge un aliment din masă', async ({ page }) => {
    await addFood(page, 'pranz', 'mar', 'Măr', 150);
    await sectionOf(page, 'pranz').getByRole('button', { name: 'Șterge Măr' }).click();
    await expect(sectionOf(page, 'pranz').getByTestId('food-row')).toHaveCount(0);
  });

  test('copiază masa de ieri', async ({ page }) => {
    await page.goto('/#jurnal');
    await page.getByRole('button', { name: 'Ziua anterioară' }).click();
    await sectionOf(page, 'mic-dejun').getByRole('button', { name: '+ Adaugă aliment' }).click();
    await page.getByRole('button', { name: 'Caută', exact: true }).click();
    await page.getByLabel('Caută aliment').fill('ovaz');
    await page.locator('#food-res').getByRole('button', { name: /Fulgi de ovăz/ }).click();
    await page.getByRole('button', { name: 'Adaugă', exact: true }).click();
    await page.getByRole('button', { name: 'Închide' }).click();
    await page.getByRole('button', { name: 'Ziua următoare' }).click();
    await expect(page.getByTestId('day-title')).toHaveText('Azi');
    await sectionOf(page, 'mic-dejun').getByRole('button', { name: 'Copiază de ieri' }).click();
    await expect(sectionOf(page, 'mic-dejun').getByTestId('food-row')).toHaveCount(1);
  });

  test('ziua următoare e blocată când sunt pe azi', async ({ page }) => {
    await page.goto('/#jurnal');
    await expect(page.getByRole('button', { name: 'Ziua următoare' })).toBeDisabled();
  });

  test('datele rămân după reîncărcarea paginii (regresie persistență)', async ({ page }) => {
    await addFood(page, 'cina', 'somon', 'Somon', 150);
    await page.reload();
    await expect(sectionOf(page, 'cina').getByTestId('food-row')).toHaveCount(1);
  });

  test('„Încheie ziua” arată proiecția greutății', async ({ page }) => {
    await addFood(page, 'pranz', 'pui', 'Piept de pui', 200);
    await page.getByRole('button', { name: 'Încheie ziua' }).click();
    await expect(page.getByTestId('projection')).toContainText(/în 5 săptămâni ai cântări \d+(\.\d)? kg/);
  });
});

test.describe('Profil, progres, antrenament', () => {
  test('profilul recalculează țintele', async ({ page }) => {
    await page.goto('/#profil');
    const before = await page.getByTestId('target-kcal').innerText();
    await page.locator('#p-goal').selectOption('masa');
    await expect(page.getByTestId('target-kcal')).not.toHaveText(before);
    await page.locator('#p-w').fill('80');
    await page.locator('#p-w').blur();
    await expect(page.getByTestId('target-p')).toHaveText('152 g'); // 80 kg × 1,9
  });

  test('cântărirea apare în istoric, graficul de la două valori', async ({ page }) => {
    await page.goto('/#progres');
    await page.locator('#nw').fill('71.5');
    await page.locator('#c-talie').fill('80');
    await page.getByRole('button', { name: 'Salvează' }).click();
    await expect(page.getByTestId('weight-row')).toHaveCount(1);
    await expect(page.getByTestId('weight-row')).toContainText('talie 80 cm');
    await expect(page.locator('#wchart')).toHaveCount(0);

    await page.goto('/#profil');
    await page.getByRole('button', { name: 'Încarcă date demo' }).click();
    await page.goto('/#progres');
    await expect(page.locator('#wchart polyline')).toBeVisible();
    await expect(page.getByTestId('weight-change')).toHaveText('-3.0 kg');
  });

  test('bifele de antrenament se numără', async ({ page }) => {
    await page.goto('/#antrenament');
    await expect(page.getByTestId('sets-done')).toHaveText('0 / 15 serii');
    await page.getByRole('checkbox').first().check();
    await page.getByRole('checkbox').nth(1).check();
    await expect(page.getByTestId('sets-done')).toHaveText('2 / 15 serii');
  });

  test('ștergerea tuturor datelor cere confirmare', async ({ page }) => {
    await addFood(page, 'pranz', 'pui', 'Piept de pui', 100);
    await page.goto('/#profil');
    await page.getByRole('button', { name: 'Șterge toate datele' }).click();
    await page.getByRole('button', { name: 'Nu', exact: true }).click();
    await page.goto('/#jurnal');
    await expect(sectionOf(page, 'pranz').getByTestId('food-row')).toHaveCount(1);
    await page.goto('/#profil');
    await page.getByRole('button', { name: 'Șterge toate datele' }).click();
    await page.getByRole('button', { name: 'Da, șterge' }).click();
    await page.goto('/#jurnal');
    await expect(sectionOf(page, 'pranz').getByTestId('food-row')).toHaveCount(0);
  });

  test('textul introdus nu se execută ca HTML (securitate)', async ({ page }) => {
    await page.goto('/#antrenament');
    await page.locator('#ci-tx').fill('<img src=x onerror="window.__xss=1">');
    await page.getByRole('button', { name: 'Salvează check-in' }).click();
    await page.goto('/#antrenor');
    await page.getByTestId('client').filter({ hasText: 'Tu' }).click();
    await expect(page.locator('#cdet')).toContainText('<img src=x');
    expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  });
});

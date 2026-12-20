import { expect } from '@playwright/test';

/** Adaugă un aliment într-o secțiune a jurnalului, prin căutare. */
export async function addFood(page, section, query, name, grams) {
  await page.goto('/#jurnal');
  await page.getByTestId(`section-${section}`).getByRole('button', { name: '+ Adaugă aliment' }).click();
  await page.getByRole('button', { name: 'Caută', exact: true }).click();
  await page.getByLabel('Caută aliment').fill(query);
  await page.locator('#food-res').getByRole('button', { name: new RegExp(name) }).first().click();
  if (grams) await page.getByLabel(`Grame ${name}`).fill(String(grams));
  await page.getByRole('button', { name: 'Adaugă', exact: true }).click();
  await expect(page.locator('#toast')).toContainText(`${name} adăugat`);
  await page.getByRole('button', { name: 'Închide' }).click();
}

export const sectionOf = (page, s) => page.getByTestId(`section-${s}`);

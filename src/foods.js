// Baza de alimente: valori la 100 g.
// k = kcal, p = proteine, c = carbohidrați, f = grăsimi, fi = fibre (g), gi = indice glicemic.
// Valorile sunt aproximative și orientative; o sursă oficială se va lega mai târziu.
const RAW = [
  ['Ou fiert', 155, 13, 1.1, 11, 0, 0],
  ['Piept de pui', 165, 31, 0, 3.6, 0, 0],
  ['Somon', 208, 20, 0, 13, 0, 0],
  ['Ton în apă', 116, 26, 0, 1, 0, 0],
  ['Carne de vită slabă', 187, 26, 0, 9, 0, 0],
  ['Brânză de vaci', 98, 11, 3.4, 4.3, 0, 30],
  ['Iaurt grecesc 2%', 73, 10, 3.6, 2, 0, 11],
  ['Iaurt natural 3,5%', 61, 3.5, 4.7, 3.3, 0, 35],
  ['Lapte 1,5%', 47, 3.4, 4.9, 1.5, 0, 31],
  ['Telemea', 264, 17, 1, 21, 0, 0],
  ['Cașcaval', 350, 25, 1.3, 27, 0, 0],
  ['Pâine albă', 265, 9, 49, 3.2, 2.7, 75],
  ['Pâine integrală', 247, 13, 41, 3.4, 7, 51],
  ['Fulgi de ovăz', 389, 17, 66, 7, 10.6, 55],
  ['Orez alb fiert', 130, 2.7, 28, 0.3, 0.4, 73],
  ['Orez brun fiert', 112, 2.3, 23, 0.8, 1.8, 68],
  ['Cartofi fierți', 87, 1.9, 20, 0.1, 1.8, 78],
  ['Cartof dulce copt', 90, 2, 21, 0.2, 3.3, 63],
  ['Paste fierte', 158, 5.8, 31, 0.9, 1.8, 49],
  ['Paste integrale fierte', 149, 6, 30, 1.7, 3.9, 42],
  ['Mămăligă', 85, 2, 18, 0.5, 1.5, 68],
  ['Quinoa fiartă', 120, 4.4, 21, 1.9, 2.8, 53],
  ['Fasole boabe fiartă', 127, 8.7, 22.8, 0.5, 6.4, 29],
  ['Linte fiartă', 116, 9, 20, 0.4, 7.9, 32],
  ['Năut fiert', 164, 8.9, 27, 2.6, 7.6, 28],
  ['Hummus', 166, 7.9, 14, 9.6, 6, 6],
  ['Broccoli', 34, 2.8, 7, 0.4, 2.6, 15],
  ['Salată verde', 15, 1.4, 2.9, 0.2, 1.3, 15],
  ['Roșii', 18, 0.9, 3.9, 0.2, 1.2, 15],
  ['Castraveți', 15, 0.7, 3.6, 0.1, 0.5, 15],
  ['Ardei gras', 31, 1, 6, 0.3, 2.1, 15],
  ['Morcov crud', 41, 0.9, 10, 0.2, 2.8, 35],
  ['Spanac', 23, 2.9, 3.6, 0.4, 2.2, 15],
  ['Ciuperci', 22, 3.1, 3.3, 0.3, 1, 15],
  ['Dovlecel', 17, 1.2, 3.1, 0.3, 1, 15],
  ['Măr', 52, 0.3, 14, 0.2, 2.4, 36],
  ['Banană', 89, 1.1, 23, 0.3, 2.6, 51],
  ['Afine', 57, 0.7, 14, 0.3, 2.4, 53],
  ['Portocală', 47, 0.9, 12, 0.1, 2.4, 43],
  ['Struguri', 69, 0.7, 18, 0.2, 0.9, 59],
  ['Nuci', 654, 15, 14, 65, 6.7, 15],
  ['Migdale', 579, 21, 22, 50, 12.5, 15],
  ['Unt de arahide', 588, 25, 20, 50, 6, 14],
  ['Semințe de chia', 486, 17, 42, 31, 34, 1],
  ['Ulei de măsline', 884, 0, 0, 100, 0, 0],
  ['Avocado', 160, 2, 8.5, 14.7, 6.7, 15],
  ['Ciocolată neagră 70%', 598, 7.8, 46, 43, 11, 23],
  ['Cozonac', 360, 7, 55, 12, 1.5, 72],
  ['Biscuiți', 480, 6, 68, 20, 2, 70],
  ['Miere', 304, 0.3, 82, 0, 0.2, 58],
  ['Suc de portocale', 45, 0.7, 10.4, 0.2, 0.2, 50],
  ['Ciorbă de legume', 35, 1.2, 6, 0.8, 1.2, 40],
  ['Sarmale', 150, 8, 10, 9, 1.5, 55],
  ['Pizza', 266, 11, 33, 10, 2.3, 60],
];

export const FOODS = RAW.map(([n, k, p, c, f, fi, gi]) => ({ n, k, p, c, f, fi, gi }));

export const findFood = (name) => FOODS.find((x) => x.n === name);

/** Caută alimente după text, fără diacritice și fără majuscule. */
export function searchFoods(query, limit = 6) {
  const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const q = norm(query.trim());
  if (!q) return [];
  return FOODS.filter((f) => norm(f.n).includes(q)).slice(0, limit);
}

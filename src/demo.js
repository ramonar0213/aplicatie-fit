// Date de exemplu: clienți inventați pentru panoul antrenoarei și un set demo pentru propriul jurnal.
import { today, shift } from './dates.js';

export const DEMO_CLIENTS = [
  { name: 'Andreea M.', goal: 'Slăbire', w: [81.2, 79.0], weeks: 6, adh: 86, last: 'azi', alerts: [],
    meals: [
      { k: 'a1', type: 'Prânz', items: [{ n: 'Linte fiartă', g: 200 }, { n: 'Salată verde', g: 100 }, { n: 'Ulei de măsline', g: 10 }] },
      { k: 'a2', type: 'Gustări', items: [{ n: 'Măr', g: 150 }, { n: 'Migdale', g: 20 }] },
    ] },
  { name: 'Mihai P.', goal: 'Creștere în masă', w: [70.5, 72.1], weeks: 8, adh: 71, last: 'ieri', alerts: ['3 antrenamente sărite'],
    meals: [{ k: 'b1', type: 'Mic dejun', items: [{ n: 'Pâine albă', g: 120 }, { n: 'Suc de portocale', g: 300 }] }] },
  { name: 'Ioana D.', goal: 'Slăbire', w: [68.0, 67.9], weeks: 5, adh: 42, last: 'acum 3 zile', alerts: ['Fără jurnal de 3 zile', 'Greutate pe loc 3 săpt.'], meals: [] },
  { name: 'Cristina L.', goal: 'Menținere', w: [59.0, 59.2], weeks: 12, adh: 93, last: 'azi', alerts: [],
    meals: [{ k: 'd1', type: 'Cină', items: [{ n: 'Somon', g: 150 }, { n: 'Broccoli', g: 200 }, { n: 'Cartof dulce copt', g: 150 }] }] },
];

const DAY = [
  ['mic-dejun', [{ n: 'Fulgi de ovăz', g: 40 }, { n: 'Iaurt grecesc 2%', g: 150 }, { n: 'Afine', g: 80 }, { n: 'Nuci', g: 15 }]],
  ['pranz', [{ n: 'Piept de pui', g: 150 }, { n: 'Orez alb fiert', g: 200 }, { n: 'Salată verde', g: 80 }]],
  ['cina', [{ n: 'Somon', g: 120 }, { n: 'Broccoli', g: 200 }, { n: 'Cartof dulce copt', g: 120 }]],
  ['gustari', [{ n: 'Măr', g: 150 }, { n: 'Migdale', g: 20 }]],
];

/** O lună de date demo: mese în ultimele 4 zile, cântăriri săptămânale, un antrenament. */
export function demoDocs() {
  const t = today();
  const o = { profile: { k: 'profile', sex: 'f', age: 30, h: 165, w: 72.4, act: 1.375, goal: 'slabire' } };
  for (let back = 0; back < 4; back++) {
    const d = shift(t, -back);
    for (const [s, items] of DAY) {
      if (back === 0 && s !== 'mic-dejun' && s !== 'pranz') continue; // azi: doar mic dejun și prânz
      const k = `meal-${d}-${s}`;
      o[k] = { k, d, s, items: items.map((x) => ({ ...x })) };
    }
  }
  o[`meal-${t}-pranz`].fb = 'Bine cu proteina! Data viitoare pune jumătate de orez și dublează salata.';
  o['ex-1'] = { k: 'ex-1', d: t, ts: 1, n: 'Mers alert', min: 40, kcal: 208 };
  [75.4, 74.9, 74.6, 73.9, 73.5, 72.8, 72.4].forEach((kg, i) => {
    const d = shift(t, (i - 6) * 7);
    o['w-' + d] = { k: 'w-' + d, d, kg };
  });
  return o;
}

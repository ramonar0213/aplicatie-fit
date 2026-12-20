// Logica de nutriție, fără nicio legătură cu interfața: ușor de testat unitar.
import { findFood } from './foods.js';

export const ACTIVITY = { sedentar: 1.2, usor: 1.375, moderat: 1.55, foarte: 1.725 };
export const GOALS = { slabire: 'Slăbire', mentinere: 'Menținere', masa: 'Creștere în masă' };

/** Metabolism bazal, formula Mifflin-St Jeor. */
export function bmr({ sex, w, h, age }) {
  return 10 * w + 6.25 * h - 5 * age + (sex === 'm' ? 5 : -161);
}

/** Necesarul zilnic total (TDEE) = BMR × factorul de activitate. */
export function tdee(profile) {
  return Math.round(bmr(profile) * profile.act);
}

/** Ținte zilnice: kcal, proteine, carbohidrați, grăsimi, fibre (g) și apă (pahare de 250 ml). */
export function targets(profile) {
  const total = bmr(profile) * profile.act;
  const factor = profile.goal === 'slabire' ? 0.82 : profile.goal === 'masa' ? 1.12 : 1;
  let k = Math.round(total * factor);
  // Prag de siguranță: nu coborâm sub 1200 kcal (femei) / 1500 kcal (bărbați) fără aprobarea antrenoarei.
  const floor = profile.sex === 'm' ? 1500 : 1200;
  k = Math.max(k, floor);
  const p = Math.round(profile.w * (profile.goal === 'mentinere' ? 1.6 : 1.9));
  const f = Math.round((k * 0.28) / 9);
  const c = Math.max(0, Math.round((k - p * 4 - f * 9) / 4));
  const water = Math.max(6, Math.round((profile.w * 33) / 250));
  return { k, p, c, f, fi: 30, water };
}

/** Însumează valorile nutriționale ale unei mese. items = [{ n: numele alimentului, g: grame }]. */
export function totals(items = []) {
  const t = { k: 0, p: 0, c: 0, f: 0, fi: 0, gl: 0 };
  for (const it of items) {
    if (it.quick) {
      // Adăugare rapidă: valorile vin direct, fără aliment din bază și fără încărcătură glicemică.
      t.k += Number(it.k) || 0;
      t.p += Number(it.p) || 0;
      t.c += Number(it.c) || 0;
      t.f += Number(it.f) || 0;
      continue;
    }
    const x = findFood(it.n);
    if (!x) continue;
    const m = (Number(it.g) || 0) / 100;
    t.k += x.k * m;
    t.p += x.p * m;
    t.c += x.c * m;
    t.f += x.f * m;
    t.fi += x.fi * m;
    // Încărcătura glicemică: IG × carbohidrați disponibili (carbohidrați − fibre) / 100
    t.gl += (x.gi * Math.max(0, x.c - x.fi) * m) / 100;
  }
  return t;
}

export const GLYC_LABEL = { g: 'Verde', y: 'Galben', r: 'Roșu' };

/**
 * Semaforul glicemic al mesei.
 * GL ≤ 10 verde, 11–19 galben, ≥ 20 roșu. Dacă masa are ≥ 20 g proteine și ≥ 6 g fibre,
 * coboară cu o treaptă, pentru că proteina și fibrele încetinesc absorbția.
 */
export function glycemic(items) {
  const t = totals(items);
  const gl = Math.round(t.gl);
  let lvl = gl <= 10 ? 'g' : gl < 20 ? 'y' : 'r';
  if (lvl !== 'g' && t.p >= 20 && t.fi >= 6) lvl = lvl === 'r' ? 'y' : 'g';
  const tip =
    lvl === 'g' ? 'Masă echilibrată, glicemie stabilă.'
    : t.p < 15 ? 'Adaugă o proteină (ou, brânză, pui) ca să încetinești absorbția.'
    : t.fi < 5 ? 'Adaugă legume sau leguminoase pentru fibre și mănâncă-le primele.'
    : 'Înlocuiește carbohidrații rafinați cu variante integrale sau micșorează porția.';
  return { lvl, gl, tip, t };
}

/** Calorii arse la efort: MET × kg × ore. */
export function exerciseKcal(met, kg, minutes) {
  return Math.round((met * kg * minutes) / 60);
}

export const EXERCISES = [
  { n: 'Mers alert', met: 4.3 },
  { n: 'Alergare ușoară', met: 8 },
  { n: 'Ciclism moderat', met: 6.8 },
  { n: 'Antrenament de forță', met: 5 },
  { n: 'HIIT', met: 8 },
  { n: 'Înot', met: 6 },
  { n: 'Yoga / Pilates', met: 3 },
  { n: 'Dans / Aerobic', met: 6.5 },
];

/**
 * Proiecția greutății: dacă fiecare zi ar arăta ca aceasta, cât ar cântări peste `days` zile.
 * 7700 kcal ≈ 1 kg de țesut adipos.
 */
export function projectWeight(currentKg, eaten, burned, tdeeKcal, days = 35) {
  const daily = eaten - burned - tdeeKcal;
  return Math.round((currentKg + (daily * days) / 7700) * 10) / 10;
}

/** Zile consecutive cu jurnal, numărate înapoi de azi (sau de ieri, dacă azi e încă gol). */
export function streak(daysWithLog, todayIso, shiftFn) {
  const set = new Set(daysWithLog);
  let d = set.has(todayIso) ? todayIso : shiftFn(todayIso, -1);
  let n = 0;
  while (set.has(d)) {
    n++;
    d = shiftFn(d, -1);
  }
  return n;
}

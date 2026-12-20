import { describe, it, expect } from 'vitest';
import { bmr, targets, totals, glycemic, exerciseKcal, tdee, projectWeight, streak } from '../../src/nutrition.js';
import { shift } from '../../src/dates.js';

const ramona = { sex: 'f', age: 30, h: 165, w: 70, act: 1.375, goal: 'slabire' };

describe('bmr (Mifflin-St Jeor)', () => {
  it('calculează corect pentru o femeie', () => {
    // 10*70 + 6.25*165 - 5*30 - 161 = 1420.25
    expect(bmr(ramona)).toBeCloseTo(1420.25, 2);
  });

  it('adaugă +5 pentru bărbați în loc de −161', () => {
    expect(bmr({ ...ramona, sex: 'm' }) - bmr(ramona)).toBe(166);
  });
});

describe('targets', () => {
  it('scade ~18% din TDEE pentru slăbire', () => {
    const tdee = 1420.25 * 1.375;
    expect(targets(ramona).k).toBe(Math.round(tdee * 0.82));
  });

  it('păstrează TDEE la menținere și adaugă ~12% la creștere în masă', () => {
    const tdee = 1420.25 * 1.375;
    expect(targets({ ...ramona, goal: 'mentinere' }).k).toBe(Math.round(tdee));
    expect(targets({ ...ramona, goal: 'masa' }).k).toBe(Math.round(tdee * 1.12));
  });

  it('nu coboară sub pragul de siguranță (1200 kcal femei, 1500 kcal bărbați)', () => {
    const mic = { sex: 'f', age: 70, h: 145, w: 40, act: 1.2, goal: 'slabire' };
    expect(targets(mic).k).toBe(1200);
    expect(targets({ ...mic, sex: 'm' }).k).toBe(1500);
  });

  it('cere 1,9 g proteine/kg la slăbire și 1,6 g/kg la menținere', () => {
    expect(targets(ramona).p).toBe(133);
    expect(targets({ ...ramona, goal: 'mentinere' }).p).toBe(112);
  });

  it('macro-urile adună aproximativ caloriile țintă', () => {
    const t = targets(ramona);
    expect(Math.abs(t.p * 4 + t.c * 4 + t.f * 9 - t.k)).toBeLessThan(10);
  });

  it('recomandă minimum 6 pahare de apă', () => {
    expect(targets({ ...ramona, w: 40 }).water).toBe(6);
    expect(targets(ramona).water).toBe(9); // 70 kg × 33 ml = 2310 ml ≈ 9 pahare
  });
});

describe('totals', () => {
  it('scalează valorile după gramaj', () => {
    const t = totals([{ n: 'Piept de pui', g: 200 }]);
    expect(t.k).toBeCloseTo(330);
    expect(t.p).toBeCloseTo(62);
  });

  it('ignoră alimentele necunoscute și gramajele invalide', () => {
    const t = totals([{ n: 'Nu există', g: 100 }, { n: 'Măr', g: 'abc' }]);
    expect(t.k).toBe(0);
  });

  it('returnează zero pentru o masă goală', () => {
    expect(totals([]).k).toBe(0);
    expect(totals().k).toBe(0);
  });
});

describe('glycemic (semaforul mesei)', () => {
  it('marchează verde o masă fără carbohidrați', () => {
    expect(glycemic([{ n: 'Ou fiert', g: 150 }]).lvl).toBe('g');
  });

  it('marchează roșu carbohidrații rafinați fără proteină', () => {
    const r = glycemic([{ n: 'Pâine albă', g: 120 }, { n: 'Suc de portocale', g: 300 }]);
    expect(r.lvl).toBe('r');
    expect(r.gl).toBeGreaterThanOrEqual(20);
    expect(r.tip).toMatch(/proteină/);
  });

  it('coboară o treaptă când masa are ≥ 20 g proteine și ≥ 6 g fibre', () => {
    // Ovăz + iaurt grecesc + afine + nuci: GL ≈ 18 (galben), dar proteine 25 g și fibre 7 g → verde
    const r = glycemic([
      { n: 'Fulgi de ovăz', g: 40 }, { n: 'Iaurt grecesc 2%', g: 150 }, { n: 'Afine', g: 80 }, { n: 'Nuci', g: 15 },
    ]);
    expect(r.gl).toBeGreaterThan(10);
    expect(r.lvl).toBe('g');
  });

  it('respectă pragurile GL: 10 verde, 11–19 galben, 20 roșu', () => {
    // Măr: IG 36, carbohidrați disponibili 11,6 g/100 g → GL ≈ 4,18 la 100 g
    const gl = (g) => glycemic([{ n: 'Măr', g }]);
    expect(gl(239).gl).toBe(10);
    expect(gl(239).lvl).toBe('g');
    expect(gl(264).gl).toBe(11);
    expect(gl(264).lvl).toBe('y');
    expect(gl(478).gl).toBe(20);
    expect(gl(478).lvl).toBe('r');
  });

  it('sugerează fibre când proteina e suficientă dar fibrele lipsesc', () => {
    const r = glycemic([{ n: 'Piept de pui', g: 150 }, { n: 'Orez alb fiert', g: 200 }]);
    expect(r.lvl).toBe('r');
    expect(r.tip).toMatch(/legume/);
  });
});

describe('adăugare rapidă', () => {
  it('adună valorile introduse manual, fără încărcătură glicemică', () => {
    const t = totals([{ quick: true, n: 'Prăjitură', k: 350, p: 5, c: 40, f: 18 }, { n: 'Piept de pui', g: 100 }]);
    expect(t.k).toBeCloseTo(515);
    expect(t.p).toBeCloseTo(36);
    expect(t.gl).toBe(0);
  });

  it('tratează valorile lipsă ca zero', () => {
    expect(totals([{ quick: true, n: 'X', k: 100 }]).p).toBe(0);
  });
});

describe('exerciseKcal', () => {
  it('calculează MET × kg × ore', () => {
    expect(exerciseKcal(4.3, 70, 60)).toBe(301);
    expect(exerciseKcal(8, 60, 30)).toBe(240);
  });
});

describe('tdee', () => {
  it('este BMR × factorul de activitate', () => {
    expect(tdee(ramona)).toBe(Math.round(1420.25 * 1.375));
  });
});

describe('projectWeight', () => {
  it('un deficit de 500 kcal/zi scade ~2,3 kg în 5 săptămâni', () => {
    expect(projectWeight(70, 1500, 0, 2000)).toBe(67.7);
  });

  it('exercițiile reduc aportul net', () => {
    expect(projectWeight(70, 2000, 500, 2000)).toBe(67.7);
  });

  it('la echilibru greutatea rămâne aceeași', () => {
    expect(projectWeight(70, 2000, 0, 2000)).toBe(70);
  });
});

describe('streak', () => {
  const t = '2026-12-20';
  it('numără zilele consecutive până azi', () => {
    expect(streak(['2026-12-20', '2026-12-19', '2026-12-18', '2026-12-15'], t, shift)).toBe(3);
  });

  it('dacă azi e gol, pornește de ieri', () => {
    expect(streak(['2026-12-19', '2026-12-18'], t, shift)).toBe(2);
  });

  it('e zero fără jurnal recent', () => {
    expect(streak(['2026-12-10'], t, shift)).toBe(0);
  });
});

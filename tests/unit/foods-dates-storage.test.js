import { describe, it, expect, vi } from 'vitest';
import { FOODS, searchFoods } from '../../src/foods.js';
import { shift, daysBetween, iso, today } from '../../src/dates.js';
import { createLocalStore } from '../../src/storage.js';

describe('baza de alimente', () => {
  it('are nume unice', () => {
    const names = FOODS.map((f) => f.n);
    expect(new Set(names).size).toBe(names.length);
  });

  it('are valori plauzibile (macro ≤ 100 g, IG între 0 și 100, fibre ≤ carbohidrați)', () => {
    for (const f of FOODS) {
      expect(f.p + f.c + f.f, f.n).toBeLessThanOrEqual(101);
      expect(f.gi, f.n).toBeGreaterThanOrEqual(0);
      expect(f.gi, f.n).toBeLessThanOrEqual(100);
      expect(f.fi, f.n).toBeLessThanOrEqual(f.c);
    }
  });

  it('caloriile se potrivesc cu macro-urile (±20%)', () => {
    // Fibrele dau ~2 kcal/g, restul carbohidraților 4 kcal/g.
    for (const f of FOODS) {
      const calc = f.p * 4 + (f.c - f.fi) * 4 + f.fi * 2 + f.f * 9;
      expect(Math.abs(calc - f.k) / f.k, f.n).toBeLessThan(0.2);
    }
  });

  it('căutarea ignoră diacriticele și majusculele', () => {
    expect(searchFoods('paine').map((f) => f.n)).toContain('Pâine albă');
    expect(searchFoods('BRÂNZĂ').map((f) => f.n)).toContain('Brânză de vaci');
  });

  it('căutarea goală nu întoarce nimic și respectă limita', () => {
    expect(searchFoods('   ')).toEqual([]);
    expect(searchFoods('e', 3)).toHaveLength(3);
  });
});

describe('date calendaristice', () => {
  it('trece corect peste lună și an', () => {
    expect(shift('2026-12-31', 1)).toBe('2027-01-01');
    expect(shift('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('numără zilele peste schimbarea orei de vară', () => {
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2);
  });

  it('today() întoarce data de azi în format AAAA-LL-ZZ', () => {
    expect(today()).toBe(iso(new Date()));
    expect(today()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('formatează data locală, nu UTC', () => {
    expect(iso(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });
});

describe('stocarea locală', () => {
  const fakeStorage = () => {
    const m = new Map();
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  };

  it('salvează, citește și șterge documente', () => {
    const s = createLocalStore(fakeStorage());
    s.put('meal-1', { d: '2026-12-20' });
    expect(s.get('meal-1')).toEqual({ d: '2026-12-20', k: 'meal-1' });
    s.remove('meal-1');
    expect(s.get('meal-1')).toBeUndefined();
  });

  it('păstrează datele între sesiuni', () => {
    const backing = fakeStorage();
    createLocalStore(backing).put('profile', { w: 70 });
    expect(createLocalStore(backing).get('profile').w).toBe(70);
  });

  it('pornește gol dacă datele salvate sunt corupte', () => {
    const backing = fakeStorage();
    backing.setItem('aplicatie-fit:v1', '{nu e json');
    expect(createLocalStore(backing).all()).toEqual({});
  });

  it('anunță abonații la fiecare schimbare', () => {
    const s = createLocalStore(fakeStorage());
    const fn = vi.fn();
    s.subscribe(fn);
    s.put('a', {});
    s.remove('a');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('nu mai anunță după dezabonare', () => {
    const s = createLocalStore(fakeStorage());
    const fn = vi.fn();
    const off = s.subscribe(fn);
    off();
    s.put('a', {});
    expect(fn).not.toHaveBeenCalled();
  });

  it('nu cade dacă localStorage e plin', () => {
    const s = createLocalStore({ getItem: () => null, setItem: () => { throw new Error('QuotaExceeded'); } });
    expect(() => s.put('a', {})).not.toThrow();
  });
});

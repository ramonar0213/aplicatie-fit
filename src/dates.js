// Date calendaristice locale, în formatul AAAA-LL-ZZ (fără fus orar UTC).
export const iso = (d) =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

export const today = () => iso(new Date());

const parse = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const shift = (s, n) => {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};

export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);

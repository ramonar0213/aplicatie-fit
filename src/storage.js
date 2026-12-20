// Stratul de date. Acum salvează în localStorage; mai târziu aceeași interfață va vorbi cu Supabase.
// Fiecare înregistrare e un document cu cheie unică:
//   profile, meal-<id>, day-<AAAA-LL-ZZ>, w-<AAAA-LL-ZZ>, ci-<AAAA-LL-ZZ>
const KEY = 'aplicatie-fit:v1';

export function createLocalStore(storage = globalThis.localStorage) {
  let docs = {};
  try {
    docs = JSON.parse(storage?.getItem(KEY) || '{}') || {};
  } catch {
    docs = {};
  }
  const listeners = new Set();
  const persist = () => {
    try {
      storage?.setItem(KEY, JSON.stringify(docs));
    } catch {
      /* spațiu plin sau stocare indisponibilă */
    }
    listeners.forEach((fn) => fn(docs));
  };
  return {
    all: () => docs,
    get: (k) => docs[k],
    put(k, value) {
      docs = { ...docs, [k]: { ...value, k } };
      persist();
    },
    remove(k) {
      const { [k]: _, ...rest } = docs;
      docs = rest;
      persist();
    },
    replaceAll(next) {
      docs = { ...next };
      persist();
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

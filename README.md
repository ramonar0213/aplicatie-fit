# Jurnal fit

Aplicație web de nutriție și fitness: jurnal alimentar pe mese, cu căutare, porții și semafor glicemic, exerciții, apă, progres, mascota Kiwi și un panou pentru antrenoare.

Stadiu: **versiune personală (v0.2)**. Datele se salvează în browser (`localStorage`). Conturile pentru clienți și serverul vin în etapa următoare (vezi [docs/ARHITECTURA.md](docs/ARHITECTURA.md)).

## Adresa aplicației

**https://ramonar0213.github.io/aplicatie-fit/**

Se publică automat după fiecare push pe `main`, doar dacă toate testele trec (jobul „Publicare pe GitHub Pages” din workflow).

## Pornire locală

Ai nevoie de [Node.js 22](https://nodejs.org/).

```bash
npm install
npm run dev          # deschide http://localhost:5173
```

## Teste

| Comandă | Ce rulează |
| --- | --- |
| `npm run test:unit` | Teste unitare (Vitest): calcul calorii, semafor glicemic, baza de alimente, date, stocare |
| `npm run test:coverage` | Testele unitare plus raportul de acoperire a codului (prag minim 90% linii) |
| `npx playwright install` | O singură dată: descarcă browserele pentru testele end-to-end |
| `npm run test:e2e` | Teste end-to-end (Playwright) pe Chrome desktop, Android (Pixel 7) și iPhone 14 |
| `npm run test:smoke` | Doar testele marcate `@smoke`, pentru o verificare rapidă |
| `npm run test:e2e:ui` | Playwright în modul interactiv, cu pași vizuali și time-travel |
| `npm test` | Toate testele |

Pe Windows, dacă nu vrei să descarci browserele Playwright, poți folosi Chrome-ul instalat: `set PW_CHANNEL=chrome` înainte de `npm run test:e2e` (PowerShell: `$env:PW_CHANNEL="chrome"`).

### Rulare automată pe GitHub

Workflow-ul [`.github/workflows/teste.yml`](.github/workflows/teste.yml) rulează toate testele:

- la fiecare `push` pe `main` și la fiecare pull request;
- **zilnic la 06:00** (ora României, iarna) ca regresie programată;
- manual, din tabul **Actions → Teste și publicare → Run workflow**.

Rapoartele (Playwright HTML, JUnit XML, acoperire cod) se descarcă din pagina fiecărei rulări, la secțiunea **Artifacts**. Dacă o rulare eșuează, GitHub îți trimite email.

## Structura proiectului

```
index.html              structura paginii
src/
  app.js                interfața: Azi, Jurnal, Antrenament, Progres, Profil, Antrenoare
  icons.js              iconițe și mascota Kiwi (SVG)
  nutrition.js          calcule: BMR, TDEE, ținte, totaluri, semafor glicemic, exerciții, proiecție, serie  ← logică pură, testată unitar
  foods.js              baza de alimente și căutarea
  dates.js              date calendaristice locale
  storage.js            stratul de date (localStorage acum, Supabase mai târziu)
  demo.js, workout.js   date de exemplu
  style.css
tests/
  unit/                 Vitest
  e2e/                  Playwright
docs/ARHITECTURA.md     noțiuni tehnice și planul de evoluție
```

# Arhitectura aplicației

Document pentru cine testează sau dezvoltă aplicația. Descrie cum e construită acum, de ce, și cum va evolua.

## Pe scurt

| Strat | Acum (v0.1, uz personal) | Următoarea etapă (clienți reali) |
| --- | --- | --- |
| Interfață | HTML + CSS + JavaScript simplu (module ES), fără framework | La fel, sau React dacă interfața crește mult |
| Build | [Vite](https://vite.dev/): server de dezvoltare și împachetare pentru producție | La fel |
| Date | `localStorage` în browser, prin `src/storage.js` | [Supabase](https://supabase.com/): PostgreSQL + autentificare + stocare poze, regiune UE |
| Găzduire | Local (`npm run dev`) | [Vercel](https://vercel.com/) sau [Netlify](https://www.netlify.com/), legat de GitHub |
| Instalare pe telefon | — | PWA: „Adaugă pe ecranul principal” din browser, fără App Store |
| Teste | Vitest (unitare) + Playwright (end-to-end) | La fel, plus teste de API și de reguli de acces |
| CI | GitHub Actions: la push, la PR, zilnic | Plus deploy automat după teste verzi |

## Cum circulă datele

1. Utilizatorul face o acțiune în interfață (de exemplu salvează o masă).
2. `app.js` apelează `store.put('meal-<id>', {...})`.
3. `storage.js` salvează documentul și anunță abonații (`subscribe`).
4. `app.js` redesenează ecranul curent din date (o singură sursă de adevăr).

Datele sunt documente cheie → valoare:

| Cheie | Conținut |
| --- | --- |
| `profile` | sex, vârstă, înălțime, greutate, factor de activitate, obiectiv |
| `meal-<AAAA-LL-ZZ>-<secțiune>` | o masă a zilei (`mic-dejun`, `pranz`, `cina`, `gustari`): alimente cu gramaj sau adăugări rapide, poză (data URL), feedback antrenoare |
| `ex-<timestamp>` | exercițiu: activitate, minute, calorii arse (MET × kg × ore) |
| `day-<AAAA-LL-ZZ>` | pahare de apă, seriile bifate |
| `w-<AAAA-LL-ZZ>` | greutate și circumferințe |
| `ci-<AAAA-LL-ZZ>` | check-in: energie, somn, foame, stres, text |

Toate sunt salvate sub cheia `aplicatie-fit:v1` din `localStorage`. Le poți inspecta în DevTools → Application → Local Storage.

**De ce un strat de stocare separat:** când trecem la Supabase, se schimbă doar `storage.js`; interfața și testele end-to-end rămân aceleași. E un bun test de regresie pentru migrare.

## Logica de nutriție (`src/nutrition.js`)

- **BMR**, formula Mifflin-St Jeor: `10·kg + 6,25·cm − 5·ani + (5 bărbați / −161 femei)`.
- **TDEE** = BMR × factor de activitate (1,2 … 1,725).
- **Ținta de calorii**: −18% la slăbire, +12% la creștere în masă; niciodată sub 1200 kcal (femei) / 1500 kcal (bărbați).
- **Proteine**: 1,9 g/kg (slăbire, masă), 1,6 g/kg (menținere). **Grăsimi**: 28% din calorii. **Carbohidrați**: restul.
- **Încărcătura glicemică** pe aliment: `IG × (carbohidrați − fibre) × grame / 10 000`, însumată pe masă.
- **Semafor**: GL ≤ 10 verde, 11–19 galben, ≥ 20 roșu; coboară o treaptă dacă masa are ≥ 20 g proteine și ≥ 6 g fibre.

Toate regulile au teste unitare în `tests/unit/nutrition.test.js`, inclusiv valorile de la granițe (GL exact 10, 11, 20).

## Ecrane și tipare de UX

Interfața urmează tipare consacrate în aplicațiile de jurnal alimentar, cu design și conținut proprii:

| Ecran | Ce face |
| --- | --- |
| Azi | Ecuația caloriilor (obiectiv − mâncare + exerciții = rămase), inele pentru macro-uri și fibre, apă, seria de zile consecutive, mascota Kiwi care comentează ziua |
| Jurnal | Mesele zilei pe secțiuni, fiecare cu alimente, poză, semafor glicemic și feedback; exerciții; totalul zilei; „Încheie ziua” cu proiecția greutății peste 5 săptămâni |
| Adaugă aliment | Trei moduri: Recente (după frecvență, cu ultimul gramaj), Caută (fără diacritice), Rapid (calorii introduse manual); porții rapide 50–250 g |
| Antrenament | Programul zilei cu bifare pe serii; check-in |
| Progres | Schimbarea de greutate, seria, media caloriilor, procentul de mese verzi, grafic greutate, bare pe 7 zile, măsurători |
| Antrenoare | Lista clienților cu alerte, jurnalul fiecăruia, feedback pe mese |

Rutele sunt în hash (`#azi`, `#jurnal` …), ca aplicația să funcționeze pe GitHub Pages fără configurare de server.

## Strategia de testare

| Nivel | Unealtă | Ce acoperă | Când rulează |
| --- | --- | --- | --- |
| Unitar | Vitest | Calcule, căutare, date, stocare, cazuri limită (date corupte, stocare plină) | La fiecare push + zilnic |
| End-to-end | Playwright | Fluxuri complete: adaugă masă, semafor, apă, persistență după reload, navigare pe zile, profil, progres, panou antrenoare, feedback client ↔ antrenoare | La fiecare push + zilnic |
| Compatibilitate | Playwright projects | Chrome desktop, Android (Pixel 7, Chromium), iPhone 14 (WebKit) | La fel |
| Navigare | Playwright | Meniul lateral pe desktop, meniul de jos pe telefon, pagina curentă marcată | La fel |
| Securitate de bază | Playwright | Textul introdus nu se execută ca HTML (XSS) | La fel |
| Layout mobil | Playwright | Fără scroll orizontal la 360 px | La fel |

Selectori: testele folosesc roluri și etichete accesibile (`getByRole`, `getByLabel`) și, unde nu există, `data-testid`. Un test care nu găsește un buton după rol semnalează și o problemă de accesibilitate.

Testele end-to-end rulează pe build-ul de producție (`vite build` + `vite preview`), nu pe serverul de dezvoltare.

## Etapa următoare: clienți reali

1. **Supabase**: tabele `profiles`, `meals`, `days`, `measurements`, `checkins`, `coach_clients`; autentificare cu email; poze în Storage.
2. **Row Level Security (RLS)**: fiecare client își vede doar datele lui; antrenoarea vede doar clienții legați de ea. Reguli testate automat (un client nu poate citi datele altui client).
3. **Deploy**: Vercel conectat la repository; fiecare PR primește un URL de preview pe care rulează testele end-to-end.
4. **PWA**: manifest și service worker, ca aplicația să se instaleze pe telefon și să meargă offline.
5. **GDPR**: consimțământ explicit, export și ștergere date, server în UE.

## Limitări cunoscute (v0.1)

- Datele stau doar în browserul în care au fost introduse; nu se sincronizează între telefon și laptop.
- Pozele sunt micșorate la 480 px și salvate în `localStorage` (limită de ~5 MB per site).
- Clienții din panoul antrenoarei sunt inventați, cu excepția rândului „Tu”.
- Valorile nutriționale și indicii glicemici sunt aproximativi.

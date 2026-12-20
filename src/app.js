// Interfața aplicației web. Rute: #azi, #jurnal, #antrenament, #progres, #profil, #antrenor.
import { searchFoods, findFood } from './foods.js';
import {
  targets, totals, glycemic, GLYC_LABEL, GOALS, tdee, exerciseKcal, EXERCISES, projectWeight, streak,
} from './nutrition.js';
import { today, shift, daysBetween } from './dates.js';
import { createLocalStore } from './storage.js';
import { DEMO_CLIENTS, demoDocs } from './demo.js';
import { WORKOUT } from './workout.js';
import { ICONS, kiwi } from './icons.js';

const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const r0 = (n) => Math.round(n);

const store = createLocalStore();
const DEF_PROFILE = { sex: 'f', age: 30, h: 165, w: 70, act: 1.375, goal: 'slabire' };
export const SECTIONS = [['mic-dejun', 'Mic dejun'], ['pranz', 'Prânz'], ['cina', 'Cină'], ['gustari', 'Gustări']];
const SECTION_NAME = Object.fromEntries(SECTIONS);

// ---------- selectori peste date ----------
const profile = () => ({ ...DEF_PROFILE, ...(store.get('profile') || {}) });
const docs = () => Object.values(store.all());
// O masă = secțiunea unei zile: cheia meal-<data>-<secțiune>
const mealKey = (d, s) => `meal-${d}-${s}`;
const meal = (d, s) => store.get(mealKey(d, s));
const mealsOn = (d) => SECTIONS.map(([s]) => meal(d, s)).filter((m) => m && (m.items?.length || m.img));
const exercisesOn = (d) => docs().filter((x) => x.k.startsWith('ex-') && x.d === d).sort((a, b) => a.ts - b.ts);
const dayDoc = (d) => store.get('day-' + d) || { water: 0, sets: {} };
const weights = () => docs().filter((x) => x.k.startsWith('w-')).sort((a, b) => (a.d < b.d ? -1 : 1));
const loggedDays = () => [...new Set(docs().filter((x) => x.k.startsWith('meal-') && x.items?.length).map((x) => x.d))];
const imgSrc = (v) => (typeof v === 'string' && v.startsWith('data:image/') ? v : '');

function dayStats(d) {
  const t = totals(mealsOn(d).flatMap((m) => m.items || []));
  const burned = exercisesOn(d).reduce((a, e) => a + e.kcal, 0);
  return { ...t, burned };
}

/** Alimentele folosite recent, ordonate după frecvență (ultimele 30 de zile). */
function recentFoods() {
  const since = shift(today(), -30);
  const count = new Map();
  for (const m of docs()) {
    if (!m.k.startsWith('meal-') || m.d < since) continue;
    for (const it of m.items || []) {
      if (it.quick || !findFood(it.n)) continue;
      const c = count.get(it.n) || { n: it.n, times: 0, g: it.g };
      c.times++;
      c.g = it.g;
      count.set(it.n, c);
    }
  }
  return [...count.values()].sort((a, b) => b.times - a.times).slice(0, 12);
}

// ---------- stare de interfață ----------
let cur = today();
const ROUTES = [
  ['azi', 'Azi', 'home'], ['jurnal', 'Jurnal', 'book'], ['antrenament', 'Antrenament', 'dumbbell'],
  ['progres', 'Progres', 'chart'], ['profil', 'Profil', 'user'], ['antrenor', 'Antrenoare', 'users'],
];
const route = () => {
  const h = location.hash.slice(1);
  return ROUTES.some(([k]) => k === h) ? h : 'azi';
};

function toast(text) {
  const t = $('toast');
  t.textContent = text;
  t.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('on'), 2200);
}

function dayNav() {
  const [y, m, d] = cur.split('-').map(Number);
  const label = cur === today() ? 'Azi' : cur === shift(today(), -1) ? 'Ieri'
    : new Date(y, m - 1, d).toLocaleDateString('ro-RO', { weekday: 'short', day: 'numeric', month: 'short' });
  return `<div class="daynav"><button class="x" data-day="-1" aria-label="Ziua anterioară">‹</button>
  <span data-testid="day-title">${label}</span>
  <button class="x" data-day="1" aria-label="Ziua următoare" ${cur >= today() ? 'disabled' : ''}>›</button></div>`;
}

function ring(value, max, color, label, unit = 'g') {
  const C = 2 * Math.PI * 40, pct = Math.min(1, max ? value / max : 0);
  return `<div class="mring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" fill="none" stroke="var(--line)" stroke-width="10"/>
  <circle cx="50" cy="50" r="40" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}"/></svg>
  <b>${r0(value)}<span class="mute" style="font:500 13px Inter"> / ${max}${unit}</span></b>${label}</div>`;
}

/** Ce spune mascota, după cum arată ziua. */
function palMood(st, T, n) {
  const meals = mealsOn(cur);
  const reds = meals.filter((m) => m.items?.length && glycemic(m.items).lvl === 'r').length;
  if (!meals.length) return ['calm', 'Hai să începem ziua!', 'Notează primul fel de mâncare și îți spun cum stai.'];
  if (reds >= 2) return ['worried', 'Uf, montagne russe!', 'Două mese cu încărcătură glicemică mare. La următoarea pune legume și proteină în farfurie.'];
  if (st.k - st.burned > T.k * 1.1) return ['worried', 'Am trecut de țintă', 'Nu-i nimic, contează săptămâna. O plimbare de 20 de minute ajută și glicemia.'];
  if (st.p >= T.p * 0.8) return ['happy', 'Bravo, proteină din plin!', `Ai ${r0(st.p)} g din ${T.p} g. Mușchii îți mulțumesc.`];
  if (n >= 3) return ['happy', `${n} zile la rând!`, 'Consecvența bate perfecțiunea. Continuă tot așa.'];
  return ['calm', 'Merge bine', `Îți mai trebuie ${Math.max(0, T.p - r0(st.p))} g proteine azi.`];
}

// ---------- pagina Azi ----------
function pageAzi() {
  const p = profile(), T = targets(p), st = dayStats(cur), w = dayDoc(cur).water || 0;
  const left = T.k - r0(st.k) + r0(st.burned);
  const pct = Math.min(100, (st.k / (T.k + st.burned || 1)) * 100);
  const n = streak(loggedDays(), today(), shift);
  const [mood, title, text] = palMood(st, T, n);
  return `<div class="top"><h1>Bună!</h1>${dayNav()}</div>
  <div class="grid">
    <section class="card hero c8" aria-label="Calorii">
      <h2 style="color:#fff">Calorii rămase ${n ? `<span class="streak" data-testid="streak">${ICONS.flame} ${n} ${n === 1 ? 'zi' : 'zile'}</span>` : ''}</h2>
      <div class="eq">
        <div><b data-testid="goal-kcal">${T.k}</b><small>Obiectiv</small></div><i>−</i>
        <div><b data-testid="food-kcal">${r0(st.k)}</b><small>Mâncare</small></div><i>+</i>
        <div><b data-testid="ex-kcal">${r0(st.burned)}</b><small>Exerciții</small></div><i>=</i>
        <div class="rem"><b data-testid="kcal-left">${left}</b><small>Rămase</small></div>
      </div>
      <div class="calbar ${left < 0 ? 'over' : ''}"><s style="width:${pct}%"></s></div>
    </section>
    <section class="card c4" aria-label="Kiwi">
      <div class="pal">${kiwi(mood)}<div class="bubble" data-testid="pal"><b>${esc(title)}</b>${esc(text)}</div></div>
    </section>
    <section class="card c8"><h2>Macronutrienți</h2>
      <div class="rings">${ring(st.p, T.p, 'var(--prot)', 'Proteine')}${ring(st.c, T.c, 'var(--carb)', 'Carbohidrați')}${ring(st.f, T.f, 'var(--fat)', 'Grăsimi')}${ring(st.fi, T.fi, 'var(--fib)', 'Fibre')}</div>
    </section>
    <section class="card c4"><h2>Apă <small class="mute" style="font:500 15px Inter" data-testid="water-ml">${w * 250} / ${T.water * 250} ml</small></h2>
      <div class="water">${Array.from({ length: Math.max(T.water, w) }, (_, i) => `<button class="cup ${i < w ? 'on' : ''}" data-w="${i + 1}" aria-label="${(i + 1) * 250} ml"></button>`).join('')}</div>
      <p class="note" style="margin-top:8px">Atinge un pahar pentru 250 ml.</p>
    </section>
    <section class="card c12"><h2>Mesele zilei <a class="link" href="#jurnal">Deschide jurnalul →</a></h2>
      <div class="meals4">${SECTIONS.map(([s, name]) => {
        const m = meal(cur, s), g = m?.items?.length ? glycemic(m.items) : null;
        return `<div class="mini" data-testid="mini-${s}"><b>${name}</b><div class="sec-kcal">${g ? r0(g.t.k) : 0} kcal</div>
          ${g ? `<span class="dot ${g.lvl}">${GLYC_LABEL[g.lvl]}</span>` : `<button class="link" data-add="${s}">+ Adaugă</button>`}</div>`;
      }).join('')}</div>
    </section>
  </div>`;
}

// ---------- pagina Jurnal ----------
function sectionCard(s, name) {
  const m = meal(cur, s) || { items: [] };
  const items = m.items || [];
  const g = items.length ? glycemic(items) : null;
  const yesterday = meal(shift(cur, -1), s);
  return `<section class="card c12" data-section="${s}" data-testid="section-${s}">
    <div class="sec-head"><h2>${name}</h2><span class="sec-kcal" data-testid="section-kcal">${g ? r0(g.t.k) : 0} kcal</span></div>
    ${items.map((it, i) => {
      const t = totals([it]);
      const desc = it.quick ? 'adăugare rapidă' : `${esc(it.g)} g · P ${r0(t.p)} · C ${r0(t.c)} · G ${r0(t.f)}`;
      return `<div class="row" data-testid="food-row"><div><b>${esc(it.n)}</b><small>${desc}</small></div><span>${r0(t.k)} kcal</span>
      <button class="x" data-rm="${s}:${i}" aria-label="Șterge ${esc(it.n)}">×</button></div>`;
    }).join('')}
    ${imgSrc(m.img) ? `<img class="photo" src="${imgSrc(m.img)}" alt="Poza mesei: ${name}">` : ''}
    ${g ? `<div class="tip"><span class="dot ${g.lvl}" data-testid="glyc" data-level="${g.lvl}" title="Încărcătură glicemică ${g.gl}">${GLYC_LABEL[g.lvl]} · GL ${g.gl}</span> <span data-testid="meal-tip">${g.lvl !== 'g' ? g.tip : 'Glicemie stabilă.'}</span></div>` : ''}
    ${m.fb ? `<div class="fb" data-testid="meal-feedback"><b>Antrenoare:</b> ${esc(m.fb)}</div>` : ''}
    <div class="sec-foot">
      <button class="btn small" data-add="${s}">+ Adaugă aliment</button>
      <label class="link" style="display:inline-flex;align-items:center;cursor:pointer">${m.img ? 'Schimbă poza' : 'Adaugă poză'}<input type="file" accept="image/*" data-photo="${s}" hidden></label>
      ${!items.length && yesterday?.items?.length ? `<button class="link mute" data-copy="${s}">Copiază de ieri</button>` : ''}
    </div>
  </section>`;
}

function pageJurnal() {
  const p = profile(), T = targets(p), st = dayStats(cur);
  const ex = exercisesOn(cur);
  return `<div class="top"><h1>Jurnal</h1>${dayNav()}</div>
  <div class="grid">
    ${SECTIONS.map(([s, n]) => sectionCard(s, n)).join('')}
    <section class="card c12" data-testid="section-exercitii">
      <div class="sec-head"><h2>Exerciții</h2><span class="sec-kcal">${r0(st.burned)} kcal</span></div>
      ${ex.map((e) => `<div class="row" data-testid="exercise-row"><div><b>${esc(e.n)}</b><small>${esc(e.min)} min</small></div><span>−${esc(e.kcal)} kcal</span><button class="x" data-rmex="${esc(e.k)}" aria-label="Șterge ${esc(e.n)}">×</button></div>`).join('')}
      <div class="sec-foot"><button class="btn small" id="add-ex">+ Adaugă exercițiu</button></div>
    </section>
    <section class="card c12"><h2>Totalul zilei</h2>
      <div class="totals" data-testid="day-totals">
        <div><b>${r0(st.k)}</b><span>kcal / ${T.k}</span></div><div><b>${r0(st.p)}</b><span>proteine / ${T.p} g</span></div>
        <div><b>${r0(st.c)}</b><span>carbo / ${T.c} g</span></div><div><b>${r0(st.f)}</b><span>grăsimi / ${T.f} g</span></div>
        <div><b>${r0(st.fi)}</b><span>fibre / ${T.fi} g</span></div>
      </div>
      <div class="sec-foot"><button class="btn ghost" id="finish" ${st.k ? '' : 'disabled'}>Încheie ziua</button>
      <span id="projection" data-testid="projection" class="mute">${st.k ? '' : 'Adaugă mese ca să vezi proiecția.'}</span></div>
      <p class="note" hidden id="proj-note">Proiecție simplă: diferența față de necesarul tău de ${tdee(p)} kcal, la 7700 kcal/kg.</p>
    </section>
  </div>`;
}

// ---------- pagina Antrenament ----------
function pageAntrenament() {
  const sets = dayDoc(cur).sets || {};
  const done = Object.values(sets).filter(Boolean).length;
  const ci = store.get('ci-' + cur) || {};
  return `<div class="top"><h1>Antrenament</h1>${dayNav()}</div>
  <div class="grid">
    <section class="card c7"><h2>Full body A <small class="mute" style="font:500 15px Inter" data-testid="sets-done">${done} / ${WORKOUT.length * 3} serii</small></h2>
      <p class="note">Program de exemplu · 3 zile pe săptămână · 45 min.</p>
      ${WORKOUT.map(([n, r, c], i) => `<div class="ex"><b>${n}</b> <small class="mute">${r}</small><div class="note">${c}</div>
      <div class="sets">${[0, 1, 2].map((s) => `<label><input type="checkbox" data-set="${i}-${s}" ${sets[i + '-' + s] ? 'checked' : ''}> Seria ${s + 1}</label>`).join('')}</div></div>`).join('')}
    </section>
    <section class="card c5"><h2>Check-in</h2>
      <div class="grid2">${[['en', 'Energie'], ['sl', 'Somn'], ['hu', 'Foame'], ['st', 'Stres']].map(([id, l]) => `<label class="field"><span>${l} (1–5)</span><input id="ci-${id}" type="number" min="1" max="5" value="${esc(ci[id] || 3)}"></label>`).join('')}</div>
      <label class="field"><span>Cum a mers?</span><textarea id="ci-tx" rows="3">${esc(ci.tx || '')}</textarea></label>
      <button class="btn" id="ci-save">Salvează check-in</button>
    </section>
  </div>`;
}

// ---------- pagina Progres ----------
function pageProgres() {
  const ws = weights(), last = ws[ws.length - 1] || {}, p = profile(), T = targets(p);
  const lastC = [...ws].reverse().find((w) => w.talie) || {};
  const week = Array.from({ length: 7 }, (_, i) => shift(today(), i - 6));
  const kc = week.map((d) => dayStats(d).k);
  const max = Math.max(T.k * 1.2, ...kc);
  const logged = week.filter((d, i) => kc[i] > 0);
  const avg = logged.length ? r0(logged.reduce((a, d) => a + dayStats(d).k, 0) / logged.length) : 0;
  const greens = week.flatMap((d) => mealsOn(d)).filter((m) => m.items?.length);
  const greenPct = greens.length ? r0((greens.filter((m) => glycemic(m.items).lvl === 'g').length / greens.length) * 100) : 0;
  const head = ws.length >= 2 ? `${(last.kg - ws[0].kg).toFixed(1)} kg` : '—';
  return `<div class="top"><h1>Progres</h1></div>
  <div class="grid">
    <section class="card c12"><div class="stats">
      <div><b data-testid="weight-change">${head}</b><span>schimbare de greutate</span></div>
      <div><b>${streak(loggedDays(), today(), shift)}</b><span>zile la rând cu jurnal</span></div>
      <div><b>${avg || '—'}</b><span>kcal în medie, 7 zile</span></div>
      <div><b>${greens.length ? greenPct + '%' : '—'}</b><span>mese verzi, 7 zile</span></div>
    </div></section>
    <section class="card c7"><h2>Greutate</h2>${ws.length >= 2 ? '<svg class="chart" id="wchart" role="img" aria-label="Graficul greutății"></svg>' : '<p class="note">Notează greutatea măcar de două ori ca să vezi graficul.</p>'}</section>
    <section class="card c5"><h2>Calorii, ultimele 7 zile</h2>
      <div class="bars" data-testid="week-bars">${week.map((d, i) => `<div title="${r0(kc[i])} kcal"><s class="${kc[i] > T.k ? 'over' : ''}" style="height:${(kc[i] / max) * 100}%"></s>${new Date(...d.split('-').map((x, j) => (j === 1 ? x - 1 : +x))).toLocaleDateString('ro-RO', { weekday: 'narrow' })}</div>`).join('')}</div>
      <p class="note" style="margin-top:8px">Ținta ta: ${T.k} kcal. Roșu = peste țintă.</p></section>
    <section class="card c6"><h2>Măsurători de azi</h2>
      <div class="grid2"><label class="field"><span>Greutate (kg)</span><input id="nw" type="number" step="0.1" value="${esc(last.kg || p.w)}"></label>
      ${[['talie', 'Talie'], ['sold', 'Șold'], ['brat', 'Braț'], ['coapsa', 'Coapsă']].map(([k, n]) => `<label class="field"><span>${n} (cm)</span><input id="c-${k}" type="number" step="0.5" value="${esc(lastC[k] || '')}"></label>`).join('')}</div>
      <button class="btn" id="addw">Salvează</button></section>
    <section class="card c6"><h2>Istoric</h2>${ws.length ? [...ws].reverse().slice(0, 10).map((w) => `<div class="row" data-testid="weight-row"><div><b>${esc(w.kg)} kg</b><small>${esc(w.d)}${w.talie ? ` · talie ${esc(w.talie)} cm` : ''}</small></div><span></span><button class="x" data-delw="${esc(w.k)}" aria-label="Șterge cântărirea din ${esc(w.d)}">×</button></div>`).join('') : '<p class="note">Nicio cântărire încă.</p>'}</section>
  </div>`;
}

function drawChart() {
  const svg = $('wchart');
  if (!svg) return;
  const ws = weights();
  const d0 = ws[0].d;
  const pts = ws.map((w) => [daysBetween(d0, w.d), +w.kg]);
  const W = svg.clientWidth || 500, H = 200, p = 30;
  const ys = pts.map((q) => q[1]);
  const x1 = Math.max(...pts.map((q) => q[0])) || 1, y0 = Math.min(...ys) - 0.5, y1 = Math.max(...ys) + 0.5;
  const X = (x) => p + (x / x1) * (W - 2 * p), Y = (y) => 16 + ((y1 - y) / (y1 - y0)) * (H - 48);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML =
    `<polyline fill="none" stroke="var(--acc)" stroke-width="3" points="${pts.map((q) => X(q[0]) + ',' + Y(q[1])).join(' ')}"/>` +
    pts.map((q, i) => `<circle cx="${X(q[0])}" cy="${Y(q[1])}" r="4" fill="var(--acc)"/>${i === 0 || i === pts.length - 1 ? `<text x="${X(q[0])}" y="${Y(q[1]) - 10}" font-size="13" fill="currentColor" text-anchor="${i ? 'end' : 'start'}">${q[1]} kg</text>` : ''}`).join('') +
    `<text x="${p}" y="${H - 6}" font-size="12" fill="var(--mute)">${esc(d0)}</text><text x="${W - p}" y="${H - 6}" font-size="12" fill="var(--mute)" text-anchor="end">${esc(ws[ws.length - 1].d)}</text>`;
}

// ---------- pagina Profil ----------
function pageProfil() {
  const p = profile(), T = targets(p);
  const sel = (id, v, opts) => `<select id="${id}">${opts.map(([a, b]) => `<option value="${a}" ${String(v) === String(a) ? 'selected' : ''}>${b}</option>`).join('')}</select>`;
  return `<div class="top"><h1>Profil și ținte</h1></div>
  <div class="grid">
    <section class="card c6"><h2>Datele tale</h2>
      ${!store.get('profile') ? '<p class="fb">Completează-ți datele ca să-ți calculez caloriile și macro-urile.</p>' : ''}
      <div class="grid2">
        <label class="field"><span>Sex</span>${sel('p-sex', p.sex, [['f', 'Femeie'], ['m', 'Bărbat']])}</label>
        <label class="field"><span>Vârstă</span><input id="p-age" type="number" value="${esc(p.age)}"></label>
        <label class="field"><span>Înălțime (cm)</span><input id="p-h" type="number" value="${esc(p.h)}"></label>
        <label class="field"><span>Greutate (kg)</span><input id="p-w" type="number" step="0.1" value="${esc(p.w)}"></label></div>
      <label class="field"><span>Activitate</span>${sel('p-act', p.act, [[1.2, 'Sedentar'], [1.375, 'Ușor activ (1–3 antrenamente)'], [1.55, 'Moderat (3–5)'], [1.725, 'Foarte activ']])}</label>
      <label class="field"><span>Obiectiv</span>${sel('p-goal', p.goal, Object.entries(GOALS))}</label>
    </section>
    <section class="card c6"><h2>Țintele zilnice</h2>
      <div class="stats"><div><b data-testid="target-kcal">${T.k}</b><span>kcal / zi</span></div><div><b data-testid="target-p">${T.p} g</b><span>proteine</span></div><div><b>${T.c} g</b><span>carbohidrați</span></div><div><b>${T.f} g</b><span>grăsimi</span></div><div><b>${T.fi} g</b><span>fibre</span></div><div><b>${T.water * 250} ml</b><span>apă</span></div></div>
      <p class="note" style="margin-top:10px">Calcul Mifflin-St Jeor. Orientativ, nu înlocuiește sfatul medicului.</p>
      <h2 style="margin-top:20px">Date</h2>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost" id="demo">Încarcă date demo</button><button class="btn ghost" id="wipe">Șterge toate datele</button></div>
      <div id="confirm" hidden class="fb" style="margin-top:10px">Sigur ștergi tot? <button class="btn small" id="wipe-yes">Da, șterge</button> <button class="btn ghost small" id="wipe-no">Nu</button></div>
    </section>
  </div>`;
}

// ---------- pagina Antrenoare ----------
let selClient = 0;
function clients() {
  const ws = weights(), me = mealsOn(today()), p = profile();
  const reds = me.filter((m) => m.items?.length && glycemic(m.items).lvl === 'r').length;
  let logged = 0;
  for (let i = 0; i < 7; i++) if (mealsOn(shift(today(), -i)).length) logged++;
  const alerts = [];
  if (!me.length) alerts.push('Fără jurnal azi');
  if (reds >= 2) alerts.push(reds + ' mese roșii azi');
  const self = {
    name: 'Tu', goal: GOALS[p.goal], w: ws.length ? [ws[0].kg, ws[ws.length - 1].kg] : [p.w, p.w],
    weeks: ws.length > 1 ? Math.max(1, r0(daysBetween(ws[0].d, ws[ws.length - 1].d) / 7)) : 0,
    adh: r0((logged / 7) * 100), last: me.length ? 'azi' : '—', alerts,
    meals: me.map((m) => ({ ...m, type: SECTION_NAME[m.s] })), me: true,
  };
  return [self, ...DEMO_CLIENTS].sort((a, b) => b.alerts.length - a.alerts.length);
}

function coachMeal(m, demo) {
  const g = glycemic(m.items);
  return `<div class="row" style="grid-template-columns:minmax(0,1fr) auto" data-testid="meal"><div><b>${esc(m.type)}</b>
  <small>${(m.items || []).map((i) => esc(i.n) + (i.quick ? '' : ' ' + esc(i.g) + 'g')).join(', ')}</small>
  <small>${r0(g.t.k)} kcal · P ${r0(g.t.p)} · C ${r0(g.t.c)} · G ${r0(g.t.f)} · fibre ${r0(g.t.fi)} g</small>
  ${imgSrc(m.img) ? `<img class="photo" src="${imgSrc(m.img)}" alt="Poza mesei">` : ''}
  <div class="fbf"><input aria-label="Feedback pentru această masă" id="fb-${esc(m.k)}" value="${esc(m.fb || '')}" placeholder="Scrie un feedback…"><button class="btn small" data-fb="${esc(m.k)}" ${demo ? 'data-demo="1"' : ''}>Trimite</button></div></div>
  <span class="dot ${g.lvl}">${GLYC_LABEL[g.lvl]} · GL ${g.gl}</span></div>`;
}

function pageAntrenor() {
  const cs = clients();
  if (selClient >= cs.length) selClient = 0;
  const c = cs[selClient];
  const t = totals(c.meals.flatMap((m) => m.items || []));
  const ci = c.me ? store.get('ci-' + today()) : null;
  return `<div class="top"><h1>Panoul antrenoarei</h1></div>
  <p class="note" style="margin-bottom:12px">Clienți de exemplu, cu nume inventate. „Tu” folosește datele tale.</p>
  <div class="kpis"><div class="kpi"><b>${cs.length}</b><span>clienți activi</span></div><div class="kpi a"><b data-testid="kpi-alerts">${cs.filter((x) => x.alerts.length).length}</b><span>au nevoie de atenție</span></div><div class="kpi"><b>${r0(cs.reduce((a, x) => a + x.adh, 0) / cs.length)}%</b><span>aderență medie, 7 zile</span></div></div>
  <div class="grid">
    <div class="cl c4" id="clist">${cs.map((x, i) => {
      const d = (x.w[1] - x.w[0]).toFixed(1);
      return `<button data-c="${i}" data-testid="client" aria-current="${i === selClient}"><div class="t"><span>${esc(x.name)}</span><span>${d > 0 ? '+' : ''}${d} kg</span></div><small>${esc(x.goal)} · săpt. ${x.weeks} · ultima activitate: ${esc(x.last)}</small><div>${x.alerts.map((a) => `<span class="alert">${esc(a)}</span>`).join('')}</div><div class="adh" title="Aderență ${x.adh}%"><s style="width:${x.adh}%"></s></div></button>`;
    }).join('')}</div>
    <section class="card c8" id="cdet"><h2 data-testid="client-name">${esc(c.name)}</h2>
      <p class="note">${esc(c.goal)} · ${esc(c.w[0])} → ${esc(c.w[1])} kg${c.weeks ? ` în ${c.weeks} săptămâni` : ''}</p>
      <div class="stats" style="margin:14px 0"><div><b>${c.adh}%</b><span>zile cu jurnal, 7 zile</span></div><div><b>${r0(t.k)}</b><span>kcal azi</span></div><div><b>${r0(t.p)} g</b><span>proteine azi</span></div><div><b>${r0(t.fi)} g</b><span>fibre azi</span></div></div>
      ${ci ? `<div class="fb" style="margin-bottom:10px"><b>Check-in:</b> energie ${esc(ci.en)}/5, somn ${esc(ci.sl)}/5, foame ${esc(ci.hu)}/5, stres ${esc(ci.st)}/5. ${esc(ci.tx)}</div>` : ''}
      <h2 style="font-size:18px">Jurnal azi</h2>${c.meals.length ? c.meals.map((m) => coachMeal(m, !c.me)).join('') : '<p class="note">Nimic notat azi. Trimite un mesaj de încurajare.</p>'}
    </section>
  </div>`;
}

// ---------- randare ----------
const PAGES = { azi: pageAzi, jurnal: pageJurnal, antrenament: pageAntrenament, progres: pageProgres, profil: pageProfil, antrenor: pageAntrenor };

function renderNav() {
  const r = route();
  const link = ([k, l, ic]) => `<a href="#${k}" ${k === r ? 'aria-current="page"' : ''}>${ICONS[ic]}<span>${l}</span></a>`;
  $('nav').innerHTML = ROUTES.map(link).join('');
  $('bnav').innerHTML = ROUTES.filter(([k]) => k !== 'antrenor').map(link).join('');
}

function render() {
  renderNav();
  $('view').innerHTML = PAGES[route()]();
  drawChart();
}

function rerender() {
  const a = document.activeElement;
  if (a && a.matches?.('input,textarea,select') && $('view').contains(a)) return;
  render();
}

// ---------- dialog: adaugă aliment ----------
let dlg = null; // { s: secțiunea, tab: 'recente'|'cauta'|'rapid', pick: aliment ales, g: grame }
function openFood(s) {
  dlg = { s, tab: recentFoods().length ? 'recente' : 'cauta', pick: null, g: 100, q: '' };
  $('dlg-title').textContent = 'Adaugă la ' + SECTION_NAME[s];
  drawDlg();
  $('dlg').classList.add('open');
  ($('food-q') || $('dlg-close')).focus();
}
function openExercise() {
  dlg = { ex: true, n: EXERCISES[0].n, min: 30 };
  $('dlg-title').textContent = 'Adaugă exercițiu';
  drawDlg();
  $('dlg').classList.add('open');
}
function closeDlg() {
  dlg = null;
  $('dlg').classList.remove('open');
  render();
}

function servingHtml() {
  const f = findFood(dlg.pick);
  const t = totals([{ n: f.n, g: dlg.g }]);
  const g = glycemic([{ n: f.n, g: dlg.g }]);
  return `<div class="serving" data-testid="serving"><h3>${esc(f.n)}</h3>
    <label class="field"><span>Cantitate (grame)</span><input id="serv-g" type="number" min="1" value="${esc(dlg.g)}" aria-label="Grame ${esc(f.n)}"></label>
    <div class="chips">${[50, 100, 150, 200, 250].map((v) => `<button data-g="${v}" aria-pressed="${dlg.g === v}">${v} g</button>`).join('')}</div>
    <div class="grid4" style="text-align:center;margin:10px 0" data-testid="serving-macros">
      <div><b data-testid="serving-kcal">${r0(t.k)}</b><div class="note">kcal</div></div><div><b>${r0(t.p)}</b><div class="note">proteine</div></div>
      <div><b>${r0(t.c)}</b><div class="note">carbo</div></div><div><b>${r0(t.f)}</b><div class="note">grăsimi</div></div></div>
    <p class="note">IG ${f.gi} · încărcătură glicemică ${g.gl}</p>
    <div style="display:flex;gap:8px;margin-top:10px"><button class="btn" id="serv-add">Adaugă</button><button class="btn ghost" id="serv-back">Înapoi</button></div></div>`;
}

function drawDlg() {
  if (!dlg) return;
  const body = $('dlg-body');
  if (dlg.ex) {
    const p = profile(), e = EXERCISES.find((x) => x.n === dlg.n);
    body.innerHTML = `<label class="field"><span>Activitate</span><select id="ex-n">${EXERCISES.map((x) => `<option ${x.n === dlg.n ? 'selected' : ''}>${x.n}</option>`).join('')}</select></label>
    <label class="field"><span>Durată (minute)</span><input id="ex-min" type="number" min="1" value="${esc(dlg.min)}"></label>
    <p data-testid="ex-preview"><b>${exerciseKcal(e.met, p.w, dlg.min)} kcal</b> <span class="mute">estimate pentru ${p.w} kg</span></p>
    <button class="btn" id="ex-save">Adaugă exercițiul</button>`;
    return;
  }
  const tabs = [['recente', 'Recente'], ['cauta', 'Caută'], ['rapid', 'Rapid']];
  let content = '';
  if (dlg.pick) content = servingHtml();
  else if (dlg.tab === 'recente') {
    const rec = recentFoods();
    content = rec.length
      ? `<div class="list">${rec.map((f) => `<button data-pick="${esc(f.n)}" data-pg="${esc(f.g)}"><span>${esc(f.n)}</span><small>${esc(f.g)} g · ${r0(totals([f]).k)} kcal</small></button>`).join('')}</div>`
      : '<p class="note">Alimentele folosite des vor apărea aici.</p>';
  } else if (dlg.tab === 'cauta') {
    const found = searchFoods(dlg.q, 12);
    content = `<input class="search" id="food-q" placeholder="Caută: ou, pâine, brânză…" autocomplete="off" aria-label="Caută aliment" value="${esc(dlg.q)}">
    <div class="list" id="food-res">${dlg.q.trim() ? (found.map((f) => `<button data-pick="${esc(f.n)}"><span>${esc(f.n)}</span><small>${f.k} kcal / 100 g · IG ${f.gi}</small></button>`).join('') || '<p class="note">Nu am găsit. Folosește „Rapid” ca să introduci caloriile manual.</p>') : ''}</div>`;
  } else {
    content = `<label class="field"><span>Denumire</span><input id="qa-n" placeholder="ex.: Prăjitură de casă"></label>
    <div class="grid2"><label class="field"><span>Calorii (kcal)</span><input id="qa-k" type="number" min="0"></label><label class="field"><span>Proteine (g)</span><input id="qa-p" type="number" min="0"></label>
    <label class="field"><span>Carbohidrați (g)</span><input id="qa-c" type="number" min="0"></label><label class="field"><span>Grăsimi (g)</span><input id="qa-f" type="number" min="0"></label></div>
    <p class="note" id="qa-err"></p><button class="btn" id="qa-save">Adaugă rapid</button>`;
  }
  body.innerHTML = (dlg.pick ? '' : `<div class="seg" role="group" aria-label="Mod de adăugare">${tabs.map(([k, l]) => `<button data-tab="${k}" aria-pressed="${dlg.tab === k}">${l}</button>`).join('')}</div>`) + content;
}

function addItem(s, item) {
  const k = mealKey(cur, s);
  const m = store.get(k) || { d: cur, s, items: [] };
  store.put(k, { ...m, d: cur, s, items: [...(m.items || []), item] });
}

$('dlg-body').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || !dlg) return;
  if (b.dataset.tab) { dlg.tab = b.dataset.tab; drawDlg(); $('food-q')?.focus(); }
  if (b.dataset.pick) { dlg.pick = b.dataset.pick; dlg.g = +b.dataset.pg || 100; drawDlg(); }
  if (b.dataset.g) { dlg.g = +b.dataset.g; drawDlg(); }
  if (b.id === 'serv-back') { dlg.pick = null; drawDlg(); }
  if (b.id === 'serv-add') {
    const g = +$('serv-g').value;
    if (g > 0) {
      addItem(dlg.s, { n: dlg.pick, g });
      toast(`${dlg.pick} adăugat`);
      dlg.pick = null;
      dlg.q = '';
      drawDlg();
    }
  }
  if (b.id === 'qa-save') {
    const n = $('qa-n').value.trim().slice(0, 60) || 'Adăugare rapidă', num = (id) => Math.max(0, +$(id).value || 0);
    const it = { quick: true, n, k: num('qa-k'), p: num('qa-p'), c: num('qa-c'), f: num('qa-f') };
    if (!it.k) { $('qa-err').textContent = 'Introdu caloriile.'; return; }
    addItem(dlg.s, it);
    toast(`${n} adăugat`);
    closeDlg();
  }
  if (b.id === 'ex-save') {
    const p = profile(), e = EXERCISES.find((x) => x.n === dlg.n), min = Math.max(1, +$('ex-min').value || 0), id = Date.now();
    store.put('ex-' + id, { d: cur, ts: id, n: e.n, min, kcal: exerciseKcal(e.met, p.w, min) });
    toast('Exercițiu adăugat');
    closeDlg();
  }
});
$('dlg-body').addEventListener('input', (e) => {
  if (!dlg) return;
  if (e.target.id === 'food-q') {
    dlg.q = e.target.value;
    const found = searchFoods(dlg.q, 12);
    $('food-res').innerHTML = dlg.q.trim() ? (found.map((f) => `<button data-pick="${esc(f.n)}"><span>${esc(f.n)}</span><small>${f.k} kcal / 100 g · IG ${f.gi}</small></button>`).join('') || '<p class="note">Nu am găsit. Folosește „Rapid” ca să introduci caloriile manual.</p>') : '';
  }
  if (e.target.id === 'serv-g') {
    dlg.g = +e.target.value || 0;
    const t = totals([{ n: dlg.pick, g: dlg.g }]);
    $('dlg-body').querySelector('[data-testid=serving-kcal]').textContent = r0(t.k);
  }
  if (e.target.id === 'ex-min' || e.target.id === 'ex-n') {
    dlg.min = +$('ex-min').value || 0;
    dlg.n = $('ex-n').value;
    const e2 = EXERCISES.find((x) => x.n === dlg.n), p = profile();
    $('dlg-body').querySelector('[data-testid=ex-preview] b').textContent = exerciseKcal(e2.met, p.w, dlg.min) + ' kcal';
  }
});
$('dlg-body').addEventListener('change', (e) => { if (e.target.id === 'ex-n') { dlg.n = e.target.value; drawDlg(); } });
$('dlg-close').addEventListener('click', closeDlg);
$('dlg').addEventListener('click', (e) => { if (e.target === $('dlg')) closeDlg(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && dlg) closeDlg(); });

// ---------- evenimente din pagini ----------
$('view').addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.dataset.day) { cur = shift(cur, +t.dataset.day); if (cur > today()) cur = today(); render(); }
  if (t.dataset.w) { const dd = dayDoc(cur), n = +t.dataset.w; store.put('day-' + cur, { ...dd, d: cur, water: dd.water === n ? n - 1 : n }); }
  if (t.dataset.add) openFood(t.dataset.add);
  if (t.dataset.rm) {
    const [s, i] = t.dataset.rm.split(':');
    const m = meal(cur, s);
    store.put(mealKey(cur, s), { ...m, items: m.items.filter((_, j) => j !== +i) });
  }
  if (t.dataset.copy) {
    const y = meal(shift(cur, -1), t.dataset.copy);
    store.put(mealKey(cur, t.dataset.copy), { d: cur, s: t.dataset.copy, items: y.items.map((x) => ({ ...x })) });
    toast('Copiat de ieri');
  }
  if (t.id === 'add-ex') openExercise();
  if (t.dataset.rmex) store.remove(t.dataset.rmex);
  if (t.id === 'finish') {
    const p = profile(), st = dayStats(cur);
    const kg = projectWeight(weights().slice(-1)[0]?.kg || p.w, st.k, st.burned, tdee(p));
    $('projection').innerHTML = `Dacă fiecare zi ar arăta ca aceasta, în 5 săptămâni ai cântări <b>${kg} kg</b>.`;
    $('proj-note').hidden = false;
  }
  if (t.dataset.delw) store.remove(t.dataset.delw);
  if (t.id === 'addw') {
    const kg = parseFloat($('nw').value);
    if (kg > 0) {
      const d = today(), o = { d, kg };
      for (const k of ['talie', 'sold', 'brat', 'coapsa']) { const v = parseFloat($('c-' + k).value); if (v > 0) o[k] = v; }
      t.blur();
      store.put('w-' + d, o);
      store.put('profile', { ...profile(), w: kg });
      toast('Măsurătorile au fost salvate');
    }
  }
  if (t.id === 'ci-save') {
    const o = { d: cur };
    for (const k of ['en', 'sl', 'hu', 'st']) o[k] = +$('ci-' + k).value;
    o.tx = $('ci-tx').value.slice(0, 1000);
    t.blur();
    store.put('ci-' + cur, o);
    toast('Check-in salvat');
  }
  if (t.id === 'demo') { store.replaceAll(demoDocs()); toast('Am încărcat datele demo'); }
  if (t.id === 'wipe') $('confirm').hidden = false;
  if (t.id === 'wipe-no') $('confirm').hidden = true;
  if (t.id === 'wipe-yes') { store.replaceAll({}); toast('Toate datele au fost șterse'); }
  if (t.dataset.c) { selClient = +t.dataset.c; render(); if (innerWidth < 1000) $('cdet').scrollIntoView({ behavior: 'smooth' }); }
  if (t.dataset.fb) {
    const k = t.dataset.fb, v = $('fb-' + k).value.trim().slice(0, 500);
    if (t.dataset.demo) { for (const c of DEMO_CLIENTS) for (const m of c.meals) if (m.k === k) m.fb = v; }
    else if (store.get(k)) { t.blur(); store.put(k, { ...store.get(k), fb: v }); }
    toast('Feedback trimis');
  }
});

$('view').addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.set) {
    const dd = dayDoc(cur);
    t.blur();
    store.put('day-' + cur, { ...dd, d: cur, sets: { ...(dd.sets || {}), [t.dataset.set]: t.checked } });
  }
  if (t.id?.startsWith('p-')) {
    const g = (id) => $(id).value;
    t.blur();
    store.put('profile', { sex: g('p-sex'), age: +g('p-age'), h: +g('p-h'), w: +g('p-w'), act: +g('p-act'), goal: g('p-goal') });
  }
  if (t.dataset.photo) {
    const s = t.dataset.photo, f = t.files[0];
    if (!f) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'), k = Math.min(1, 480 / Math.max(img.width, img.height));
      c.width = img.width * k; c.height = img.height * k;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const m = meal(cur, s) || { d: cur, s, items: [] };
      store.put(mealKey(cur, s), { ...m, d: cur, s, img: c.toDataURL('image/jpeg', 0.7) });
      URL.revokeObjectURL(img.src);
      toast('Poza a fost adăugată');
    };
    img.src = URL.createObjectURL(f);
  }
});

addEventListener('hashchange', () => { if (location.hash === '#client') location.hash = '#azi'; render(); $('view').focus({ preventScroll: true }); scrollTo(0, 0); });
new ResizeObserver(() => drawChart()).observe(document.body);
store.subscribe(rerender);
if (location.hash === '#client') history.replaceState(null, '', '#azi');
render();

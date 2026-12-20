// Interfața aplicației: aplicația clientului (#client) și panoul antrenoarei (#antrenor).
import { searchFoods } from './foods.js';
import { targets, totals, glycemic, GLYC_LABEL, GOALS } from './nutrition.js';
import { today, shift, daysBetween } from './dates.js';
import { createLocalStore } from './storage.js';
import { DEMO_CLIENTS, demoDocs } from './demo.js';
import { WORKOUT } from './workout.js';

const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const store = createLocalStore();
const DEF_PROFILE = { sex: 'f', age: 30, h: 165, w: 70, act: 1.375, goal: 'slabire' };

// ---------- selectori peste date ----------
const profile = () => ({ ...DEF_PROFILE, ...(store.get('profile') || {}) });
const docs = () => Object.values(store.all());
const mealsOn = (d) => docs().filter((x) => x.k.startsWith('meal-') && x.d === d).sort((a, b) => (a.ts || 0) - (b.ts || 0));
const dayDoc = (d) => store.get('day-' + d) || { water: 0, sets: {} };
const weights = () => docs().filter((x) => x.k.startsWith('w-')).sort((a, b) => (a.d < b.d ? -1 : 1));
const imgSrc = (v) => (typeof v === 'string' && v.startsWith('data:image/') ? v : '');

// ---------- starea interfeței ----------
let tab = 'azi';
let cur = today();
let msg = '';
const TABS = [['azi', 'Azi'], ['plan', 'Antrenament'], ['progres', 'Progres'], ['profil', 'Profil']];

function flash(t) {
  msg = t;
  rerender();
  setTimeout(() => { if (msg === t) { msg = ''; rerender(); } }, 4000);
}

function mealRow(m, coach, demo) {
  const g = glycemic(m.items);
  const items = (m.items || []).map((i) => esc(i.n) + ' ' + esc(i.g) + 'g').join(', ') || 'doar poză';
  return `<div class="meal" data-testid="meal" data-meal="${esc(m.k)}">
  ${m.img && imgSrc(m.img) ? `<img src="${imgSrc(m.img)}" alt="Poza mesei">` : '<div class="ph">fără poză</div>'}
  <div><b>${esc(m.type)}</b> <small>${items}</small>
  <small data-testid="meal-totals">${Math.round(g.t.k)} kcal · P ${Math.round(g.t.p)} · C ${Math.round(g.t.c)} · G ${Math.round(g.t.f)} · fibre ${Math.round(g.t.fi)} g</small>
  ${g.lvl !== 'g' ? `<div class="tip" data-testid="meal-tip">${g.tip}</div>` : ''}
  ${m.fb && !coach ? `<div class="fb" data-testid="meal-feedback"><b>Antrenoare:</b> ${esc(m.fb)}</div>` : ''}
  ${coach
    ? `<div class="fbf"><input aria-label="Feedback pentru această masă" id="fb-${esc(m.k)}" value="${esc(m.fb || '')}" placeholder="Scrie un feedback…"><button class="btn" data-fb="${esc(m.k)}" ${demo ? 'data-demo="1"' : ''}>Trimite</button></div>`
    : `<button class="link" data-delmeal="${esc(m.k)}">Șterge</button>`}
  </div>
  ${m.items?.length ? `<span class="dot ${g.lvl}" data-testid="glyc" data-level="${g.lvl}" title="Încărcătură glicemică ${g.gl}">${GLYC_LABEL[g.lvl]} · GL ${g.gl}</span>` : '<span></span>'}
  </div>`;
}

// ---------- ecrane client ----------
function scrAzi() {
  const T = targets(profile());
  const meals = mealsOn(cur);
  const t = totals(meals.flatMap((m) => m.items || []));
  const w = dayDoc(cur).water || 0;
  const pct = Math.min(1, t.k / T.k);
  const C = 2 * Math.PI * 56;
  const bars = [['Proteine', t.p, T.p], ['Carbohidrați', t.c, T.c], ['Grăsimi', t.f, T.f], ['Fibre', t.fi, T.fi]];
  const [y, mo, da] = cur.split('-').map(Number);
  const title = cur === today() ? 'Azi' : cur === shift(today(), -1) ? 'Ieri' : 'Jurnal';
  return `<div class="hello"><button class="x" data-day="-1" aria-label="Ziua anterioară">‹</button>
  <div style="text-align:center"><h2 data-testid="day-title">${title}</h2><small class="mute">${new Date(y, mo - 1, da).toLocaleDateString('ro-RO', { weekday: 'long', day: 'numeric', month: 'long' })}</small></div>
  <button class="x" data-day="1" aria-label="Ziua următoare" ${cur >= today() ? 'disabled' : ''}>›</button></div>
  <div class="ringrow"><div class="ring"><svg viewBox="0 0 130 130"><circle cx="65" cy="65" r="56" fill="none" stroke="var(--line)" stroke-width="12"/><circle cx="65" cy="65" r="56" fill="none" stroke="var(--acc)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}"/></svg>
  <b data-testid="kcal-left">${Math.round(T.k - t.k)}<small>kcal rămase<br>din ${T.k}</small></b></div>
  <div>${bars.map(([n, v, m]) => `<div class="bar"><div><span>${n}</span><span>${Math.round(v)} / ${m} g</span></div><i><s style="width:${Math.min(100, (v / m) * 100)}%"></s></i></div>`).join('')}</div></div>
  <div class="sec"><h3>Apă <small class="mute" data-testid="water-ml">${w * 250} / ${T.water * 250} ml</small></h3>
  <div class="water">${Array.from({ length: Math.max(T.water, w) }, (_, i) => `<button class="cup ${i < w ? 'on' : ''}" data-w="${i + 1}" aria-label="${(i + 1) * 250} ml"></button>`).join('')}</div></div>
  <div class="sec"><h3>Mese <button class="btn" id="add">+ Adaugă</button></h3>
  ${meals.length ? meals.map((m) => mealRow(m)).join('') : '<p class="note" data-testid="no-meals">Nicio masă notată în ziua aceasta.</p>'}</div>`;
}

function scrPlan() {
  const sets = dayDoc(cur).sets || {};
  const done = Object.values(sets).filter(Boolean).length;
  const ci = store.get('ci-' + cur) || {};
  return `<div class="hello"><h2>Full body A</h2><small class="mute" data-testid="sets-done">${done} / ${WORKOUT.length * 3} serii</small></div>
  <p class="note">Program de exemplu · 3 zile pe săptămână · 45 min. Bifele se salvează pe ziua aleasă în „Azi”.</p>
  ${WORKOUT.map(([n, r, c], i) => `<div class="ex"><b>${n}</b> <small class="mute">${r}</small><div class="tip mute">${c}</div>
  <div class="sets">${[0, 1, 2].map((s) => `<label><input type="checkbox" data-set="${i}-${s}" ${sets[i + '-' + s] ? 'checked' : ''}> Seria ${s + 1}</label>`).join('')}</div></div>`).join('')}
  <div class="sec"><h3>Check-in</h3>
  <div class="grid2">${[['en', 'Energie'], ['sl', 'Somn'], ['hu', 'Foame'], ['st', 'Stres']].map(([id, l]) => `<label class="field"><span>${l} (1–5)</span><input id="ci-${id}" type="number" min="1" max="5" value="${esc(ci[id] || 3)}"></label>`).join('')}</div>
  <label class="field"><span>Cum a mers?</span><textarea id="ci-tx" rows="2">${esc(ci.tx || '')}</textarea></label>
  <button class="btn" id="ci-save">Salvează check-in</button></div>`;
}

function drawChart() {
  const svg = $('wchart');
  if (!svg) return;
  const ws = weights();
  if (ws.length < 2) { svg.innerHTML = ''; return; }
  const d0 = ws[0].d;
  const pts = ws.map((w) => [daysBetween(d0, w.d), +w.kg]);
  const W = svg.clientWidth || 340, H = 160, p = 28;
  const ys = pts.map((q) => q[1]);
  const x1 = Math.max(...pts.map((q) => q[0])) || 1, y0 = Math.min(...ys) - 0.5, y1 = Math.max(...ys) + 0.5;
  const X = (x) => p + (x / x1) * (W - 2 * p), Y = (y) => 14 + ((y1 - y) / (y1 - y0)) * (H - 44);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML =
    `<polyline fill="none" stroke="var(--acc)" stroke-width="3" points="${pts.map((q) => X(q[0]) + ',' + Y(q[1])).join(' ')}"/>` +
    pts.map((q, i) => `<circle cx="${X(q[0])}" cy="${Y(q[1])}" r="4" fill="var(--acc)"/>${i === 0 || i === pts.length - 1 ? `<text x="${X(q[0])}" y="${Y(q[1]) - 10}" font-size="13" fill="currentColor" text-anchor="${i ? 'end' : 'start'}">${q[1]} kg</text>` : ''}`).join('') +
    `<text x="${p}" y="${H - 6}" font-size="12" fill="var(--mute)">${esc(d0)}</text><text x="${W - p}" y="${H - 6}" font-size="12" fill="var(--mute)" text-anchor="end">${esc(ws[ws.length - 1].d)}</text>`;
}

function scrProgres() {
  const ws = weights();
  const last = ws[ws.length - 1] || {};
  const p = profile();
  const head = ws.length >= 2
    ? `${(ws[ws.length - 1].kg - ws[0].kg).toFixed(1)} kg în ${Math.max(1, Math.round(daysBetween(ws[0].d, last.d) / 7))} săpt.`
    : 'Progres';
  const lastC = [...ws].reverse().find((w) => w.talie) || {};
  return `<div class="hello"><h2 data-testid="progress-title">${head}</h2></div>
  <div class="ringrow" style="display:block">${ws.length >= 2 ? '<svg class="chart" id="wchart"></svg>' : '<p class="note" style="margin:0">Notează greutatea măcar de două ori ca să vezi graficul.</p>'}</div>
  <div class="sec"><h3>Măsurători de azi</h3>
  <div class="grid2"><label class="field"><span>Greutate (kg)</span><input id="nw" type="number" step="0.1" value="${esc(last.kg || p.w)}"></label>
  ${[['talie', 'Talie'], ['sold', 'Șold'], ['brat', 'Braț'], ['coapsa', 'Coapsă']].map(([k, n]) => `<label class="field"><span>${n} (cm)</span><input id="c-${k}" type="number" step="0.5" value="${esc(lastC[k] || '')}"></label>`).join('')}</div>
  <button class="btn" id="addw">Salvează</button></div>
  ${ws.length ? `<div class="sec"><h3>Istoric</h3>${[...ws].reverse().slice(0, 10).map((w) => `<div class="meal hist" data-testid="weight-row"><span><b>${esc(w.kg)} kg</b> <small>${esc(w.d)}${w.talie ? ` · talie ${esc(w.talie)} cm` : ''}</small></span><button class="link" data-delw="${esc(w.k)}">Șterge</button></div>`).join('')}</div>` : ''}`;
}

function scrProfil() {
  const p = profile(), T = targets(p);
  const sel = (id, v, opts) => `<select id="${id}">${opts.map(([a, b]) => `<option value="${a}" ${String(v) === String(a) ? 'selected' : ''}>${b}</option>`).join('')}</select>`;
  return `<div class="hello"><h2>Profil și ținte</h2></div>
  ${!store.get('profile') ? '<p class="fb">Completează-ți datele ca aplicația să-ți calculeze caloriile și macro-urile.</p>' : ''}
  <div class="grid2">
  <label class="field"><span>Sex</span>${sel('p-sex', p.sex, [['f', 'Femeie'], ['m', 'Bărbat']])}</label>
  <label class="field"><span>Vârstă</span><input id="p-age" type="number" value="${esc(p.age)}"></label>
  <label class="field"><span>Înălțime (cm)</span><input id="p-h" type="number" value="${esc(p.h)}"></label>
  <label class="field"><span>Greutate (kg)</span><input id="p-w" type="number" step="0.1" value="${esc(p.w)}"></label></div>
  <label class="field"><span>Activitate</span>${sel('p-act', p.act, [[1.2, 'Sedentar'], [1.375, 'Ușor activ (1–3 antrenamente)'], [1.55, 'Moderat (3–5)'], [1.725, 'Foarte activ']])}</label>
  <label class="field"><span>Obiectiv</span>${sel('p-goal', p.goal, Object.entries(GOALS))}</label>
  <div class="stats"><div><b data-testid="target-kcal">${T.k}</b><span>kcal / zi</span></div><div><b data-testid="target-p">${T.p} g</b><span>proteine</span></div><div><b>${T.c} g</b><span>carbohidrați</span></div><div><b>${T.f} g</b><span>grăsimi</span></div><div><b>${T.water * 250} ml</b><span>apă</span></div></div>
  <p class="note">Calcul Mifflin-St Jeor. Orientativ, nu înlocuiește sfatul medicului.</p>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost" id="demo">Încarcă date demo</button><button class="btn ghost" id="wipe">Șterge toate datele</button></div>
  <div id="confirm" hidden class="fb" style="margin-top:10px">Sigur ștergi tot? <button class="btn" id="wipe-yes">Da, șterge</button> <button class="btn ghost" id="wipe-no">Nu</button></div>`;
}

function render() {
  const tabs = $('tabs');
  tabs.innerHTML = TABS.map(([k, l]) => `<button role="tab" aria-selected="${k === tab}" data-t="${k}">${l}</button>`).join('');
  $('scr').innerHTML = (msg ? `<p class="fb" data-testid="flash">${esc(msg)}</p>` : '') + { azi: scrAzi, plan: scrPlan, progres: scrProgres, profil: scrProfil }[tab]();
  drawChart();
}

function rerender() {
  const a = document.activeElement;
  if (a && a.matches?.('input,textarea,select') && $('scr').contains(a)) return;
  location.hash === '#antrenor' ? renderCoach() : render();
}

// ---------- evenimente client ----------
$('tabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-t]');
  if (b) { tab = b.dataset.t; render(); }
});

$('scr').addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.dataset.day) { cur = shift(cur, +t.dataset.day); if (cur > today()) cur = today(); render(); }
  if (t.dataset.w) { const dd = dayDoc(cur), n = +t.dataset.w; store.put('day-' + cur, { ...dd, d: cur, water: dd.water === n ? n - 1 : n }); }
  if (t.id === 'add') openDlg();
  if (t.dataset.delmeal) store.remove(t.dataset.delmeal);
  if (t.dataset.delw) store.remove(t.dataset.delw);
  if (t.id === 'addw') {
    const kg = parseFloat($('nw').value);
    if (kg > 0) {
      const d = today(), o = { d, kg };
      for (const k of ['talie', 'sold', 'brat', 'coapsa']) { const v = parseFloat($('c-' + k).value); if (v > 0) o[k] = v; }
      t.blur();
      store.put('w-' + d, o);
      store.put('profile', { ...profile(), w: kg });
      flash('Măsurătorile au fost salvate.');
    }
  }
  if (t.id === 'ci-save') {
    const o = { d: cur };
    for (const k of ['en', 'sl', 'hu', 'st']) o[k] = +$('ci-' + k).value;
    o.tx = $('ci-tx').value.slice(0, 1000);
    t.blur();
    store.put('ci-' + cur, o);
    flash('Check-in salvat.');
  }
  if (t.id === 'demo') { store.replaceAll(demoDocs()); flash('Am încărcat datele demo.'); }
  if (t.id === 'wipe') $('confirm').hidden = false;
  if (t.id === 'wipe-no') $('confirm').hidden = true;
  if (t.id === 'wipe-yes') { store.replaceAll({}); flash('Toate datele au fost șterse.'); }
});

$('scr').addEventListener('change', (e) => {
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
});

// ---------- dialogul „Adaugă masă” ----------
let draft = { items: [], url: null };
function openDlg() {
  draft = { items: [], url: null };
  $('q').value = ''; $('res').innerHTML = ''; $('photo').value = '';
  drawDraft();
  $('dlg').classList.add('open');
  $('q').focus();
}
const closeDlg = () => $('dlg').classList.remove('open');
function liveInfo() {
  if (!draft.items.length) { $('live').innerHTML = ''; return; }
  const g = glycemic(draft.items);
  $('live').innerHTML = `<b data-testid="draft-kcal">${Math.round(g.t.k)} kcal</b> · <span class="dot ${g.lvl}" data-testid="draft-glyc" data-level="${g.lvl}">${GLYC_LABEL[g.lvl]} · GL ${g.gl}</span><div>${g.tip}</div>`;
}
function drawDraft() {
  $('items').innerHTML = draft.items.map((it, i) => `<div><span>${esc(it.n)}</span><input type="number" aria-label="Grame ${esc(it.n)}" data-i="${i}" value="${esc(it.g)}"><button class="x" data-rm="${i}" aria-label="Șterge ${esc(it.n)}">×</button></div>`).join('');
  $('prev').innerHTML = draft.url ? `<img src="${draft.url}" alt="Poza mesei"><span class="note">Estimarea automată a caloriilor din poză vine într-o versiune viitoare.</span>` : '';
  liveInfo();
}
$('q').addEventListener('input', () => {
  const found = searchFoods($('q').value);
  $('res').innerHTML = $('q').value.trim()
    ? found.map((f) => `<button data-add="${esc(f.n)}"><span>${esc(f.n)}</span><small>${f.k} kcal/100g · IG ${f.gi}</small></button>`).join('') || '<p class="note">Nu am găsit.</p>'
    : '';
});
$('res').addEventListener('click', (e) => {
  const b = e.target.closest('[data-add]');
  if (b) { draft.items.push({ n: b.dataset.add, g: 100 }); $('q').value = ''; $('res').innerHTML = ''; drawDraft(); $('q').focus(); }
});
$('items').addEventListener('input', (e) => { if (e.target.dataset.i) { draft.items[+e.target.dataset.i].g = +e.target.value || 0; liveInfo(); } });
$('items').addEventListener('click', (e) => { if (e.target.dataset.rm) { draft.items.splice(+e.target.dataset.rm, 1); drawDraft(); } });
$('photo').addEventListener('change', () => {
  const f = $('photo').files[0];
  if (!f) return;
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'), s = Math.min(1, 480 / Math.max(img.width, img.height));
    c.width = img.width * s; c.height = img.height * s;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    draft.url = c.toDataURL('image/jpeg', 0.7);
    drawDraft();
    URL.revokeObjectURL(img.src);
  };
  img.src = URL.createObjectURL(f);
});
$('save').addEventListener('click', () => {
  if (!draft.items.length && !draft.url) { $('live').textContent = 'Adaugă cel puțin un aliment sau o poză.'; return; }
  const id = Date.now();
  store.put('meal-' + id, { d: cur, ts: id, type: $('mtype').value, items: draft.items, img: draft.url });
  closeDlg();
});
$('cancel').addEventListener('click', closeDlg);
$('dlg').addEventListener('click', (e) => { if (e.target === $('dlg')) closeDlg(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDlg(); });

// ---------- panoul antrenoarei ----------
let sel = 0;
function clients() {
  const ws = weights();
  const me = mealsOn(today());
  const reds = me.filter((m) => m.items?.length && glycemic(m.items).lvl === 'r').length;
  let logged = 0;
  for (let i = 0; i < 7; i++) if (mealsOn(shift(today(), -i)).length) logged++;
  const alerts = [];
  if (!me.length) alerts.push('Fără jurnal azi');
  if (reds >= 2) alerts.push(reds + ' mese roșii azi');
  const p = profile();
  const self = {
    name: 'Tu', goal: GOALS[p.goal],
    w: ws.length ? [ws[0].kg, ws[ws.length - 1].kg] : [p.w, p.w],
    weeks: ws.length > 1 ? Math.max(1, Math.round(daysBetween(ws[0].d, ws[ws.length - 1].d) / 7)) : 0,
    adh: Math.round((logged / 7) * 100), last: me.length ? 'azi' : '—', alerts, meals: me, me: true,
  };
  return [self, ...DEMO_CLIENTS].sort((a, b) => b.alerts.length - a.alerts.length);
}

function renderCoach() {
  const cs = clients();
  const nAl = cs.filter((c) => c.alerts.length).length;
  $('kpis').innerHTML = `<div class="kpi"><b>${cs.length}</b><span>clienți activi</span></div><div class="kpi a"><b data-testid="kpi-alerts">${nAl}</b><span>au nevoie de atenție</span></div><div class="kpi"><b>${Math.round(cs.reduce((a, c) => a + c.adh, 0) / cs.length)}%</b><span>aderență medie, 7 zile</span></div>`;
  if (sel >= cs.length) sel = 0;
  $('clist').innerHTML = cs.map((c, i) => {
    const d = (c.w[1] - c.w[0]).toFixed(1);
    return `<button data-c="${i}" data-testid="client" aria-current="${i === sel}"><div class="top"><span>${esc(c.name)}</span><span>${d > 0 ? '+' : ''}${d} kg</span></div><small>${esc(c.goal)} · săpt. ${c.weeks} · ultima activitate: ${esc(c.last)}</small><div>${c.alerts.map((a) => `<span class="alert">${esc(a)}</span>`).join('')}</div><div class="adh" title="Aderență ${c.adh}%"><s style="width:${c.adh}%"></s></div></button>`;
  }).join('');
  const c = cs[sel];
  const t = totals(c.meals.flatMap((m) => m.items || []));
  const ci = c.me ? store.get('ci-' + today()) : null;
  $('cdet').innerHTML = `<h2 data-testid="client-name">${esc(c.name)}</h2><p class="note" style="margin-top:6px">${esc(c.goal)} · ${esc(c.w[0])} → ${esc(c.w[1])} kg${c.weeks ? ` în ${c.weeks} săptămâni` : ''}</p>
  <div class="stats"><div><b>${c.adh}%</b><span>zile cu jurnal, 7 zile</span></div><div><b>${Math.round(t.k)}</b><span>kcal azi</span></div><div><b>${Math.round(t.p)} g</b><span>proteine azi</span></div><div><b>${Math.round(t.fi)} g</b><span>fibre azi</span></div></div>
  ${ci ? `<div class="fb" style="margin-bottom:10px"><b>Check-in:</b> energie ${esc(ci.en)}/5, somn ${esc(ci.sl)}/5, foame ${esc(ci.hu)}/5, stres ${esc(ci.st)}/5. ${esc(ci.tx)}</div>` : ''}
  <h3 style="font-size:18px">Jurnal azi</h3>${c.meals.length ? c.meals.map((m) => mealRow(m, true, !c.me)).join('') : '<p class="note">Nimic notat azi. Trimite un mesaj de încurajare.</p>'}`;
}

$('cdet').addEventListener('click', (e) => {
  const b = e.target.closest('[data-fb]');
  if (!b) return;
  const k = b.dataset.fb, v = $('fb-' + k).value.trim().slice(0, 500);
  if (b.dataset.demo) { for (const c of DEMO_CLIENTS) for (const m of c.meals) if (m.k === k) m.fb = v; }
  else if (store.get(k)) { b.blur(); store.put(k, { ...store.get(k), fb: v }); }
  b.textContent = 'Trimis';
});
$('clist').addEventListener('click', (e) => {
  const b = e.target.closest('[data-c]');
  if (b) { sel = +b.dataset.c; renderCoach(); if (innerWidth < 820) $('cdet').scrollIntoView({ behavior: 'smooth' }); }
});

// ---------- rutare ----------
function route() {
  const coach = location.hash === '#antrenor';
  $('v-client').hidden = coach;
  $('v-coach').hidden = !coach;
  $('m-client').toggleAttribute('aria-current', !coach);
  $('m-coach').toggleAttribute('aria-current', coach);
  coach ? renderCoach() : render();
}
addEventListener('hashchange', route);
new ResizeObserver(() => drawChart()).observe(document.body);
store.subscribe(rerender);
route();

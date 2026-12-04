'use strict';

const KEY = 'forma.v1';
const VERSION = '1.2.0';
const app = document.getElementById('app');

/* ================= Pomocné funkce ================= */
const pad = n => String(n).padStart(2, '0');
const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const mondayOf = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const weekId = d => dkey(mondayOf(d));
const fmtClock = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
const fmtTimer = s => (s >= 60 ? fmtClock(s) : String(Math.max(0, Math.ceil(s))));
const fmtMin = s => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
const fmtNum = (n, d = 1) => Number(n).toLocaleString('cs-CZ', { maximumFractionDigits: d });
const fmtDate = k => { const d = parseKey(k); return `${d.getDate()}. ${d.getMonth() + 1}.`; };
const fmtSigned = (n, d = 1) => (n > 0 ? '+' : n < 0 ? '−' : '±') + fmtNum(Math.abs(n), d);
const DAYS = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plural = (n, one, few, many) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
const num = v => { const x = parseFloat(String(v || '').replace(',', '.').trim()); return Number.isFinite(x) && x > 0 ? x : null; };

/* ================= Stav ================= */
function defaults() {
  return {
    v: 1, onboarded: false, created: dkey(), hideInstall: false,
    settings: { weeklyGoal: 3, sound: true },
    goalWeight: null, next: 'A',
    progress: {}, records: {}, sessions: [], body: [], active: null,
  };
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.v === 1) return { ...defaults(), ...s, settings: { ...defaults().settings, ...(s.settings || {}) } };
  } catch (e) { /* poškozená data – začneme načisto */ }
  return defaults();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* plné úložiště */ } }

let S = load();
const UI = { view: S.onboarded ? 'home' : 'onboard', sheet: null, chart: 'weight', onb: { push: 1, goal: 3 }, summary: null, timer: null, repVal: null };

/* ================= Cviky a progres ================= */
function prog(id) {
  if (!S.progress[id]) S.progress[id] = { level: 0, target: EXERCISES[id].levels[0].start };
  return S.progress[id];
}
const levelOf = (id, lv) => EXERCISES[id].levels[lv];
const isPerSide = (id, lv) => { const L = levelOf(id, lv); return L.perSide ?? EXERCISES[id].perSide ?? false; };
function targetText(id, lv, target) {
  const ex = EXERCISES[id], ps = isPerSide(id, lv);
  return `${ex.sets} × ${target}${ex.type === 'time' ? ' s' : ''}${ps ? ' / strana' : ''}`;
}
function lastResults(id, level) {
  for (let i = S.sessions.length - 1; i >= 0; i--) {
    const e = S.sessions[i].ex.find(x => x.id === id && x.level === level);
    if (e) return e.sets;
  }
  return null;
}
function estimateMin(type) {
  let t = WARMUP.reduce((a, w) => a + w.sec, 0) + COOLDOWN.reduce((a, w) => a + w.sec, 0);
  for (const id of WORKOUTS[type].items) {
    const ex = EXERCISES[id], p = prog(id);
    let work = ex.type === 'time' ? p.target : p.target * 3.5;
    if (isPerSide(id, p.level)) work *= 2;
    t += ex.sets * (work + ex.rest) + 15;
  }
  return Math.round(t / 60);
}

// Vyhodnocení po tréninku: dal jsi všechny série? Cíl jde nahoru.
function applyProgress(id, res, snap) {
  const ex = EXERCISES[id], p = prog(id);
  if (p.level !== snap.level || p.target !== snap.target) return null;
  const L = ex.levels[p.level], st = ex.step, from = { level: p.level, target: p.target };
  const tol = ex.type === 'time' ? 10 : 3;
  let kind = null;
  if (res.every(v => v >= p.target)) {
    if (p.target >= L.max) {
      if (p.level < ex.levels.length - 1) { p.level++; p.target = ex.levels[p.level].start; kind = 'level'; }
    } else { p.target = Math.min(L.max, p.target + st); kind = 'up'; }
  } else if (res.filter(v => v <= p.target - tol).length >= 2 && p.target - st >= Math.max(1, L.start - 2 * st)) {
    p.target -= st; kind = 'down';
  }
  return kind ? { id, kind, from, to: { level: p.level, target: p.target } } : null;
}
function adjust(id, d) {
  const ex = EXERCISES[id], p = prog(id), st = ex.step, L = ex.levels[p.level];
  let t = p.target + d * st;
  if (t > L.max) {
    if (p.level < ex.levels.length - 1) { p.level++; t = ex.levels[p.level].start; } else t = L.max;
  } else if (t < Math.max(st, L.start - 3 * st)) {
    if (p.level > 0) { p.level--; t = ex.levels[p.level].max; } else t = Math.max(st, t + st);
  }
  p.target = t; save(); render();
}

/* ================= Statistiky ================= */
const sessionsInWeek = wid => S.sessions.filter(s => weekId(parseKey(s.date)) === wid);
function weekStreak() {
  const goal = S.settings.weeklyGoal, d = mondayOf(new Date());
  let streak = sessionsInWeek(dkey(d)).length >= goal ? 1 : 0;
  for (let i = 0; i < 520; i++) {
    d.setDate(d.getDate() - 7);
    if (sessionsInWeek(dkey(d)).length >= goal) streak++; else break;
  }
  return streak;
}
const sessionReps = s => s.ex.reduce((a, e) => a + (EXERCISES[e.id] && EXERCISES[e.id].type === 'reps' ? e.sets.reduce((x, y) => x + y, 0) : 0), 0);
const totalPushups = () => S.sessions.reduce((a, s) => a + s.ex.filter(e => e.id.startsWith('push')).reduce((x, e) => x + e.sets.reduce((p, q) => p + q, 0), 0), 0);
const bodySorted = () => [...S.body].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
const bodySeries = f => bodySorted().filter(b => b[f] != null).map(b => ({ date: b.date, val: b[f] }));

/* ================= Zvuk, vibrace, displej ================= */
let actx = null;
function unlockAudio() {
  if (!actx) { const C = window.AudioContext || window.webkitAudioContext; if (C) actx = new C(); }
  if (actx && actx.state === 'suspended') actx.resume();
}
function beep(freq = 880, dur = 0.12, vol = 0.25) {
  if (!S.settings.sound || !actx) return;
  const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
  o.type = 'sine'; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
}
const buzz = ms => { if (navigator.vibrate) navigator.vibrate(ms); };
let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { /* nepodporováno */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && UI.view === 'workout') keepAwake(true);
  if (document.visibilityState === 'hidden') save();
});

/* ================= Průběh tréninku ================= */
function buildSteps(type) {
  const steps = [], items = WORKOUTS[type].items;
  WARMUP.forEach((w, i) => steps.push({ k: 'warm', name: w.name, cue: w.cue, sec: w.sec, i, n: WARMUP.length }));
  items.forEach((id, ei) => {
    const ex = EXERCISES[id];
    for (let s = 1; s <= ex.sets; s++) {
      steps.push({ k: 'set', id, set: s, sets: ex.sets, ei, en: items.length });
      const last = ei === items.length - 1 && s === ex.sets;
      if (!last) steps.push({ k: 'rest', sec: s === ex.sets ? ex.rest + 15 : ex.rest });
    }
  });
  COOLDOWN.forEach((w, i) => steps.push({ k: 'cool', name: w.name, cue: w.cue, sec: w.sec, perSide: !!w.perSide, i, n: COOLDOWN.length }));
  return steps;
}
function startWorkout(type) {
  const snap = {};
  WORKOUTS[type].items.forEach(id => { const p = prog(id); snap[id] = { level: p.level, target: p.target }; });
  S.active = { type, started: Date.now(), elapsed: 0, idx: 0, steps: buildSteps(type), snap, results: {} };
  save(); openWorkout();
}
function openWorkout() { UI.view = 'workout'; keepAwake(true); enterStep(); }
const curStep = () => S.active && S.active.steps[S.active.idx];
function enterStep() {
  const st = curStep(); UI.timer = null; UI.repVal = null;
  if (!st) { finishWorkout(); return; }
  if (st.k === 'warm' || st.k === 'rest') startTimer(st.sec);
  render(); window.scrollTo(0, 0);
}
function nextStep() { S.active.idx++; save(); enterStep(); }
function record(st, val) {
  const r = S.active.results;
  (r[st.id] = r[st.id] || [])[st.set - 1] = val;
}
function skipExercise() {
  const a = S.active, st = curStep();
  let j = a.idx + 1;
  while (j < a.steps.length && !(a.steps[j].k === 'cool' || (a.steps[j].k === 'set' && a.steps[j].id !== st.id))) j++;
  a.idx = j; save(); enterStep();
}
function skipWarmup() {
  const a = S.active; let j = a.idx;
  while (j < a.steps.length && a.steps[j].k === 'warm') j++;
  a.idx = j; save(); enterStep();
}
function quitWorkout() {
  const a = S.active, has = Object.values(a.results).some(r => r.some(v => v != null));
  if (has) { if (confirm('Ukončit trénink? Odcvičené série se uloží.')) finishWorkout(); }
  else if (confirm('Zrušit trénink?')) { S.active = null; UI.timer = null; keepAwake(false); save(); UI.view = 'home'; render(); }
}
function finishWorkout() {
  const a = S.active; if (!a) return;
  keepAwake(false); UI.timer = null;
  const items = WORKOUTS[a.type].items;
  const session = { id: Date.now(), date: dkey(), type: a.type, dur: Math.round(a.elapsed), ex: [], prs: [], changes: [] };
  items.forEach(id => {
    const res = (a.results[id] || []).filter(v => v != null);
    if (!res.length) return;
    const sn = a.snap[id];
    session.ex.push({ id, level: sn.level, target: sn.target, sets: res });
    const rk = `${id}:${sn.level}`, best = Math.max(...res), prev = S.records[rk];
    if (prev == null || best > prev) {
      if (prev != null) session.prs.push({ id, level: sn.level, val: best, prev });
      S.records[rk] = best;
    }
    if (res.length >= EXERCISES[id].sets) { const ch = applyProgress(id, res, sn); if (ch) session.changes.push(ch); }
  });
  S.active = null;
  if (!session.ex.length) { save(); UI.view = 'home'; render(); return; }
  S.sessions.push(session); S.next = a.type === 'A' ? 'B' : 'A';
  save(); UI.summary = session; UI.view = 'summary'; render(); window.scrollTo(0, 0);
}

/* ================= Časovač ================= */
function startTimer(sec, mode = 'run') {
  UI.timer = { end: Date.now() + sec * 1000, total: sec, mode, paused: false, remain: sec, lastWhole: Math.ceil(sec), halfDone: false };
}
const timerRemain = () => { const t = UI.timer; if (!t) return 0; return t.paused ? t.remain : (t.end - Date.now()) / 1000; };
function togglePause() {
  const t = UI.timer; if (!t) return;
  if (t.paused) { t.end = Date.now() + t.remain * 1000; t.paused = false; } else { t.remain = timerRemain(); t.paused = true; }
  render();
}
// Má krok v půlce času vyměnit stranu?
const stepPerSide = st => (st.k === 'set' ? isPerSide(st.id, S.active.snap[st.id].level) : !!st.perSide);
function timerDone() {
  const t = UI.timer, st = curStep();
  if (t.mode === 'prep') {
    beep(990, 0.3, 0.3); buzz(200);
    if (st.k === 'cool') { startTimer(st.sec); render(); return; }
    const sn = S.active.snap[st.id];
    startTimer(sn.target * (isPerSide(st.id, sn.level) ? 2 : 1)); render(); return;
  }
  beep(1180, 0.4, 0.3); buzz(300);
  if (st.k === 'set') record(st, S.active.snap[st.id].target);
  UI.timer = null; nextStep();
}
function finishTimedEarly() {
  const t = UI.timer, st = curStep(), sn = S.active.snap[st.id];
  if (t && t.mode === 'run') {
    const done = t.total - timerRemain();
    record(st, Math.max(0, Math.round(done / (isPerSide(st.id, sn.level) ? 2 : 1))));
  }
  UI.timer = null; nextStep();
}
function updateTimerDom(r) {
  const n = document.getElementById('tnum'), ring = document.getElementById('tring');
  if (n) n.textContent = fmtTimer(r);
  if (ring && UI.timer) { const C = +ring.dataset.c; ring.style.strokeDashoffset = (C * (1 - Math.max(0, r) / UI.timer.total)).toFixed(2); }
}
let lastTick = Date.now();
setInterval(() => {
  const now = Date.now(), dt = Math.min(5, (now - lastTick) / 1000); lastTick = now;
  if (UI.view !== 'workout' || !S.active) return;
  S.active.elapsed += dt;
  const el = document.getElementById('elapsed'); if (el) el.textContent = fmtClock(S.active.elapsed);
  const t = UI.timer; if (!t || t.paused) return;
  const r = timerRemain(), whole = Math.ceil(r), st = curStep();
  if (whole !== t.lastWhole) { t.lastWhole = whole; if (whole >= 1 && whole <= 3) beep(660, 0.1); }
  if (t.mode === 'run' && (st.k === 'set' || st.k === 'cool') && stepPerSide(st) && !t.halfDone && r <= t.total / 2) {
    t.halfDone = true; beep(990, 0.3, 0.3); buzz(200); render(); return;
  }
  if (r <= 0) { timerDone(); return; }
  updateTimerDom(r);
}, 200);

/* ================= Ikony ================= */
const IC = {
  train: '<svg viewBox="0 0 24 24"><path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><path d="M4 4v16h16"/><path d="M8 15l4-4 3 3 5-6"/></svg>',
  set: '<svg viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5v10h14V11h-1"/></svg>',
};

/* ================= Obrazovky ================= */
function boardChip(id) {
  const b = BOARD[EXERCISES[id].board];
  return b ? `<span class="chip"><i style="background:${b.color}"></i>${b.label} · ${b.muscle}</span>` : '';
}
function tabbar(v) {
  const t = (key, icon, label) => `<button class="tab ${v === key ? 'on' : ''}" data-a="tab" data-v="${key}">${IC[icon]}<span>${label}</span></button>`;
  return `<nav class="tabs">${t('home', 'train', 'Trénink')}${t('progress', 'chart', 'Pokrok')}${t('settings', 'set', 'Nastavení')}</nav>`;
}

function vOnboard() {
  const seg = (name, opts, cur) => `<div class="seg">${opts.map((o, i) => `<button class="${cur === i ? 'on' : ''}" data-a="onbseg" data-k="${name}" data-i="${i}">${o}</button>`).join('')}</div>`;
  return `<main class="screen onb">
    <div class="brand">Forma</div>
    <h1>Nastavíme tvůj start</h1>
    <p class="muted">Tři rychlé otázky. Data zůstávají jen v tvém telefonu.</p>
    <section class="card">
      <h3>Kolik kliků teď zvládneš v kuse?</h3>
      ${seg('push', ['0–5', '6–12', '13–20', '20+'], UI.onb.push)}
      <p class="hint">Netrap se, když je to málo. Začneme tam, kde jsi.</p>
    </section>
    <section class="card">
      <h3>Kolikrát týdně chceš cvičit?</h3>
      ${seg('goal', ['2×', '3×', '4×'], UI.onb.goal - 2)}
      <p class="hint">Doporučuju 3×, střídavě trénink A a B. Kolem 35 minut.</p>
    </section>
    <section class="card">
      <h3>Výchozí měření <span class="muted sm">nepovinné</span></h3>
      <div class="grid2">
        <label>Váha (kg)<input id="ow" inputmode="decimal" placeholder="např. 92,5"></label>
        <label>Pas (cm)<input id="owa" inputmode="decimal" placeholder="v úrovni pupku"></label>
      </div>
      <label>Cílová váha (kg)<input id="og" inputmode="decimal"></label>
      <p class="hint">Když hubneš a zároveň nabíráš svaly, váha klesá pomalu. Obvod pasu ukáže pokrok líp.</p>
    </section>
    <button class="btn primary big" data-a="onbdone">Začít</button>
    <p class="hint center">Pálení ve svalech je v pořádku. Bolest v kloubech není – takový cvik přeskoč.</p>
  </main>`;
}

function vHome() {
  const now = new Date(), today = dkey(now), mon = mondayOf(now), goal = S.settings.weeklyGoal;
  const wk = sessionsInWeek(dkey(mon)), doneDays = new Set(wk.map(s => s.date)), streak = weekStreak();
  let strip = '';
  for (let i = 0; i < 7; i++) {
    const d = new Date(mon); d.setDate(mon.getDate() + i); const k = dkey(d);
    strip += `<div class="day ${doneDays.has(k) ? 'done' : ''} ${k === today ? 'today' : ''}"><span>${DAYS[i]}</span><i></i></div>`;
  }
  const type = S.next, W = WORKOUTS[type];
  const list = W.items.map(id => {
    const p = prog(id), b = BOARD[EXERCISES[id].board];
    return `<li data-a="how" data-id="${id}"><i class="dot" style="background:${b ? b.color : 'var(--line)'}"></i><div><b>${EXERCISES[id].name}</b><span>${esc(levelOf(id, p.level).name)}</span></div><em>${targetText(id, p.level, p.target)}</em></li>`;
  }).join('');
  const other = type === 'A' ? 'B' : 'A';

  let active = '';
  if (S.active) {
    const a = S.active, pct = Math.round(a.idx / a.steps.length * 100);
    active = `<section class="card accent-card">
      <div class="row-between"><div><div class="eyebrow">Rozcvičený trénink</div><h2>${WORKOUTS[a.type].name} · ${pct} %</h2></div></div>
      <div class="row"><button class="btn ghost" data-a="discard">Zahodit</button><button class="btn primary" data-a="resume">Pokračovat</button></div>
    </section>`;
  }

  const ws = bodySeries('weight'), last = ws[ws.length - 1], first = ws[0];
  const lastAny = bodySorted().slice(-1)[0];
  const stale = !lastAny || (now - parseKey(lastAny.date)) / 864e5 >= 7;
  const weight = `<section class="card">
    <div class="row-between">
      <div><div class="eyebrow">Váha</div>
        ${last ? `<div class="kpi">${fmtNum(last.val)} <small>kg</small></div><div class="muted sm">${ws.length > 1 ? `${fmtSigned(last.val - first.val)} kg od začátku` : `zapsáno ${fmtDate(last.date)}`}${S.goalWeight ? ` · cíl ${fmtNum(S.goalWeight)} kg` : ''}</div>`
                : `<div class="muted">Zatím nic nezapsáno</div>`}
      </div>
      <button class="btn ${stale ? 'primary' : 'ghost'} sm" data-a="sheet" data-v="body">Zapsat</button>
    </div>
    ${stale && last ? '<p class="hint">Uplynul týden – zvaž se ráno nalačno, ať jsou čísla srovnatelná.</p>' : ''}
  </section>`;

  const standalone = window.navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const install = !standalone && !S.hideInstall ? `<div class="banner">${IC.share}<span>Přidej si Formu na plochu: v Safari <b>Sdílet → Přidat na plochu</b>.</span><button class="icon" data-a="hideinstall" aria-label="Skrýt">${IC.x}</button></div>` : '';

  return `<main class="screen">
    ${install}
    <header class="head"><div class="brand">Forma</div><div class="muted sm">${now.toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long' })}</div></header>
    <section class="week">
      <div class="row-between"><div><span class="kpi">${wk.length}</span><span class="muted"> / ${goal} tento týden</span></div>
      ${streak ? `<span class="pill">🔥 ${streak} ${plural(streak, 'týden', 'týdny', 'týdnů')} v řadě</span>` : ''}</div>
      <div class="strip">${strip}</div>
    </section>
    ${active}
    <section class="card workout-card">
      <div class="eyebrow">Další na řadě</div>
      <h2>${W.name}</h2>
      <div class="muted">${W.focus} · ~${estimateMin(type)} min</div>
      <ul class="exlist">${list}</ul>
      <button class="btn primary big" data-a="start" data-v="${type}" ${S.active ? 'disabled' : ''}>Začít trénink</button>
      <button class="link" data-a="swap">Dnes radši ${WORKOUTS[other].name.toLowerCase()}</button>
    </section>
    ${weight}
  </main>${tabbar('home')}`;
}

function chartSVG(points, unit, goal) {
  if (points.length < 2) return `<div class="empty">Zapiš aspoň dvě měření a uvidíš graf.</div>`;
  const W = 340, H = 160, pl = 36, pr = 12, pt = 12, pb = 24;
  const xs = points.map(p => parseKey(p.date).getTime());
  let x0 = Math.min(...xs), x1 = Math.max(...xs); if (x1 === x0) x1 = x0 + 864e5;
  const vals = points.map(p => p.val).concat(goal ? [goal] : []);
  let y0 = Math.min(...vals), y1 = Math.max(...vals); const padv = Math.max(0.5, (y1 - y0) * 0.15); y0 -= padv; y1 += padv;
  const X = t => pl + (t - x0) / (x1 - x0) * (W - pl - pr), Y = v => pt + (1 - (v - y0) / (y1 - y0)) * (H - pt - pb);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${X(xs[i]).toFixed(1)},${Y(p.val).toFixed(1)}`).join('');
  const area = `${d}L${X(xs[xs.length - 1]).toFixed(1)},${H - pb}L${X(xs[0]).toFixed(1)},${H - pb}Z`;
  const ticks = [y1 - padv, (y0 + y1) / 2, y0 + padv];
  const g = goal ? `<line x1="${pl}" x2="${W - pr}" y1="${Y(goal)}" y2="${Y(goal)}" class="goal"/><text x="${W - pr}" y="${Y(goal) - 4}" text-anchor="end" class="gl">cíl ${fmtNum(goal)}</text>` : '';
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Graf ${unit}">
    ${ticks.map(v => `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="${pl - 6}" y="${Y(v) + 4}" text-anchor="end">${fmtNum(v)}</text>`).join('')}
    ${g}
    <path d="${area}" class="area"/><path d="${d}" class="line"/>
    ${points.map((p, i) => `<circle cx="${X(xs[i]).toFixed(1)}" cy="${Y(p.val).toFixed(1)}" r="${i === points.length - 1 ? 4 : 2.5}" class="pt"/>`).join('')}
    <text x="${pl}" y="${H - 6}">${fmtDate(points[0].date)}</text><text x="${W - pr}" y="${H - 6}" text-anchor="end">${fmtDate(points[points.length - 1].date)}</text>
  </svg>`;
}

function vProgress() {
  const totalTime = S.sessions.reduce((a, s) => a + s.dur, 0);
  const f = UI.chart, pts = bodySeries(f), unit = f === 'weight' ? 'kg' : 'cm';
  const diff = pts.length > 1 ? `${fmtSigned(pts[pts.length - 1].val - pts[0].val)} ${unit} od začátku` : '';
  const levels = Object.keys(EXERCISES).map(id => {
    const ex = EXERCISES[id], p = prog(id), b = BOARD[ex.board], rec = S.records[`${id}:${p.level}`];
    return `<li><i class="dot" style="background:${b ? b.color : 'var(--line)'}"></i>
      <div data-a="how" data-id="${id}"><b>${ex.name}</b><span>${esc(levelOf(id, p.level).name)} · úroveň ${p.level + 1}/${ex.levels.length}${rec != null ? ` · rekord ${rec}${ex.type === 'time' ? ' s' : ''}` : ''}</span></div>
      <div class="adj"><button data-a="adj" data-id="${id}" data-d="-1" aria-label="Lehčí">−</button><em>${p.target}${ex.type === 'time' ? ' s' : ''}</em><button data-a="adj" data-id="${id}" data-d="1" aria-label="Těžší">+</button></div></li>`;
  }).join('');
  const hist = S.sessions.slice().reverse().slice(0, 40).map(s => `<li><div><b>${WORKOUTS[s.type].name}</b><span>${fmtDate(s.date)} · ${fmtMin(s.dur)} · ${sessionReps(s)} opak.</span></div><button class="icon" data-a="delsess" data-id="${s.id}" aria-label="Smazat">${IC.x}</button></li>`).join('');
  return `<main class="screen">
    <header class="head"><h1>Pokrok</h1></header>
    <section class="stats">
      <div><b>${S.sessions.length}</b><span>${plural(S.sessions.length, 'trénink', 'tréninky', 'tréninků')}</span></div>
      <div><b>${weekStreak()}</b><span>týdnů v řadě</span></div>
      <div><b>${totalPushups()}</b><span>kliků celkem</span></div>
      <div><b>${Math.round(totalTime / 60)}</b><span>minut cvičení</span></div>
    </section>
    <section class="card">
      <div class="row-between">
        <div class="seg small"><button class="${f === 'weight' ? 'on' : ''}" data-a="chart" data-v="weight">Váha</button><button class="${f === 'waist' ? 'on' : ''}" data-a="chart" data-v="waist">Pas</button></div>
        <button class="btn ghost sm" data-a="sheet" data-v="body">Zapsat</button>
      </div>
      ${pts.length ? `<div class="kpi-row"><span class="kpi">${fmtNum(pts[pts.length - 1].val)} <small>${unit}</small></span><span class="muted sm">${diff}</span></div>` : ''}
      ${chartSVG(pts, unit, f === 'weight' ? S.goalWeight : null)}
    </section>
    <section class="card">
      <h3>Úrovně cviků</h3>
      <p class="hint">Cíl se zvedá sám, když dáš všechny série. Tady ho můžeš upravit ručně.</p>
      <ul class="exlist levels">${levels}</ul>
    </section>
    <section class="card">
      <h3>Historie</h3>
      ${hist ? `<ul class="hist">${hist}</ul>` : '<div class="empty">Zatím žádný trénink. První je nejtěžší.</div>'}
    </section>
  </main>${tabbar('progress')}`;
}

function vSettings() {
  const g = S.settings.weeklyGoal;
  return `<main class="screen">
    <header class="head"><h1>Nastavení</h1></header>
    <section class="card">
      <h3>Týdenní cíl</h3>
      <div class="seg">${[2, 3, 4].map(n => `<button class="${g === n ? 'on' : ''}" data-a="goal" data-v="${n}">${n}× týdně</button>`).join('')}</div>
    </section>
    <section class="card">
      <label class="toggle"><span>Zvuky časovače</span><input type="checkbox" id="snd" ${S.settings.sound ? 'checked' : ''}><i></i></label>
      <p class="hint">Na iPhonu pípání ztlumí tichý režim (přepínač na boku).</p>
      <label>Cílová váha (kg)<input id="gw" inputmode="decimal" value="${S.goalWeight ? fmtNum(S.goalWeight) : ''}"></label>
    </section>
    <section class="card">
      <h3>Barvy na desce</h3>
      <ul class="legend">${Object.values(BOARD).map(b => `<li><i style="background:${b.color}"></i><b>${b.label}</b><span>${b.muscle}</span></li>`).join('')}</ul>
    </section>
    <section class="card">
      <h3>Záloha dat</h3>
      <p class="hint">Všechno je uložené jen v tomhle telefonu. Občas si udělej zálohu (třeba do iCloud Drive).</p>
      <div class="row"><button class="btn ghost" data-a="export">Exportovat</button><label class="btn ghost">Importovat<input type="file" id="imp" accept="application/json,.json" hidden></label></div>
    </section>
    <section class="card">
      <button class="btn danger" data-a="reset">Smazat všechna data</button>
    </section>
    <p class="hint center">Forma ${VERSION} · bez reklam, bez účtu, bez řečí</p>
  </main>${tabbar('settings')}`;
}

function ring(rem, total, sub) {
  const R = 46, C = 2 * Math.PI * R, off = C * (1 - Math.max(0, Math.min(1, rem / total)));
  return `<div class="ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="${R}" class="rbg"/><circle id="tring" cx="50" cy="50" r="${R}" class="rfg" stroke-dasharray="${C.toFixed(2)}" style="stroke-dashoffset:${off.toFixed(2)}" data-c="${C.toFixed(2)}"/></svg>
    <div class="rin"><div id="tnum" class="mono huge">${fmtTimer(rem)}</div>${sub ? `<div class="rsub">${sub}</div>` : ''}</div></div>`;
}
function stepTitle(st) {
  if (!st) return '';
  if (st.k === 'set') { const sn = S.active.snap[st.id]; return { name: EXERCISES[st.id].name, detail: `Série ${st.set}/${st.sets} · ${sn.target}${EXERCISES[st.id].type === 'time' ? ' s' : '×'}` }; }
  if (st.k === 'cool') return { name: 'Protažení', detail: st.name };
  return { name: st.name, detail: '' };
}

function vWorkout() {
  const a = S.active, st = curStep(); if (!st) return '';
  const pct = Math.round(a.idx / a.steps.length * 100);
  const top = `<header class="wtop"><button class="icon" data-a="quit" aria-label="Ukončit">${IC.x}</button><div class="wbar"><i style="width:${pct}%"></i></div><span class="mono muted" id="elapsed">${fmtClock(a.elapsed)}</span></header>`;
  const t = UI.timer;
  let body = '';

  if (st.k === 'warm' || st.k === 'cool') {
    const head = `<div class="phase">${st.k === 'warm' ? 'Rozcvička' : 'Protažení'} · ${st.i + 1}/${st.n}</div>
      <h1 class="wname">${st.name}</h1><p class="cue">${st.cue}</p>`;
    const tail = st.k === 'warm' ? '<button class="link" data-a="skipwarm">Přeskočit rozcvičku</button>' : '<button class="link" data-a="finish">Dokončit trénink</button>';
    if (!t) {
      // Protažení čeká, až si to přečteš a klepneš na Start
      body = `${head}${ring(st.sec, st.sec, st.perSide ? `${Math.round(st.sec / 2)} s každá strana` : 'sekund')}
        <button class="btn primary big" data-a="tstart">Start</button>${tail}`;
    } else if (t.mode === 'prep') {
      body = `${head}${ring(timerRemain(), t.total, 'zaujmi pozici')}<div class="row"><button class="btn ghost" data-a="tcancel">Zpět</button></div>`;
    } else {
      const side = st.perSide ? (t.halfDone ? 'druhá strana' : 'první strana') : '';
      body = `${head}${ring(timerRemain(), t.total, side)}
        <div class="row"><button class="btn ghost" data-a="pause">${t.paused ? 'Pokračovat' : 'Pauza'}</button><button class="btn" data-a="next">Další</button></div>${tail}`;
    }
  } else if (st.k === 'rest') {
    const nx = stepTitle(a.steps[a.idx + 1]);
    body = `<div class="phase">Pauza</div>
      ${ring(timerRemain(), t.total, 'odpočinek')}
      <div class="row"><button class="btn ghost" data-a="add15">+15 s</button><button class="btn" data-a="next">Přeskočit</button></div>
      ${nx ? `<div class="upnext"><span>Další</span><b>${nx.name}</b><em>${nx.detail}</em></div>` : ''}`;
  } else {
    const ex = EXERCISES[st.id], sn = a.snap[st.id], L = levelOf(st.id, sn.level), ps = isPerSide(st.id, sn.level);
    const res = a.results[st.id] || [];
    const dots = Array.from({ length: st.sets }, (_, i) => `<i class="${res[i] != null ? 'done' : i === st.set - 1 ? 'cur' : ''}"></i>`).join('');
    const prev = lastResults(st.id, sn.level);
    const head = `<div class="phase">Cvik ${st.ei + 1}/${st.en}</div>
      <h1 class="wname">${ex.name}</h1>
      <div class="meta">${boardChip(st.id)}<span class="chip">${esc(L.name)}</span></div>
      <p class="cue">${ex.cue}</p>
      <button class="figbox" data-a="how" data-id="${st.id}" data-lv="${sn.level}">${figSVG(L.anim, BOARD[ex.board] && BOARD[ex.board].color)}<span>Jak na to ›</span></button>
      <div class="setdots">${dots}<span>Série ${st.set}/${st.sets}</span></div>`;
    if (ex.type === 'reps') {
      if (UI.repVal == null) UI.repVal = res[st.set - 2] != null ? res[st.set - 2] : sn.target;
      body = `${head}
        <div class="stepper"><button data-a="rep" data-d="-1" aria-label="Méně">−</button><div class="mono huge">${UI.repVal}</div><button data-a="rep" data-d="1" aria-label="Více">+</button></div>
        <div class="muted center sm">Cíl ${sn.target}${ps ? ' na každou stranu' : ''}${prev ? ` · minule ${prev.join(' · ')}` : ''}</div>
        <button class="btn primary big" data-a="done">Hotovo</button>
        <button class="link" data-a="skipex">Přeskočit cvik</button>`;
    } else {
      const total = sn.target * (ps ? 2 : 1);
      if (!t) {
        body = `${head}${ring(total, total, ps ? `${sn.target} s každá strana` : 'sekund')}
          <div class="muted center sm">${prev ? `minule ${prev.join(' · ')} s` : '&nbsp;'}</div>
          <button class="btn primary big" data-a="tstart">Start</button>
          <button class="link" data-a="skipex">Přeskočit cvik</button>`;
      } else if (t.mode === 'prep') {
        body = `${head}${ring(timerRemain(), t.total, 'připrav se')}<div class="row"><button class="btn ghost" data-a="tcancel">Zpět</button></div>`;
      } else {
        const side = ps ? (t.halfDone ? 'druhá strana' : 'první strana') : 'drž';
        body = `${head}${ring(timerRemain(), t.total, side)}
          <div class="row"><button class="btn ghost" data-a="pause">${t.paused ? 'Pokračovat' : 'Pauza'}</button><button class="btn" data-a="early">Hotovo dřív</button></div>`;
      }
    }
  }
  return `<div class="workout">${top}<main class="wbody${st.k === 'set' ? ' compact' : ''}">${body}</main></div>`;
}

function vSummary() {
  const s = UI.summary, goal = S.settings.weeklyGoal, wk = sessionsInWeek(weekId(parseKey(s.date))).length;
  const reps = sessionReps(s), sets = s.ex.reduce((a, e) => a + e.sets.length, 0);
  const prs = s.prs.map(p => { const ex = EXERCISES[p.id]; return `<li><b>${ex.name}</b><span>${esc(levelOf(p.id, p.level).name)}</span><em>${p.prev} → ${p.val}${ex.type === 'time' ? ' s' : ''}</em></li>`; }).join('');
  const ch = s.changes.map(c => {
    const ex = EXERCISES[c.id], u = ex.type === 'time' ? ' s' : '';
    if (c.kind === 'level') return `<li class="lvlup"><b>${ex.name}</b><span>Nová úroveň: ${esc(levelOf(c.id, c.to.level).name)}</span><em>${c.to.target}${u}</em></li>`;
    if (c.kind === 'up') return `<li><b>${ex.name}</b><span>${esc(levelOf(c.id, c.to.level).name)}</span><em>${c.to.target}${u} <small>+${c.to.target - c.from.target}</small></em></li>`;
    return `<li><b>${ex.name}</b><span>trochu ubráno, ať to dáš čistě</span><em>${c.to.target}${u}</em></li>`;
  }).join('');
  const conf = Array.from({ length: 28 }, (_, i) => `<i style="--x:${(Math.random() * 2 - 1).toFixed(2)};--d:${(Math.random() * 0.4).toFixed(2)}s;--c:${['#C8F25A', '#F5C518', '#3B82F6', '#EF4444', '#F2F2F2'][i % 5]}"></i>`).join('');
  return `<main class="screen summary">
    <div class="confetti">${conf}</div>
    <div class="phase">${WORKOUTS[s.type].name} dokončen</div>
    <h1 class="hero">Hotovo.</h1>
    ${wk === goal ? '<div class="pill big">🔥 Týdenní cíl splněn</div>' : ''}
    <section class="stats three">
      <div><b>${fmtMin(s.dur)}</b><span>čas</span></div>
      <div><b>${reps}</b><span>opakování · ${sets} sérií</span></div>
      <div><b>${wk}/${goal}</b><span>tento týden</span></div>
    </section>
    ${prs ? `<section class="card"><h3>Nové rekordy</h3><ul class="sumlist">${prs}</ul></section>` : ''}
    ${ch ? `<section class="card"><h3>Příště</h3><ul class="sumlist">${ch}</ul></section>` : ''}
    <button class="btn primary big" data-a="tab" data-v="home">Zpět</button>
  </main>`;
}

function vHow() {
  const id = UI.howId, ex = EXERCISES[id]; if (!ex) return '';
  const lv = Math.min(UI.howLv, ex.levels.length - 1), L = ex.levels[lv], b = BOARD[ex.board], cur = prog(id).level;
  const lvBtns = ex.levels.map((x, i) => `<button class="${i === lv ? 'on' : ''}" data-a="howlv" data-i="${i}">${i + 1}${i === cur ? ' •' : ''}</button>`).join('');
  return `<div class="sheet-bg" data-a="closesheet"></div>
    <div class="sheet how" role="dialog" aria-label="Jak na to">
      <div class="row-between"><div><div class="eyebrow">Jak na to</div><h2>${ex.name}</h2></div><button class="icon" data-a="closesheet" aria-label="Zavřít">${IC.x}</button></div>
      <div class="meta">${boardChip(id)}<span class="chip">${esc(L.name)}</span></div>
      <div class="figbig">${figSVG(L.anim, b && b.color)}</div>
      ${L.tip ? `<p class="tip">${esc(L.tip)}</p>` : ''}
      <ol class="steps">${ex.how.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
      ${ex.mistakes ? `<div class="warn"><b>Pozor na</b><ul>${ex.mistakes.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      <div class="lvlpick"><span>Úroveň</span><div class="seg small">${lvBtns}</div></div>
      <button class="btn ghost" data-a="closesheet">Zavřít</button>
    </div>`;
}

function vSheet() {
  if (UI.sheet === 'how') return vHow();
  if (UI.sheet !== 'body') return '';
  const lw = bodySeries('weight').slice(-1)[0], la = bodySeries('waist').slice(-1)[0], today = dkey();
  return `<div class="sheet-bg" data-a="closesheet"></div>
    <div class="sheet" role="dialog" aria-label="Zapsat měření">
      <h3>Zapsat měření</h3>
      <label>Datum<input type="date" id="md" value="${today}" max="${today}"></label>
      <div class="grid2">
        <label>Váha (kg)<input id="mw" inputmode="decimal" placeholder="${lw ? fmtNum(lw.val) : ''}"></label>
        <label>Pas (cm)<input id="ma" inputmode="decimal" placeholder="${la ? fmtNum(la.val) : ''}"></label>
      </div>
      <div class="row"><button class="btn ghost" data-a="closesheet">Zrušit</button><button class="btn primary" data-a="savebody">Uložit</button></div>
    </div>`;
}

function render() {
  const views = { onboard: vOnboard, home: vHome, progress: vProgress, settings: vSettings, workout: vWorkout, summary: vSummary };
  if (UI.view === 'workout' && !S.active) UI.view = 'home';
  app.className = `v-${UI.view}`;
  app.innerHTML = (views[UI.view] || vHome)() + vSheet();
  if (typeof drawFigs === 'function') drawFigs();
}

/* ================= Akce ================= */
const actions = {
  tab: el => { UI.view = el.dataset.v; UI.sheet = null; render(); window.scrollTo(0, 0); },
  onbseg: el => {
    const k = el.dataset.k, i = +el.dataset.i;
    if (k === 'push') UI.onb.push = i; else UI.onb.goal = i + 2;
    el.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === el));
  },
  onbdone: () => {
    const map = [{ level: 0, add: 0 }, { level: 1, add: 0 }, { level: 1, add: 3 }, { level: 1, add: 6 }][UI.onb.push];
    ['pushChest', 'pushShoulder', 'pushTriceps', 'pushBack'].forEach(id => {
      const L = EXERCISES[id].levels[map.level];
      S.progress[id] = { level: map.level, target: Math.min(L.max, L.start + map.add) };
    });
    S.settings.weeklyGoal = UI.onb.goal;
    const w = num(document.getElementById('ow').value), wa = num(document.getElementById('owa').value), g = num(document.getElementById('og').value);
    if (w || wa) S.body.push({ date: dkey(), weight: w, waist: wa });
    if (g) S.goalWeight = g;
    S.onboarded = true; save(); UI.view = 'home'; render();
  },
  start: el => startWorkout(el.dataset.v),
  swap: () => { S.next = S.next === 'A' ? 'B' : 'A'; save(); render(); },
  resume: () => openWorkout(),
  discard: () => { if (confirm('Zahodit rozcvičený trénink?')) { S.active = null; save(); render(); } },
  hideinstall: () => { S.hideInstall = true; save(); render(); },
  quit: () => quitWorkout(),
  finish: () => finishWorkout(),
  pause: () => togglePause(),
  next: () => { UI.timer = null; nextStep(); },
  add15: () => { const t = UI.timer; if (t) { t.end += 15000; t.total += 15; if (t.paused) t.remain += 15; render(); } },
  skipwarm: () => skipWarmup(),
  skipex: () => skipExercise(),
  rep: el => { UI.repVal = Math.max(0, UI.repVal + +el.dataset.d); const n = document.querySelector('.stepper .huge'); if (n) n.textContent = UI.repVal; },
  done: () => { record(curStep(), UI.repVal); beep(880, 0.15); nextStep(); },
  tstart: () => { startTimer(curStep().k === 'cool' ? 5 : 3, 'prep'); beep(660, 0.1); render(); },
  tcancel: () => { UI.timer = null; render(); },
  early: () => finishTimedEarly(),
  chart: el => { UI.chart = el.dataset.v; render(); },
  sheet: el => { UI.sheet = el.dataset.v; render(); const i = document.getElementById('mw'); if (i) setTimeout(() => i.focus(), 50); },
  closesheet: () => { UI.sheet = null; render(); },
  how: el => { UI.howId = el.dataset.id; UI.howLv = el.dataset.lv != null ? +el.dataset.lv : prog(el.dataset.id).level; UI.sheet = 'how'; render(); },
  howlv: el => { UI.howLv = +el.dataset.i; render(); const f = document.querySelector('.sheet.how'); if (f) f.scrollTop = 0; },
  savebody: () => {
    const date = document.getElementById('md').value || dkey();
    const w = num(document.getElementById('mw').value), wa = num(document.getElementById('ma').value);
    if (!w && !wa) { UI.sheet = null; render(); return; }
    const ex = S.body.find(b => b.date === date);
    if (ex) { if (w) ex.weight = w; if (wa) ex.waist = wa; } else S.body.push({ date, weight: w, waist: wa });
    save(); UI.sheet = null; render();
  },
  adj: el => adjust(el.dataset.id, +el.dataset.d),
  delsess: el => {
    if (!confirm('Smazat tento trénink z historie?')) return;
    S.sessions = S.sessions.filter(s => String(s.id) !== el.dataset.id); save(); render();
  },
  goal: el => { S.settings.weeklyGoal = +el.dataset.v; save(); render(); },
  export: async () => {
    const json = JSON.stringify(S, null, 2), name = `forma-zaloha-${dkey()}.json`;
    try {
      const file = new File([json], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Záloha Forma' }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  },
  reset: () => {
    if (!confirm('Opravdu smazat všechna data? Tohle nejde vrátit.')) return;
    localStorage.removeItem(KEY); S = defaults(); UI.view = 'onboard'; render();
  },
};

document.addEventListener('click', e => {
  unlockAudio();
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.a];
  if (fn) { e.preventDefault(); fn(el); }
});
document.addEventListener('change', e => {
  if (e.target.id === 'snd') { S.settings.sound = e.target.checked; save(); }
  if (e.target.id === 'gw') { S.goalWeight = num(e.target.value); save(); }
  if (e.target.id === 'imp' && e.target.files[0]) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (!d || d.v !== 1 || !Array.isArray(d.sessions)) throw new Error('bad');
        if (!confirm(`Nahradit současná data zálohou (${d.sessions.length} ${plural(d.sessions.length, 'trénink', 'tréninky', 'tréninků')})?`)) return;
        S = { ...defaults(), ...d }; save(); UI.view = 'home'; render();
      } catch (err) { alert('Tohle nevypadá jako záloha z Formy.'); }
    };
    r.readAsText(e.target.files[0]);
  }
});

/* ================= Start ================= */
render();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

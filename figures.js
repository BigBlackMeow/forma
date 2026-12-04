'use strict';
/*
 * Forma – animované ukázky cviků
 * -------------------------------------------------------------
 * Panáček z boku: dopředu = doprava, podlaha je na y = 108.
 * Pozice (snímek):
 *   x, y   boky
 *   t      úhel trupu ve stupních (0 = vpravo, -90 = nahoru, 90 = dolů)
 *   ht     úhel hlavy (když se liší od trupu)
 *   h1/h2  ruka bližší / vzdálenější
 *   f1/f2  chodidlo bližší / vzdálenější
 *   e1/e2, k1/k2  lokty a kolena – jen když je chceš určit ručně,
 *                 jinak se dopočítají (lokty ohnuté dozadu, kolena dopředu)
 * Animace střídá snímky dokola.
 */
const FIG_FLOOR = 108;
const BONE = { torso: 30, neck: 10, ua: 16, fa: 15, th: 23, sh: 24 };

/* ---------- snímky ---------- */
const BOARD_X = 128.5;
const pushTop = { x: 103.7, y: 85.4, t: -28.7, h1: [130, 102], h2: [127, 102], f1: [62.5, 108], f2: [59, 108] };
const pushBot = { ...pushTop, x: 108, y: 96.4, t: -14.3 };
const kneeTop = { x: 108.5, y: 91.9, t: -44.2, h1: [130, 102], h2: [127, 102], k1: [92.5, 108], f1: [72, 98], k2: [89, 108], f2: [69, 98] };
const kneeBot = { ...kneeTop, x: 112.1, y: 101, t: -21.5 };
const declTop = { x: 100.6, y: 76.8, t: -11.2, h1: [130, 102], h2: [127, 102], f1: [54.5, 86], f2: [51, 86] };
const declBot = { ...declTop, x: 101.4, y: 88.4, t: 3.1 };
const pikeTop = { x: 83.9, y: 62, t: 40.9, h1: [130, 102], h2: [127, 102], f1: [74.3, 108], f2: [71, 108] };
const pikeBot = { ...pikeTop, x: 104, y: 68.7, t: 40 };

const stand = { x: 100, y: 61, t: -90, h1: [101, 62], h2: [99, 62], f1: [101, 108], f2: [97, 108] };
const squatBot = { x: 82, y: 86, t: -60, h1: [127, 61], h2: [124, 62], f1: [101, 108], f2: [97, 108] };
const squatAir = { x: 100, y: 53, t: -90, h1: [93, 55], h2: [91, 55], f1: [101, 100], f2: [97, 100] };

const lungeTop = { x: 90, y: 64, t: -90, h1: [91, 65], h2: [89, 65], f1: [112, 108], f2: [66, 106] };
const lungeBot = { ...lungeTop, y: 82, h1: [91, 83], h2: [89, 83] };
const bulgTop = { x: 94, y: 64, t: -88, h1: [95, 65], h2: [93, 65], f1: [114, 108], f2: [60, 86] };
const bulgBot = { ...bulgTop, x: 92, y: 84, t: -86, h1: [94, 84], h2: [92, 84] };

const bridgeDown = { x: 95, y: 102, t: 180, h1: [95, 106], h2: [92, 106], f1: [118, 108], f2: [115, 108] };
const bridgeUp = { ...bridgeDown, x: 92, y: 86, t: 148, ht: 180 };

const supDown = { x: 95, y: 102, t: 0, h1: [156, 102], h2: [153, 102], f1: [48, 104], f2: [45, 104] };
const supUp = { x: 95, y: 102, t: -12, ht: -20, h1: [153, 88], h2: [150, 88], f1: [49, 93], f2: [46, 93] };

const plank = { x: 95.8, y: 97, t: -13.5, e1: [125, 106], h1: [140, 106], e2: [121, 106], h2: [136, 106], f1: [50, 108], f2: [47, 108] };
const handPlank = { x: 102.9, y: 87.9, t: -25.5, h1: [130, 106], h2: [127, 106], f1: [60.4, 108], f2: [57, 108] };
const sideLow = { x: 96, y: 103, t: -21, e1: [125, 106], h1: [140, 106], h2: [124, 61], f1: [50, 108], f2: [52, 104] };
const sideUp = { ...sideLow, y: 98, t: -12, h2: [125, 60] };

const burpSquat = { x: 94, y: 86, t: -20, h1: [126, 106], h2: [123, 106], f1: [101, 108], f2: [97, 108] };
const burpPlank = { x: 98.9, y: 87.9, t: -25.5, h1: [126, 106], h2: [123, 106], f1: [56.4, 108], f2: [53, 108] };
const burpJump = { x: 100, y: 54, t: -90, h1: [106, -6], h2: [103, -6], f1: [101, 101], f2: [97, 101] };

const jackIn = { x: 100, y: 61, t: -90, h1: [108, 61], h2: [92, 61], f1: [104, 108], f2: [96, 108] };
const jackOut = { x: 100, y: 58, t: -90, h1: [122, 6], h2: [78, 6], f1: [116, 106], f2: [84, 106] };
const kneesA = { x: 100, y: 61, t: -90, h1: [112, 50], h2: [91, 61], f1: [112, 86], f2: [100, 108] };
const kneesB = { ...kneesA, h1: [91, 61], h2: [112, 50], f1: [100, 108], f2: [112, 86] };
const skateA = { x: 112, y: 68, t: -100, h1: [80, 52], h2: [83, 57], f1: [118, 108], f2: [96, 100] };
const skateB = { x: 88, y: 68, t: -80, h1: [120, 52], h2: [117, 57], f1: [104, 100], f2: [82, 108] };

/* ---------- animace ---------- */
const board = { t: 'board', x: BOARD_X };
const ANIMS = {
  push: { props: [board], frames: [pushTop, pushBot], ms: 900, hold: 300 },
  pushKnee: { props: [board], frames: [kneeTop, kneeBot], ms: 900, hold: 300 },
  pushDecline: { props: [board, { t: 'chair', x: 36 }], frames: [declTop, declBot], ms: 900, hold: 300 },
  pike: { props: [board], frames: [pikeTop, pikeBot], ms: 900, hold: 300 },
  squat: { frames: [stand, squatBot], ms: 1000, hold: 250 },
  squatJump: { frames: [squatBot, squatAir], ms: 450, hold: 150 },
  lunge: { frames: [lungeTop, lungeBot], ms: 1000, hold: 250 },
  bulgarian: { props: [{ t: 'chair', x: 40 }], frames: [bulgTop, bulgBot], ms: 1000, hold: 250 },
  bridge: { frames: [bridgeDown, bridgeUp], ms: 900, hold: 500 },
  superman: { frames: [supDown, supUp], ms: 800, hold: 600 },
  plank: { frames: [plank, { ...plank, y: 96.3, t: -14 }], ms: 1400, hold: 200 },
  plankLeg: { frames: [plank, { ...plank, f1: [51, 95] }], ms: 600, hold: 500 },
  plankHigh: { frames: [handPlank, { ...handPlank, h1: [126, 78] }], ms: 500, hold: 400 },
  sidePlank: { frames: [sideLow, sideUp], ms: 900, hold: 900 },
  mountain: { frames: [{ ...handPlank, f1: [108, 103] }, { ...handPlank, f1: [60.4, 108], f2: [105, 103] }], ms: 450, hold: 100 },
  mountainFast: { frames: [{ ...handPlank, f1: [108, 103] }, { ...handPlank, f1: [60.4, 108], f2: [105, 103] }], ms: 260, hold: 40 },
  burpee: { frames: [stand, burpSquat, burpPlank, burpSquat, burpJump], ms: 420, hold: 120, polar: true },
  jacks: { front: true, frames: [jackIn, jackOut], ms: 380, hold: 80, polar: true },
  highKnees: { frames: [kneesA, kneesB], ms: 300, hold: 40, polar: true },
  skaters: { front: true, frames: [skateA, skateB], ms: 500, hold: 150, polar: true },
};

/* ---------- výpočet kostry ---------- */
const deg = a => (a * Math.PI) / 180;
const dirv = a => [Math.cos(deg(a)), Math.sin(deg(a))];
const add = (p, v, k) => [p[0] + v[0] * k, p[1] + v[1] * k];

// Dvoučlánková končetina: z kořene k cíli, ohyb na zvolenou stranu
function ik(base, target, a, b, bend) {
  const dx = target[0] - base[0], dy = target[1] - base[1];
  const d = Math.hypot(dx, dy) || 0.001, u = [dx / d, dy / d], n = [-u[1], u[0]];
  if (d >= a + b) return [add(base, u, a), add(base, u, a + b)];
  const ca = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))), sa = Math.sqrt(1 - ca * ca);
  return [[base[0] + a * (ca * u[0] + bend * sa * n[0]), base[1] + a * (ca * u[1] + bend * sa * n[1])], [target[0], target[1]]];
}

function solvePose(p) {
  const hip = [p.x, p.y], sh = add(hip, dirv(p.t), BONE.torso), head = add(sh, dirv(p.ht ?? p.t), BONE.neck);
  const limb = (base, mid, target, a, b, bend) => (mid ? [mid, target] : ik(base, target, a, b, bend));
  const ab2 = p.front ? -1 : 1, lb2 = p.front ? 1 : -1;
  const [e1, w1] = limb(sh, p.e1, p.h1, BONE.ua, BONE.fa, 1);
  const [e2, w2] = limb(sh, p.e2, p.h2, BONE.ua, BONE.fa, ab2);
  const [k1, q1] = limb(hip, p.k1, p.f1, BONE.th, BONE.sh, -1);
  const [k2, q2] = limb(hip, p.k2, p.f2, BONE.th, BONE.sh, lb2);
  return { hip, sh, head, e1, w1, e2, w2, k1, q1, k2, q2 };
}

function prepFrame(f, front) {
  const q = { ...f, front };
  q.ht = f.ht ?? f.t;
  q.h2 = f.h2 || [f.h1[0] - 3, f.h1[1]];
  q.f2 = f.f2 || [f.f1[0] - 3, f.f1[1]];
  q._r = solvePose(q);
  return q;
}

function lerpPose(A, B, s, polar) {
  const L = (a, b) => a + (b - a) * s, P = (a, b) => [L(a[0], b[0]), L(a[1], b[1])];
  const p = { x: L(A.x, B.x), y: L(A.y, B.y), t: L(A.t, B.t), ht: L(A.ht, B.ht), front: A.front };
  const hip = [p.x, p.y], sh = add(hip, dirv(p.t), BONE.torso), bases = { sh, hip };
  for (const [k, b] of [['h1', 'sh'], ['h2', 'sh'], ['f1', 'hip'], ['f2', 'hip']]) {
    if (!polar) { p[k] = P(A[k], B[k]); continue; }
    // Švihy (paže nahoru, skoky) po oblouku, ne napříč
    const va = [A[k][0] - A._r[b][0], A[k][1] - A._r[b][1]], vb = [B[k][0] - B._r[b][0], B[k][1] - B._r[b][1]];
    const aa = Math.atan2(va[1], va[0]); let da = Math.atan2(vb[1], vb[0]) - aa;
    if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
    const ang = aa + da * s, r = L(Math.hypot(va[0], va[1]), Math.hypot(vb[0], vb[1]));
    p[k] = [bases[b][0] + r * Math.cos(ang), bases[b][1] + r * Math.sin(ang)];
  }
  for (const j of ['e1', 'e2', 'k1', 'k2']) if (A[j] || B[j]) p[j] = P(A._r[j], B._r[j]);
  return p;
}

/* ---------- vykreslení ---------- */
const prepAnim = an => an._f || (an._f = an.frames.map(f => prepFrame(f, !!an.front)));

// Výřez podle toho, kudy se panáček pohybuje (ať není v okénku malý)
function animBox(an) {
  if (an._box) return an._box;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9;
  for (const f of prepAnim(an)) {
    for (const p of Object.values(f._r)) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); }
    y0 = Math.min(y0, f._r.head[1] - 6);
  }
  for (const pr of an.props || []) { x0 = Math.min(x0, pr.x - 14); x1 = Math.max(x1, pr.x + 22); if (pr.t === 'chair') y0 = Math.min(y0, 60); }
  const pad = 10, y1 = FIG_FLOOR + 6;
  y0 -= pad; x0 -= pad; x1 += pad;
  const h = y1 - y0, w = Math.max(x1 - x0, h * 1.6), cx = (x0 + x1) / 2;
  return (an._box = [cx - w / 2, y0, w, h].map(v => +v.toFixed(1)));
}

function figSVG(anim, color) {
  const an = ANIMS[anim]; if (!an) return '';
  const [bx, by, bw, bh] = animBox(an);
  let props = '';
  for (const pr of an.props || []) {
    if (pr.t === 'board') props += `<rect class="prop" x="${pr.x - 14}" y="103" width="28" height="5" rx="1.5"/><rect x="${pr.x - 6}" y="99.5" width="12" height="4" rx="1.5" style="fill:${color || '#9198A3'}"/>`;
    if (pr.t === 'chair') props += `<path class="chair" d="M${pr.x} 60V108M${pr.x} 87H${pr.x + 22}M${pr.x + 20} 87V108"/>`;
  }
  return `<svg class="fig${an.front ? ' front' : ''}" viewBox="${bx} ${by} ${bw} ${bh}" data-anim="${anim}" aria-hidden="true">
    <line class="floor" x1="${bx + 4}" y1="108.5" x2="${bx + bw - 4}" y2="108.5"/>${props}
    <polyline class="far" data-j="a2"/><polyline class="far" data-j="l2"/>
    <polyline data-j="body"/><circle class="head" r="6" data-j="head"/>
    <polyline data-j="l1"/><polyline data-j="a1"/>
  </svg>`;
}

const REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = s => (s < 0.5 ? 2 * s * s : 1 - Math.pow(-2 * s + 2, 2) / 2);
const pt = p => `${p[0].toFixed(1)},${Math.min(p[1], FIG_FLOOR).toFixed(1)}`;

function drawFig(svg, now) {
  const an = ANIMS[svg.dataset.anim]; if (!an) return;
  const F = prepAnim(an);
  const ms = an.ms || 900, hold = an.hold ?? 250, seg = ms + hold, n = F.length;
  let i = n > 1 ? 1 : 0, s = 0;
  if (!REDUCED) {
    const tt = now % (seg * n); i = Math.floor(tt / seg);
    const loc = tt - i * seg; s = loc < hold ? 0 : ease((loc - hold) / ms);
  }
  const r = solvePose(lerpPose(F[i], F[(i + 1) % n], s, an.polar));
  const j = svg._j || (svg._j = Object.fromEntries([...svg.querySelectorAll('[data-j]')].map(e => [e.dataset.j, e])));
  j.body.setAttribute('points', `${pt(r.hip)} ${pt(r.sh)}`);
  j.a1.setAttribute('points', `${pt(r.sh)} ${pt(r.e1)} ${pt(r.w1)}`);
  j.a2.setAttribute('points', `${pt(r.sh)} ${pt(r.e2)} ${pt(r.w2)}`);
  j.l1.setAttribute('points', `${pt(r.hip)} ${pt(r.k1)} ${pt(r.q1)}`);
  j.l2.setAttribute('points', `${pt(r.hip)} ${pt(r.k2)} ${pt(r.q2)}`);
  j.head.setAttribute('cx', r.head[0].toFixed(1));
  j.head.setAttribute('cy', Math.min(r.head[1], FIG_FLOOR - 6).toFixed(1));
}

function drawFigs(now = performance.now()) {
  document.querySelectorAll('svg.fig').forEach(svg => drawFig(svg, now));
}
(function loop(now) { drawFigs(now); requestAnimationFrame(loop); })(performance.now());

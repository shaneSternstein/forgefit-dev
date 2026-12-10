// Body figure engine. Draws the anatomy figure (src/body/bodies.json, from react-native-body-highlighter, MIT; see NOTICE.txt)
// so it follows tape measurements. There is no build slider:
//  1. each tape site is placed on a lean / medium / muscular scale for the person's height and sex (levelOf)
//  2. a change at a site is shared out across the muscles under it (SHARE, or the person's training split) (levels)
//  3. a width lattice follows the site levels, and every muscle is resized about where it attaches and grows the way it really fills out (deform)
// The scales and sculpts are estimates, not from a study. Muscles with no tape site (back, glutes, hamstrings) are shared from the site next to them and labelled as an estimate.
import BODIES from './bodies.json';
import { emit, pointsOf } from './path.js';

export const REF_H = { m: 70, f: 65 }; // reference height in inches for the scales below
// lean / medium / muscular tape size (inches) at the reference height
export const SCALE = {
  m: { neck: [14, 15.5, 17.5], shoulders: [44, 48, 54], chest: [36, 40, 46], waist: [30, 32, 34], hips: [35, 38, 41], arm: [12, 14, 17], thigh: [20, 23, 26.5], calf: [13.5, 15, 17] },
  f: { neck: [12, 13, 14.5], shoulders: [37, 40, 45], chest: [27.5, 29.5, 32.5], waist: [25, 28, 30], hips: [35, 38, 41], arm: [9.5, 11, 14], thigh: [19, 22, 25.5], calf: [12.5, 14, 16] }
};
// Tape sites: [id, label, number of sides]. Women's chest is measured under the bust (it drives the chest and back muscles); bust is recorded only.
export const SITES = {
  m: [['neck', 'Neck', 1], ['shoulders', 'Shoulders', 1], ['chest', 'Chest', 1], ['waist', 'Waist', 1], ['hips', 'Hips', 1], ['arm', 'Arm', 2], ['thigh', 'Thigh', 2], ['calf', 'Calf', 2]],
  f: [['neck', 'Neck', 1], ['shoulders', 'Shoulders', 1], ['chest', 'Under bust', 1], ['bust', 'Bust', 1], ['waist', 'Waist', 1], ['hips', 'Hips', 1], ['arm', 'Arm', 2], ['thigh', 'Thigh', 2], ['calf', 'Calf', 2]]
};
export const ALL_SITES = ['neck', 'shoulders', 'chest', 'bust', 'waist', 'hips', 'arm', 'thigh', 'calf'];
export const PAIRED = new Set(['arm', 'thigh', 'calf']);
export const RECORDED_ONLY = new Set(['bust']);
// which muscles sit under each tape site, and their typical share of a change there
export const SHARE = {
  arm: { biceps: .45, triceps: .45, forearm: .10 }, thigh: { quadriceps: .6, hamstring: .25, adductors: .15 }, calf: { calves: .7, tibialis: .3 },
  shoulders: { deltoids: .7, 'upper-back': .15, trapezius: .15 }, chest: { chest: .8, 'upper-back': .2 }, neck: { neck: 1 }, hips: { gluteal: 1 }
};
export const OUTLINE_ONLY = new Set(['abs', 'obliques', 'lower-back']); // waist and hips change the outline, never count as muscle growth
export const NAMES = { chest: 'Chest', deltoids: 'Shoulders (delts)', trapezius: 'Traps', 'upper-back': 'Upper back and lats', 'lower-back': 'Lower back', biceps: 'Biceps', triceps: 'Triceps', forearm: 'Forearm', abs: 'Abs', obliques: 'Obliques', quadriceps: 'Quads', hamstring: 'Hamstrings', adductors: 'Adductors', gluteal: 'Glutes', calves: 'Calves', tibialis: 'Shins (tibialis)', neck: 'Neck' };
export const TAPPABLE = Object.keys(NAMES);
export const SITE_NAME = { arm: 'Arm', thigh: 'Thigh', calf: 'Calf', shoulders: 'Shoulders', chest: 'Chest', hips: 'Hips', neck: 'Neck', waist: 'Waist', bust: 'Bust' };
export const siteOf = mu => { for (const s in SHARE) if (SHARE[s][mu] != null) return s; return OUTLINE_ONLY.has(mu) ? 'waist' : null; };
// per-muscle size at lean / muscular (medium = the source drawing); women's top end is bigger so strong women can grow large muscles
const MSZ = {
  m: { chest: [.88, 1.12], deltoids: [.86, 1.16], trapezius: [.88, 1.1], 'upper-back': [.9, 1.12], biceps: [.84, 1.22], triceps: [.86, 1.2], forearm: [.9, 1.12], quadriceps: [.9, 1.12], hamstring: [.92, 1.1], gluteal: [.94, 1.06], calves: [.9, 1.16], tibialis: [.94, 1.06], adductors: [.94, 1.06], abs: [.97, 1.0], obliques: [.95, 1.0], 'lower-back': [.96, 1.02], neck: [.9, 1.28] },
  f: { chest: [.92, 1.14], deltoids: [.88, 1.22], trapezius: [.9, 1.14], 'upper-back': [.92, 1.14], biceps: [.86, 1.26], triceps: [.88, 1.24], forearm: [.92, 1.14], quadriceps: [.92, 1.16], hamstring: [.94, 1.14], gluteal: [.95, 1.1], calves: [.92, 1.18], tibialis: [.95, 1.08], adductors: [.95, 1.08], abs: [.98, 1.02], obliques: [.96, 1.0], 'lower-back': [.97, 1.02], neck: [.92, 1.22] }
};
// sculpt per muscle: [anchor, growth direction, strength]. The anchor is where it attaches, as a fraction of its box (x: 0 = side nearest the body's centre line, 1 = outer side; y: 0 top, 1 bottom);
// the direction is which way it fills out (lateral, down).
export const SCULPT = {
  chest: [[.05, .3], [.5, .85], 1.3], deltoids: [[.25, .08], [1, .35], 1.5], biceps: [[.5, .04], [.55, .4], 1.5], triceps: [[.5, .04], [1, .25], 1.4], forearm: [[.5, 1], [.7, -.75], 1.2],
  'upper-back': [[0, .12], [1, .15], 1.5], trapezius: [[0, .7], [.8, -.45], .9], quadriceps: [[.5, .03], [1, .45], 1.1], hamstring: [[.5, .03], [.45, .6], 1.2], gluteal: [[.15, .1], [.7, .5], 1.0],
  calves: [[.5, .04], [.5, .3], 1.1], tibialis: [[.5, .03], [.9, .3], 1.0], adductors: [[0, .05], [-.4, .5], 1.0], neck: [[.5, 1], [1, -.2], 1.2], abs: [[.5, .5], [1, 0], .3], obliques: [[.1, .5], [1, .1], .6], 'lower-back': [[0, .5], [1, 0], .6]
};
// width lattice: band heights (fraction of body height), the tape site that drives each band, and the width at lean / muscular
// The arm hangs from the shoulder, so every arm muscle shifts sideways by the shoulder-level width, not by the torso width beside it (a wide chest with thin arms used to leave the arm floating away from the shoulder).
const ARM = new Set(['deltoids', 'biceps', 'triceps', 'forearm']);
const KF = [.09, .16, .23, .34, .41, .47, .57, .69, .79, .92];
const KSITE = ['neck', 'shoulders', 'chest', 'waist', 'waist|hips', 'hips', 'thigh', 'knee', 'calf', 'ankle'];
const LAT = {
  m: [[.92, .86, .88, .94, .95, .94, .88, .97, .9, .98], [1.06, 1.14, 1.1, 1.04, 1.03, 1.04, 1.1, 1.02, 1.08, 1.0]],
  f: [[.94, .9, .92, .92, .95, .95, .9, .97, .92, .98], [1.08, 1.16, 1.12, 1.04, 1.03, 1.05, 1.13, 1.02, 1.1, 1.0]]
};
const lerpN = (a, b, k) => a + (b - a) * k;
const tri = (arr, L) => L <= .5 ? lerpN(arr[0], 1, L * 2) : lerpN(1, arr[1], (L - .5) * 2); // lean..1..muscular, runs a little past the ends
const fin = v => typeof v === 'number' && isFinite(v);

// Where a tape reading sits on the lean (0) / medium (.5) / muscular (1) scale for this person's height. Clamped to -.2..1.3 so a wild typo cannot break the figure.
export function levelOf(sex, site, inches, height) {
  const s = SCALE[sex] && SCALE[sex][site]; if (!s || !fin(inches)) return .5;
  const h = fin(height) && height > 40 && height < 96 ? height : REF_H[sex], k = h / REF_H[sex], a = s[0] * k, b = s[1] * k, c = s[2] * k;
  const L = inches <= b ? .5 * (inches - a) / (b - a) : .5 + .5 * (inches - b) / (c - b);
  return Math.max(-.2, Math.min(1.3, L));
}
const avg = (a, b) => Array.isArray(a) || Array.isArray(b) ? [0, 1].map(i => ((Array.isArray(a) ? a[i] : a) + (Array.isArray(b) ? b[i] : b)) / 2) : (a + b) / 2;
// Levels for every site and muscle.
//  m = measurements now {site: inches | [left, right]}, m0 = start measurements, split = training shares {site:{muscle:share}} or null, ex = exaggerate change (1-4)
//  returns {site, mus, unmeasured}: unmeasured = muscles whose tape site has no reading (drawn dashed and left at medium)
export function levels(sex, height, m, m0, split, ex = 1) {
  const site = {}, mus = {}, missing = new Set(); for (const s in SHARE) if (m[s] == null) missing.add(s);
  const lv = (s, v) => levelOf(sex, s, v, height), x = fin(ex) && ex > 0 ? ex : 1;
  for (const s in m) {
    if (!SCALE[sex][s] || m[s] == null) continue; const v = m[s], v0 = m0[s] == null ? m[s] : m0[s];
    site[s] = Array.isArray(v) ? [0, 1].map(i => { const a = Array.isArray(v0) ? v0[i] : v0; return lv(s, a) + (lv(s, v[i]) - lv(s, a)) * x; }) : lv(s, Array.isArray(v0) ? (v0[0] + v0[1]) / 2 : v0) + (lv(s, v) - lv(s, Array.isArray(v0) ? (v0[0] + v0[1]) / 2 : v0)) * x;
  }
  for (const s in SHARE) {
    if (site[s] == null) continue; const sh = SHARE[s], tr = split && split[s] ? split[s] : sh, base = m0[s] == null ? m[s] : m0[s];
    for (const mu in sh) {
      const f = (tr[mu] != null ? tr[mu] : sh[mu]) / sh[mu];
      const one = i => { const L = Array.isArray(site[s]) ? site[s][i] : site[s], b = Array.isArray(base) ? base[i] : base, L0 = lv(s, b); return L0 + (L - L0) * f; };
      const val = Array.isArray(site[s]) ? [one(0), one(1)] : one(0);
      mus[mu] = mus[mu] == null ? val : avg(mus[mu], val);
    }
  }
  const unmeasured = new Set(); for (const s of missing) for (const mu in SHARE[s]) if (mus[mu] == null) unmeasured.add(mu);
  return { site, mus, unmeasured };
}

// bounds of one body drawing, cached
const BOXES = {};
export function bodyBox(k) {
  if (BOXES[k]) return BOXES[k]; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const p of BODIES[k]) for (const arr of [p.l, p.r, p.c]) for (const sg of arr) for (const q of pointsOf(sg)) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
  return BOXES[k] = { x0, x1, y0, y1, cx: (x0 + x1) / 2 };
}
// Moves every point of every muscle. o: {sex 'm'|'f', view 'front'|'back', lv}. Returns {parts: [{s, side, d}], vb}.
export function deform(o) {
  const sex = o.sex === 'f' ? 'f' : 'm', k = sex + (o.view === 'front' ? 'f' : 'b'), B = bodyBox(k), H = B.y1 - B.y0, L = o.lv;
  const sv = (s, side) => { if (s === 'knee' || s === 'ankle') return .5; if (s.includes('|')) return s.split('|').reduce((a, x) => a + sv(x, side), 0) / 2; const v = L.site[s]; return v == null ? .5 : Array.isArray(v) ? v[side] : v; };
  const W = [0, 1].map(side => KF.map((_, i) => tri([LAT[sex][0][i], LAT[sex][1][i]], sv(KSITE[i], side))));
  const wAt = (w, y) => { const f = (y - B.y0) / H; if (f <= KF[0]) return w[0]; for (let i = 1; i < KF.length; i++) if (f <= KF[i]) { const t = (f - KF[i - 1]) / (KF[i] - KF[i - 1]), s = t * t * (3 - 2 * t); return lerpN(w[i - 1], w[i], s); } return w[w.length - 1]; };
  const parts = [];
  for (const p of BODIES[k]) {
    const ms = MSZ[sex][p.s], sc = SCULPT[p.s];
    for (const [arr, side0] of [[p.l, 0], [p.r, 1], [p.c, -1]]) for (const sg of arr) {
      const side = side0 < 0 ? 0 : side0; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const q of pointsOf(sg)) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
      const out = ((x0 + x1) / 2 >= B.cx) ? 1 : -1;
      let Lm = L.mus[p.s]; Lm = Lm == null ? (OUTLINE_ONLY.has(p.s) ? sv('waist', side) : .5) : Array.isArray(Lm) ? Lm[side] : Lm;
      const size = ms ? tri(ms, Lm) : 1; let A = [(x0 + x1) / 2, (y0 + y1) / 2], bias = [0, 0], beta = 0;
      if (sc) { const ax = out > 0 ? x0 + (x1 - x0) * sc[0][0] : x1 - (x1 - x0) * sc[0][0]; A = [ax, y0 + (y1 - y0) * sc[0][1]]; const bl = Math.hypot(sc[1][0], sc[1][1]) || 1; bias = [sc[1][0] / bl * out, sc[1][1] / bl]; beta = sc[2]; }
      const f = (x, y) => {
        const rx = x - A[0], ry = y - A[1], r = Math.hypot(rx, ry) || 1, dot = Math.max(0, (rx * bias[0] + ry * bias[1]) / r), w = (1 + beta * dot) / (1 + beta * .5);
        const s = 1 + (size - 1) * w, mx = A[0] + rx * s, my = A[1] + ry * (1 + (s - 1) * .6); return [B.cx + (mx - B.cx) * (ARM.has(p.s) ? wAt(W[side], B.y0 + H * .16) : wAt(W[side], my)), my];
      };
      parts.push({ s: p.s, side, d: emit(sg, f) });
    }
  }
  const F = bodyBox(sex + 'f'), FW = Math.max(F.x1 - F.x0, B.x1 - B.x0) * 1.22 + 60, FH = F.y1 - F.y0 + 40, vy = F.y0 - 20 + (B.y1 - F.y1);
  return { parts, vb: `${(B.cx - FW / 2).toFixed(0)} ${vy.toFixed(0)} ${FW.toFixed(0)} ${FH.toFixed(0)}` };
}
// plain head (no hair) for every view, sized from the front drawing, feet aligned between views
export function headFor(o) {
  const sex = o.sex === 'f' ? 'f' : 'm', F = bodyBox(sex + 'f'), Bb = bodyBox(sex + (o.view === 'front' ? 'f' : 'b')), H = F.y1 - F.y0;
  const rx = H * (sex === 'f' ? .036 : .04), ry = H * (sex === 'f' ? .05 : .054), cy = F.y0 + ry + H * .004 + (Bb.y1 - F.y1);
  return { cx: Bb.cx, cy, rx, ry };
}
// Head outline (not an egg): cranium, a jaw that tapers to a chin (front) or a rounded back of head with a nape (back), plus small ears.
// Drawn from the same box headFor gives (cx, cy, rx, ry), so nothing else on the figure moves.
export function headPath(o) {
  const h = headFor(o), f = o.sex === 'f', P = (x, y) => (h.cx + x * h.rx).toFixed(1) + ' ' + (h.cy + y * h.ry).toFixed(1);
  const S = L => L.map(s => s[0] === 'Z' ? 'Z' : s[0] + s.slice(1).map(q => P(q[0], q[1])).join(' ')).join('');
  let d;
  if (o.view === 'front') {
    const jx = f ? .78 : .86, cw = f ? .26 : .34, ty = -.2;
    d = S([['M', [0, -1]], ['C', [.58, -1], [1, -.72], [1, ty]], ['C', [1, .18], [jx + .08, .36], [jx, .5]], ['C', [jx - .08, .72], [cw + .22, .97], [cw, .99]], ['Q', [cw / 2, 1], [0, 1]], ['Q', [-cw / 2, 1], [-cw, .99]], ['C', [-cw - .22, .97], [-jx + .08, .72], [-jx, .5]], ['C', [-jx - .08, .36], [-1, .18], [-1, ty]], ['C', [-1, -.72], [-.58, -1], [0, -1]], ['Z']]);
  } else {
    d = S([['M', [0, -1]], ['C', [.6, -1], [1, -.72], [1, -.2]], ['C', [1, .2], [.94, .46], [.8, .66]], ['C', [.68, .82], [.5, .97], [.3, 1]], ['Q', [.15, 1.01], [0, 1.01]], ['Q', [-.15, 1.01], [-.3, 1]], ['C', [-.5, .97], [-.68, .82], [-.8, .66]], ['C', [-.94, .46], [-1, .2], [-1, -.2]], ['C', [-1, -.72], [-.6, -1], [0, -1]], ['Z']]);
  }
  const ear = x => ({ cx: +(h.cx + x * h.rx).toFixed(1), cy: +(h.cy + .02 * h.ry).toFixed(1), rx: +(h.rx * .1).toFixed(1), ry: +(h.ry * .2).toFixed(1) });
  return { d, ears: [ear(-1), ear(1)] };
}
export const HEAT_RAMP = [[0, [74, 42, 51]], [.3, [176, 28, 48]], [.65, [240, 64, 47]], [1, [255, 122, 42]]];
export function heatCol(h) {
  if (h == null || !fin(h) || h <= 0.02) return '#3A3A42';
  for (let i = 1; i < HEAT_RAMP.length; i++) if (h <= HEAT_RAMP[i][0]) { const k = (h - HEAT_RAMP[i - 1][0]) / (HEAT_RAMP[i][0] - HEAT_RAMP[i - 1][0]), a = HEAT_RAMP[i - 1][1], b = HEAT_RAMP[i][1]; return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * k)).join(',')})`; }
  return '#FF7A2A';
}
export const NEUTRAL = new Set(['head', 'hair', 'knees', 'ankles', 'feet', 'neck']);
// "Growth" colour: how far each muscle's level moved since the start, 0..1 (22 points of level = full colour). Outline-only regions are never coloured.
export function growthHeat(lv, lv0) {
  const h = {};
  for (const mu in lv.mus) {
    if (OUTLINE_ONLY.has(mu)) continue; const a = lv.mus[mu], b = lv0.mus[mu] == null ? a : lv0.mus[mu], c = x => Math.max(0, Math.min(1, x / .22));
    h[mu] = Array.isArray(a) ? [0, 1].map(i => c(a[i] - (Array.isArray(b) ? b[i] : b))) : c(a - (Array.isArray(b) ? (b[0] + b[1]) / 2 : b));
  }
  return h;
}
// Plain level words with steady labels: a label only changes once the level is clearly past the boundary (hysteresis), so it does not flicker while dragging.
export const WORDS = ['Lean', 'Lean to medium', 'Medium', 'Medium to muscular', 'Muscular'];
export function levelIndex(L, prev) {
  const v = fin(L) ? L : .5, idx = Math.max(0, Math.min(4, Math.floor(v / .2 + 1e-9)));
  if (prev != null && prev !== idx) { const edge = prev < idx ? (prev + 1) * .2 : prev * .2; if (Math.abs(v - edge) < .04) return prev; }
  return idx;
}
// A step along the timeline: levels at the two nearest dates, blended.
export const lerpMeas = (a, b, k) => {
  const o = {};
  for (const s of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[s] == null ? b[s] : a[s], y = b[s] == null ? a[s] : b[s];
    o[s] = Array.isArray(x) || Array.isArray(y) ? [0, 1].map(i => lerpN(Array.isArray(x) ? x[i] : x, Array.isArray(y) ? y[i] : y, k)) : lerpN(x, y, k);
  }
  return o;
};

// Warm-up (dynamic) and cool-down (static) stretches, picked from the muscles a day works.
// Library: src/stretchLibrary.js (free-exercise-db, Unlicense). Per-day state (checked, swapped, added, skipped) lives in the day's draft under `stretch`.
import { STRETCH_LIBRARY } from './stretchLibrary.js';

export const STRETCH_DEFAULTS = { warm: true, cool: true, auto: true, dynSecs: 30, holdSecs: 30, count: 4, foam: false };
export const stretchCfg = settings => ({ ...STRETCH_DEFAULTS, ...((settings && settings.stretch) || {}) });
export const SWITCH_SECS = 3;

const BY_ID = {}; STRETCH_LIBRARY.forEach(s => { BY_ID[s.id] = s; });
export const stretchById = id => BY_ID[id] || null;
// Stable order for first picks; anything not listed follows alphabetically. Moves that need a bar or chair come last.
const PRI = ['Arm Circles', 'Dynamic Chest Stretch', 'Elbow Circles', 'Shoulder Circles', 'Dynamic Back Stretch', 'Torso Rotation', 'Windmills', "World's Greatest Stretch", 'Inchworm', 'Groiners', 'Sit Squats', 'Standing Hip Circles', 'Front Leg Raises', 'Side Leg Raises', 'Ankle Circles', 'Wrist Circles',
  'Elbows Back', 'Triceps Stretch', 'Tricep Side Stretch', 'Shoulder Stretch', 'Upward Stretch', 'Standing Biceps Stretch', "Child's Pose", 'Cat Stretch', 'Middle Back Stretch', 'Upper Back Stretch', 'Hug Knees To Chest', 'Quad Stretch', 'Hamstring Stretch', 'Seated Floor Hamstring Stretch', 'Standing Gastrocnemius Calf Stretch', 'Knee Across The Body', 'Kneeling Hip Flexor'];
// Circles go one way, then the other (arm, shoulder, elbow, wrist, ankle, knee, hip).
// One-leg warm-ups are done on each side (the generated library has no side flag for dynamic moves, so they are named here).
export const ONE_SIDED = new Set(['Ankle Circles', 'Knee Circles', 'Front Leg Raises', 'Rear Leg Raises', 'Side Leg Raises', 'Crossover Reverse Lunge', 'Split Squats']);
export const isOneSided = s => s.k === 'd' && ONE_SIDED.has(s.n);
export const hasDir = s => s.k === 'd' && /circles$/i.test(s.n) && !s.side && !isOneSided(s);
const rank = (s, group) => { const i = PRI.indexOf(s.n); return (s.eq ? 2000 : 0) + (group && s.g[0] !== group ? 500 : 0) + (i < 0 ? 300 : i); };
const inKind = (s, kind, cfg) => kind === 'w' ? s.k === 'd' : (s.k === 's' || (s.k === 'f' && cfg.foam));
export const candidates = (kind, cfg, group) => STRETCH_LIBRARY.filter(s => inKind(s, kind, cfg) && (!group || s.g.includes(group))).sort((a, b) => rank(a, group) - rank(b, group) || a.n.localeCompare(b.n));
const GENERAL = { w: ['Arm Circles', 'Shoulder Circles', 'Torso Rotation', 'Windmills', 'Standing Hip Circles'], c: ["Child's Pose", 'Cat Stretch', 'Hug Knees To Chest', 'Knee Across The Body'] };

// groups: muscle group names or { name, w } (w = share of the day's work), heaviest first. Slots are shared out by that share (a back day gets more back stretches
// than biceps ones); the picks are then dealt out one muscle at a time. Anything left over is filled with general moves.
export function slotsFor(groups, count) {
  const gs = (groups || []).map(g => typeof g === 'string' ? { name: g, w: 1 } : { name: g.name, w: g.w > 0 ? g.w : 0 }).filter(g => g.w > 0);
  const tot = gs.reduce((a, g) => a + g.w, 0); if (!tot) return [];
  const q = gs.map(g => ({ name: g.name, share: g.w / tot, n: Math.floor(count * g.w / tot), rem: count * g.w / tot - Math.floor(count * g.w / tot) }));
  let left = count - q.reduce((a, g) => a + g.n, 0);
  [...q].sort((a, b) => b.rem - a.rem).forEach(g => { if (left > 0) { g.n++; left--; } });
  q.forEach(g => { if (g.share >= 0.15 && g.n === 0) { const d = q.filter(x => x.n >= 2).sort((a, b) => b.n - a.n)[0]; if (d) { d.n--; g.n++; } } });
  return q.filter(g => g.n > 0);
}
export function pickStretches(groups, kind, cfg, count = cfg.count) {
  const out = [], seen = new Set(), sl = slotsFor(groups, count), pools = sl.map(g => candidates(kind, cfg, g.name));
  for (let pass = 0; pass < count; pass++) sl.forEach((g, k) => {
    if (out.length >= count || pass >= g.n) return; const s = pools[k].find(c => !seen.has(c.id)); if (s) { seen.add(s.id); out.push(s); }
  });
  // a muscle that ran out of its own stretches lends its slot to the next muscle
  for (let pass = 0; out.length < count && pass < 6; pass++) pools.forEach(p => { if (out.length >= count) return; const s = p.find(c => !seen.has(c.id)); if (s) { seen.add(s.id); out.push(s); } });
  GENERAL[kind].forEach(n => { if (out.length >= count) return; const s = STRETCH_LIBRARY.find(c => c.n === n && inKind(c, kind, cfg) && !seen.has(c.id)); if (s) { seen.add(s.id); out.push(s); } });
  return out;
}
// Another stretch for the same muscle: the next candidate that is not already in the list.
export function swapFor(item, kind, currentIds, cfg) {
  const cur = new Set(currentIds);
  for (const g of item.g) { const p = candidates(kind, cfg, g), at = p.findIndex(c => c.id === item.id), rest = p.slice(at + 1).concat(p.slice(0, Math.max(at, 0))); const s = rest.find(c => !cur.has(c.id)); if (s) return s; }
  return null;
}

// What the card shows: the picked list with this day's swaps and additions applied, minus nothing (checked ones stay, ticked).
export function stretchList(groups, kind, cfg, st) {
  const s = st || {}, swap = s.swap || {}, base = pickStretches(groups, kind, cfg).map(x => BY_ID[swap[x.id]] || x);
  const ids = new Set(base.map(x => x.id)); (s.add || []).forEach(id => { if (BY_ID[id] && !ids.has(id)) { ids.add(id); base.push(BY_ID[id]); } });
  return base;
}
export const secsFor = (item, kind, cfg) => item.k === 'd' ? cfg.dynSecs : cfg.holdSecs;
export const DIR_MIN = 10;
export const dirSecs = (item, cfg) => Math.max(DIR_MIN, Math.round(cfg.dynSecs / 2));
export const doseText = (item, kind, cfg) => isOneSided(item) ? (/circles$/i.test(item.n) ? dirSecs(item, cfg) + ' s each way, each side' : secsFor(item, kind, cfg) + ' s each side') : hasDir(item) ? dirSecs(item, cfg) + ' s each way' : secsFor(item, kind, cfg) + ' s' + (item.side && item.k !== 'd' ? ' each side' : '');
// Player steps: one per stretch, two (left then right) for one-sided holds.
export function stepsOf(items, kind, cfg) {
  const out = [];
  items.forEach((it, idx) => { const secs = secsFor(it, kind, cfg); if (isOneSided(it)) { if (/circles$/i.test(it.n)) { const d = dirSecs(it, cfg); ['Left', 'Right'].forEach(sd => ['forward', 'backward'].forEach(w => out.push({ id: it.id, idx, secs: d, side: sd + ' · ' + w, dir: true }))); } else { out.push({ id: it.id, idx, secs, side: 'Left' }); out.push({ id: it.id, idx, secs, side: 'Right' }); } } else if (hasDir(it)) { const d = dirSecs(it, cfg); out.push({ id: it.id, idx, secs: d, side: 'Forward', dir: true }); out.push({ id: it.id, idx, secs: d, side: 'Backward', dir: true }); } else if (it.side && it.k !== 'd') { out.push({ id: it.id, idx, secs, side: 'Left' }); out.push({ id: it.id, idx, secs, side: 'Right' }); } else out.push({ id: it.id, idx, secs, side: null }); });
  return out;
}
export const minutesOf = (items, kind, cfg) => Math.max(1, Math.round(stepsOf(items, kind, cfg).reduce((a, s) => a + s.secs + 3, 0) / 60));

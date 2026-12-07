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
const rank = s => { const i = PRI.indexOf(s.n); return (s.eq ? 1000 : 0) + (i < 0 ? 500 : i); };
const inKind = (s, kind, cfg) => kind === 'w' ? s.k === 'd' : (s.k === 's' || (s.k === 'f' && cfg.foam));
export const candidates = (kind, cfg, group) => STRETCH_LIBRARY.filter(s => inKind(s, kind, cfg) && (!group || s.g.includes(group))).sort((a, b) => rank(a) - rank(b) || a.n.localeCompare(b.n));
const GENERAL = { w: ['Arm Circles', 'Shoulder Circles', 'Torso Rotation', 'Windmills', 'Standing Hip Circles'], c: ["Child's Pose", 'Cat Stretch', 'Hug Knees To Chest', 'Knee Across The Body'] };

// groups: muscle group names, heaviest first. Takes one stretch per group in turn until `count` is reached, then falls back to general ones.
export function pickStretches(groups, kind, cfg, count = cfg.count) {
  const out = [], seen = new Set(), pools = (groups || []).map(g => candidates(kind, cfg, g));
  for (let pass = 0; out.length < count && pass < 6; pass++) pools.forEach(p => {
    if (out.length >= count) return; const s = p.find(c => !seen.has(c.id)); if (s) { seen.add(s.id); out.push(s); }
  });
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
export const doseText = (item, kind, cfg) => secsFor(item, kind, cfg) + ' s' + (item.side && item.k !== 'd' ? ' each side' : '');
// Player steps: one per stretch, two (left then right) for one-sided holds.
export function stepsOf(items, kind, cfg) {
  const out = [];
  items.forEach((it, idx) => { const secs = secsFor(it, kind, cfg); if (it.side && it.k !== 'd') { out.push({ id: it.id, idx, secs, side: 'Left' }); out.push({ id: it.id, idx, secs, side: 'Right' }); } else out.push({ id: it.id, idx, secs, side: null }); });
  return out;
}
export const minutesOf = (items, kind, cfg) => Math.max(1, Math.round(stepsOf(items, kind, cfg).reduce((a, s) => a + s.secs + 3, 0) / 60));

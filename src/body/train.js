// Training data for the body figure, read from the balance engine (logged sets, weighted by the muscle table).
//  split: how a change at each tape site is shared between the muscles under it, from the last 12 weeks of sets (blended with the typical shares so one lopsided month cannot take it to an extreme)
//  week:  this week's weighted sets per muscle, 0..1, for the "This week" colour
import { ffBalance } from '../balance.js';
import { SHARE } from './engine.js';
import { addDays, getToday, startOfWeek } from '../utils.js';

// muscle table column -> figure muscle
export const COL_TO_SLUG = {
  'Upper chest': 'chest', 'Mid chest': 'chest', 'Lower chest': 'chest', Lats: 'upper-back', 'Mid-back': 'upper-back', 'Lower back': 'lower-back', Traps: 'trapezius', Neck: 'neck',
  'Front delt': 'deltoids', 'Side delt': 'deltoids', 'Rear delt': 'deltoids', 'Biceps long': 'biceps', 'Biceps short': 'biceps', Brachialis: 'biceps', Forearms: 'forearm',
  'Triceps long': 'triceps', 'Triceps lateral': 'triceps', 'Triceps medial': 'triceps', Abs: 'abs', Obliques: 'obliques', 'Rectus femoris': 'quadriceps', Vasti: 'quadriceps', Adductors: 'adductors',
  Hamstrings: 'hamstring', 'Glute max': 'gluteal', 'Glute med': 'gluteal', Gastrocnemius: 'calves', Soleus: 'calves'
};
export const WEEK_FULL = 10, BLEND = .6, MIN_SETS = 4;
// weighted sets per figure muscle over a date range
export function setsBySlug(settings, days, overrides, phases, sessions, range) {
  const out = {};
  try {
    const bal = ffBalance('All', 0, settings, days, overrides, phases, sessions, range);
    bal.groups.forEach(g => g.rows.forEach(r => { const s = COL_TO_SLUG[r.name]; if (s && r.actVal > 0) out[s] = (out[s] || 0) + r.actVal; }));
  } catch (e) {}
  return out;
}
// shares from set counts: null for a site with too few sets to say anything
export function splitFromSets(sets) {
  const split = {};
  for (const site in SHARE) {
    const sh = SHARE[site], mus = Object.keys(sh), tot = mus.reduce((a, m) => a + (sets[m] || 0), 0);
    if (mus.length < 2 || tot < MIN_SETS) continue;
    const raw = {}; let sum = 0; mus.forEach(m => { raw[m] = BLEND * (sets[m] || 0) / tot + (1 - BLEND) * sh[m]; sum += raw[m]; });
    split[site] = {}; mus.forEach(m => { split[site][m] = raw[m] / sum; });
  }
  return split;
}
export const weekHeat = sets => { const h = {}; for (const m in sets) h[m] = Math.max(0, Math.min(1, sets[m] / WEEK_FULL)); return h; };
export function trainingModel(settings, days, overrides, phases, sessions) {
  const end = getToday(), wk = startOfWeek(end);
  const long = setsBySlug(settings, days, overrides, phases, sessions, { start: addDays(end, -83), end });
  const week = setsBySlug(settings, days, overrides, phases, sessions, { start: wk, end: addDays(wk, 6) });
  const total = Object.values(long).reduce((a, v) => a + v, 0);
  return { split: splitFromSets(long), week: weekHeat(week), weekSets: week, hasTraining: total > 0 };
}

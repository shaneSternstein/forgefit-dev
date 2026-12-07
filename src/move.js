// Move a session to another day. No React here.
// A day entry is { rest, day:{id,label,type,color}, exercises, cardio }. Moving swaps two entries: moving onto a rest day is a swap with it.
// 'week' writes per-date overrides (ovr.day / ovr.rest + exercises + cardio). 'every' swaps the two weekday entries in the program from that week on,
// moves later date overrides along, and freezes earlier weeks with overrides so history keeps its old layout.
import { addDays, toDateKey, parseDateKey, startOfWeek, getToday, getWeekAndDay } from './utils.js';
import { dayPlan, listSig } from './log.js';

const META = ['id', 'label', 'type', 'color', 'dayOfWeek'];
const noOvr = (ctx, key) => { const o = { ...(ctx.overrides || {}) }; delete o[key]; return { ...ctx, overrides: o, sessions: {} }; };
const pick = (o, ks) => { const r = {}; ks.forEach(k => { if (o && o[k] !== undefined) r[k] = o[k]; }); return r; };

// What the program plans for a date, ignoring anything logged.
export function entryOf(date, ctx) {
  const p = dayPlan(date, { ...ctx, sessions: {} });
  if (!p.day) return { rest: true, exercises: [], cardio: p.cardio || null };
  return { rest: false, day: pick(p.day, META), exercises: p.exercises.map(x => ({ ...x })), cardio: p.cardio || null };
}
const same = (a, b) => a.rest === b.rest && JSON.stringify(a.cardio || null) === JSON.stringify(b.cardio || null)
  && (a.rest || (a.day.id === b.day.id && a.day.label === b.day.label && listSig(a.exercises) === listSig(b.exercises)));

// Write an entry as the date's override, or drop the override when it already matches the program.
export function writeEntry(ov, key, entry, ctx) {
  const base = entryOf(parseDateKey(key), noOvr(ctx, key));
  if (same(entry, base)) { delete ov[key]; return; }
  ov[key] = entry.rest ? { rest: true, exercises: [], cardio: entry.cardio || null } : { day: entry.day, exercises: entry.exercises, cardio: entry.cardio || null };
}

// ctx = { settings, days, overrides, phases }. Returns { days, overrides }.
export function moveWeek(ctx, from, to) {
  const A = entryOf(from, ctx), B = entryOf(to, ctx), ov = { ...(ctx.overrides || {}) };
  writeEntry(ov, toDateKey(to), A, ctx); writeEntry(ov, toDateKey(from), B, ctx);
  return { days: ctx.days, overrides: ov };
}

// Swap two weekday entries of a program (rest entries included); returns a new days array. Used by Move session (every week) and the setup wizard.
export function swapTemplate(days, i, j) {
  const nd = days.slice(), mk = k => { const d = { ...(nd[k] || { id: 'rest_' + k, label: 'Rest', type: 'rest', exercises: [] }), dayOfWeek: k + 1 }; delete d.dayName; return d; };
  const ei = nd[i], ej = nd[j]; nd[i] = ej; nd[j] = ei; nd[i] = mk(i); nd[j] = mk(j); return nd;
}

export function moveEvery(ctx, from, to) {
  const { settings, days } = ctx, ps = parseDateKey(settings.startDate), i = getWeekAndDay(ps, from, settings).dayIndex, j = getWeekAndDay(ps, to, settings).dayIndex;
  if (i === j) return moveWeek(ctx, from, to);
  const w0 = startOfWeek(from), ov = { ...(ctx.overrides || {}) }, nd = days.slice();
  const swapped = swapTemplate(days, i, j); nd.length = 0; nd.push(...swapped);
  const newCtx = { ...ctx, days: nd, overrides: ov };
  // Earlier weeks keep what they had: freeze those two weekdays, then every date from this week on follows the new layout.
  const frozen = [];
  for (let m = startOfWeek(ps); m < w0; m = addDays(m, 7)) [i, j].forEach(k => { const d = addDays(m, k); if (d >= ps) frozen.push([toDateKey(d), entryOf(d, ctx)]); });
  frozen.forEach(([k, e]) => writeEntry(ov, k, e, newCtx));
  const last = Object.keys(ov).reduce((a, k) => k > a ? k : a, toDateKey(w0));
  for (let m = w0; toDateKey(m) <= last; m = addDays(m, 7)) {
    const ki = toDateKey(addDays(m, i)), kj = toDateKey(addDays(m, j)), oi = ov[ki], oj = ov[kj];
    if (oj) ov[ki] = oj; else delete ov[ki];
    if (oi) ov[kj] = oi; else delete ov[kj];
  }
  return { days: nd, overrides: ov };
}

export const moveSession = (ctx, from, to, scope) => scope === 'every' ? moveEvery(ctx, from, to) : moveWeek(ctx, from, to);

// Rolling-cycle plans: push the cycle one day later from `from` on (today becomes the rest day before it), or drop one session.
export const shiftCycle = (settings, from) => ({ ...settings, shifts: [...(settings.shifts || []), { from: toDateKey(from), by: 1 }] });
export function skipSession(ctx, date) {
  const ov = { ...(ctx.overrides || {}) }; writeEntry(ov, toDateKey(date), { rest: true, exercises: [], cardio: entryOf(date, ctx).cardio }, ctx);
  return { days: ctx.days, overrides: ov };
}

// Started = anything logged or a set checked in the draft. Those days stay where they are.
export const isStarted = (key, sessions, draft) => !!(sessions && sessions[key]) || !!(draft && draft[key] && (draft[key].startedAt || draft[key].finished));

// The seven days of the week holding `date`, each with whether it can take part in a move.
export function weekChoices(date, ctx, sessions, draft, rides) {
  const mon = startOfWeek(date), today = toDateKey(getToday()), out = [];
  for (let k = 0; k < 7; k++) {
    const d = addDays(mon, k), key = toDateKey(d), p = dayPlan(d, { ...ctx, sessions: {} }), logged = !!(sessions && sessions[key] && sessions[key].finished);
    const started = isStarted(key, sessions, draft), past = key < today;
    out.push({ d, key, k, plan: p, rest: !p.day, started, past, logged, blocked: past || started, why: logged ? 'Done · already logged' : started ? 'Already started' : past ? 'Past' : '', rode: !!(rides && rides[key]) });
  }
  return out;
}

// Change a program's schedule after setup: fixed week <-> rolling cycle, rhythm, session count, and cycle edits. No React here.
// Sessions and their exercises are kept. History is frozen into per-date overrides so past weeks keep their old layout.
import { addDays, toDateKey, parseDateKey, startOfWeek, isRestEntry } from './utils.js';
import { cycleLayout, WEEKDAYS } from './plan.js';
import { entryOf, writeEntry } from './move.js';

export const MAX_FREEZE_DAYS = 200;
const restDay = i => ({ id: 'rest_' + i, label: 'Rest', type: 'rest', dayOfWeek: i + 1, exercises: [] });

// The program's training sessions in order (a cycle's order, or Monday to Sunday for a fixed week).
export const sessionsOf = days => (days || []).filter(d => d && !isRestEntry(d));
export const scheduleOf = (settings, days) => {
  const ss = sessionsOf(days), cyc = !!settings.cycle;
  return { type: cyc ? 'cycle' : 'week', len: cyc ? settings.cycle : 7, sessions: ss.length };
};

// A new empty session that does not clash with an existing id.
export function blankSession(pool, extra) {
  const ids = new Set([...pool, ...(extra || [])].map(s => s.id)); let k = pool.length + (extra ? extra.length : 0) + 1;
  while (ids.has('own_' + k)) k++;
  return { id: 'own_' + k, label: 'Day ' + (pool.length + (extra ? extra.length : 0) + 1), type: 'full', exercises: [] };
}
// Pull the first n sessions from the pool (adding empty ones when the pool is short). `spare` = pool sessions that do not fit.
function take(pool, n) {
  const used = pool.slice(0, n), added = [];
  while (used.length + added.length < n) added.push(blankSession(used, added));
  return { used: [...used, ...added], spare: pool.slice(n), added: added.length };
}
// Items for a rolling cycle: n sessions in groups of g, each group followed by one rest day.
export function cycleItems(pool, n, g) {
  const { layout, len } = cycleLayout(n, g), { used, spare, added } = take(pool, n);
  const items = Array.from({ length: len }, () => ({ rest: true }));
  layout.forEach((pos, k) => { items[pos] = { rest: false, s: used[k] }; });
  return { items, spare, added };
}
export const defaultWeekdays = n => (WEEKDAYS[n] || WEEKDAYS[4]).slice();
// Items for a fixed week: sessions on the chosen weekdays (0 = Monday) in order.
export function weekItems(pool, weekdays) {
  const wd = weekdays.slice().sort((a, b) => a - b), { used, spare, added } = take(pool, wd.length);
  const items = Array.from({ length: 7 }, () => ({ rest: true }));
  wd.forEach((d, k) => { items[d] = { rest: false, s: used[k] }; });
  return { items, spare, added };
}
// Swap a session with the next/previous session (rest days keep their slots).
export function nudge(items, i, dir) {
  let j = i + dir; while (j >= 0 && j < items.length && items[j].rest) j += dir;
  if (j < 0 || j >= items.length) return items;
  const out = items.slice(); out[i] = items[j]; out[j] = items[i]; return out;
}
// Cycle edits.
export const addToCycle = (items, pool, kind) => [...items, kind === 'rest' ? { rest: true } : { rest: false, s: blankSession(pool, items.filter(x => !x.rest).map(x => x.s)) }];
export const removeFromCycle = (items, i) => items.length <= 3 || (!items[i].rest && items.filter(x => !x.rest).length <= 1) ? items : items.filter((_, k) => k !== i);

// Items to the program's days array.
export function itemsToDays(type, items) {
  return items.map((it, i) => {
    if (it.rest) { const r = restDay(i); if (type === 'cycle') r.dayName = 'Day ' + (i + 1); return r; }
    const d = { ...it.s, dayOfWeek: i + 1 }; if (type === 'cycle') d.dayName = 'Day ' + (i + 1); else delete d.dayName; return d;
  });
}
// The current schedule as editable items (cycle: the cycle; week: Monday to Sunday).
export function itemsOfCurrent(settings, days) {
  const len = settings.cycle || 7;
  return Array.from({ length: len }, (_, i) => { const d = days[i]; return d && !isRestEntry(d) ? { rest: false, s: d } : { rest: true }; });
}

// Apply a schedule. ctx = { settings, days, overrides, phases }; plan = { type: 'cycle'|'week', items, from: Date (Day 1 / first day of the new layout), anchor?: index the new cycle has on `from` (default 0) }.
// Returns { days, overrides, settings }. Dates before `from` are frozen as they were; single-day changes from `from` on are cleared.
export function applySchedule(ctx, plan) {
  const { settings, overrides } = ctx, from = plan.from, fromKey = toDateKey(from), ps = parseDateKey(settings.startDate);
  const days = itemsToDays(plan.type, plan.items), ns = { ...settings }; delete ns.cycle; delete ns.shifts;
  if (plan.type === 'cycle') {
    ns.cycle = days.length; const off = Math.round((from - ps) / 864e5) - (plan.anchor || 0);
    if (off !== 0) ns.shifts = [{ from: toDateKey(ps), by: off }];
  }
  const ov = { ...(overrides || {}) }; Object.keys(ov).forEach(k => { if (k >= fromKey) delete ov[k]; });
  const newCtx = { ...ctx, settings: ns, days, overrides: ov };
  const lo = addDays(from, -MAX_FREEZE_DAYS), first = ps > lo ? ps : lo;
  for (let d = first; d < from; d = addDays(d, 1)) writeEntry(ov, toDateKey(d), entryOf(d, ctx), newCtx);
  return { days, overrides: ov, settings: ns };
}
// Position the current cycle has today, so an edit can keep "Day N" in place: returns the new index for the item that was at the old index (or the next one that survived).
export function anchorAfterEdit(oldItems, newItems, oldIdx) {
  for (let k = 0; k < oldItems.length; k++) { const o = oldItems[(oldIdx + k) % oldItems.length], n = newItems.indexOf(o); if (n >= 0) return n; }
  return 0;
}

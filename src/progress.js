// v16 Progress: pure logic (no React), so it can be unit-tested in node.
// Best sets and estimated max, PRs, pace, weekly consistency (week and day streaks), milestones, the projected week, cardio weeks.
import { addDays, startOfWeek, toDateKey, parseDateKey, getToday, isWorkSet, cardioItems } from './utils.js';
import { dayPlan } from './log.js';
import { ffBalance } from './balance.js';
import { exerciseIndex, profileFor } from './balance.js';
import { aimOf } from './bands.js';
import { normalizeFocus } from './focus.js';
import { ffStreaks } from './stats.js';

const num = v => parseFloat(v) || 0;
const r1 = v => Math.round(v * 10) / 10;
const isLoaded = s => num(s.weight) > 0 && num(s.reps) > 0 && !s.hold;
export const COUNT_AT = 0.75;            // a week counts when you finish 75% of the sessions planned for it
export const PACE_MIN_SESSIONS = 4, PACE_MIN_DAYS = 21, PACE_WEEKS = 8;
export const CARDIO_TARGET_DEFAULT = 150;

export { estMax, sessionBest, exerciseHistory, prsFor, findPRs, fmt } from './lifts.js';
import { estMax, sessionBest, exerciseHistory, prsFor, fmt } from './lifts.js';

export function allPRs(sessions) {
  const ids = new Set(); Object.values(sessions || {}).forEach(s => Object.keys((s && s.exercises) || {}).forEach(id => ids.add(id)));
  const out = []; ids.forEach(id => prsFor(sessions, id).forEach(p => out.push(p))); return out.sort((a, b) => a.date < b.date ? -1 : 1);
}

// ---- pace (loaded exercises) ----
// Least-squares line through the per-session estimated max of the last 8 weeks. Needs 4+ sessions over 3+ weeks.
export function paceOf(hist, today = toDateKey(getToday()), pick = h => h.best.est) {
  const since = toDateKey(addDays(parseDateKey(today), -PACE_WEEKS * 7)), pts = hist.filter(h => h.best.kind === 'loaded' && h.date >= since && h.date <= today);
  if (pts.length < PACE_MIN_SESSIONS) return { enough: false, need: PACE_MIN_SESSIONS - pts.length, sessions: pts.length };
  const t0 = parseDateKey(pts[0].date), xs = pts.map(p => (parseDateKey(p.date) - t0) / 864e5), ys = pts.map(pick), span = xs[xs.length - 1];
  if (span < PACE_MIN_DAYS) return { enough: false, need: 0, sessions: pts.length, days: Math.ceil(PACE_MIN_DAYS - span) };
  const n = pts.length, mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
  const sxx = xs.reduce((a, x) => a + (x - mx) ** 2, 0), sxy = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0), slope = sxx ? sxy / sxx : 0;
  const resid = ys.reduce((a, y, i) => a + (y - (my + slope * (xs[i] - mx))) ** 2, 0), se = n > 2 && sxx ? Math.sqrt(resid / (n - 2) / sxx) : Math.abs(slope) * 0.5;
  const perMonth = slope * 30.4, lo = Math.max(0, slope - se) * 30.4, hi = (slope + se) * 30.4;
  return { enough: true, sessions: n, perMonth: r1(perMonth), lo: r1(lo), hi: r1(hi), slope, current: ys[ys.length - 1] };
}
// When a target would be reached at the pace and at the slower/faster ends: months from now (null = no upward pace).
export function targetEta(pace, current, target) {
  if (!pace || !pace.enough || !(target > current)) return null;
  const gap = target - current, m = pace.perMonth;
  if (m <= 0.05) return { none: true };
  return { mid: gap / m, slow: pace.lo > 0.05 ? gap / pace.lo : null, fast: pace.hi > 0.05 ? gap / pace.hi : null };
}
// "stalled": 3+ sessions in the last 5 weeks and no new best among them.
export function stalled(hist, today = toDateKey(getToday())) {
  const cut = toDateKey(addDays(parseDateKey(today), -35)), recent = hist.filter(h => h.date >= cut), older = hist.filter(h => h.date < cut);
  if (recent.length < 3 || !older.length) return false;
  return Math.max(...recent.map(h => h.best.value)) <= Math.max(...older.map(h => h.best.value)) + 1e-9;
}

// ---- exercises by muscle group ----
export function trainedExercises(sessions, days, overrides) {
  const names = {}; Object.values(sessions || {}).forEach(s => (s && s.list || []).forEach(x => { names[x.id] = x; }));
  (days || []).forEach(d => { const ex = d && d.exercises; (Array.isArray(ex) ? ex : Object.values(ex || {}).flat()).forEach(x => { if (x && x.id && !names[x.id]) names[x.id] = x; }); });
  Object.values(overrides || {}).forEach(o => (o && o.exercises || []).forEach(x => { if (x && x.id && !names[x.id]) names[x.id] = x; }));
  const index = exerciseIndex(days, overrides), ids = new Set(); Object.values(sessions || {}).forEach(s => Object.entries((s && s.exercises) || {}).forEach(([id, arr]) => { if ((arr || []).some(isWorkSet)) ids.add(id); }));
  const today = toDateKey(getToday());
  return [...ids].map(id => {
    const meta = names[id] || { id, name: id }, prof = profileFor(id, index, meta.name), hist = exerciseHistory(sessions, id), last = hist[hist.length - 1], first = hist[0];
    const pace = paceOf(hist, today), paceW = paceOf(hist, today, h => h.best.set.weight);
    return { id, name: meta.name || id, group: prof && prof.g ? prof.g : 'Other', hist, last, first, kind: last ? last.best.kind : 'loaded', pace, paceW, stalled: stalled(hist, today), count: hist.length };
  }).sort((a, b) => (b.last ? b.last.date : '').localeCompare(a.last ? a.last.date : ''));
}

// ---- weekly consistency ----
export const sessionDone = (sessions, dk) => { const s = sessions && sessions[dk]; return !!s && Object.values(s.exercises || {}).some(arr => (arr || []).some(isWorkSet)); };
export const requiredFor = planned => planned ? Math.max(1, Math.floor(planned * COUNT_AT + 0.5)) : 0;
export const inPause = (settings, dk) => { const p = settings && settings.pause; return !!(p && p.from && dk >= p.from && (!p.to || dk <= p.to)); };

// One week (Monday date): planned lifting days, sessions done, status.
export function weekInfo(monday, ctx) {
  const { settings, sessions } = ctx, today = toDateKey(getToday()), mk = toDateKey(monday), sk = settings.since || settings.startDate;
  const days = []; let planned = 0, done = 0, left = 0, paused = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDays(monday, i), dk = toDateKey(d);
    if (dk < sk) { days.push({ dk, type: null, state: 'before' }); continue; }
    const p = dayPlan(d, ctx), has = !!(p.day && p.exercises.length), did = sessionDone(sessions, dk);
    const pz = inPause(settings, dk);
    if (pz && !did) { paused++; days.push({ dk, type: has ? p.day.type : null, state: 'paused', label: p.day && p.day.label }); continue; }
    if (has) planned++;
    if (did) { done++; days.push({ dk, type: (sessions[dk].type) || (p.day && p.day.type) || null, state: 'done', label: sessions[dk].label || (p.day && p.day.label) }); }
    else if (has) { const future = dk > today, isToday = dk === today; if (future || isToday) left++; days.push({ dk, type: p.day.type, state: isToday ? 'today' : future ? 'upcoming' : 'missed', label: p.day.label }); }
    else days.push({ dk, type: null, state: dk === today ? 'resttoday' : 'rest' });
  }
  const req = requiredFor(planned), current = mk <= today && today <= toDateKey(addDays(monday, 6));
  const counted = planned > 0 && done >= req, full = planned > 0 && done >= planned;
  const skipped = planned === 0 && !done || (paused > 0 && planned === 0);
  return { monday: mk, days, planned, done, required: req, left, counted, full, current, skipped, paused: paused > 0 && !done };
}

// Streaks, the last 16 weeks and the week's status. The week streak counts the current week as soon as it counts.
export function consistency(ctx) {
  const { settings, days, overrides, sessions, rides, phases } = ctx, today = getToday(), sw = startOfWeek(parseDateKey(settings.since || settings.startDate)), cur = startOfWeek(today);
  const weeks = []; for (let w = cur; toDateKey(w) >= toDateKey(sw); w = addDays(w, -7)) weeks.unshift(weekInfo(w, ctx));
  let run = 0, best = 0, curRun = 0;
  weeks.forEach(w => { if (w.skipped) return; if (w.counted) { run++; best = Math.max(best, run); } else if (!w.current) run = 0; });
  // streak ending now: walk back from the current week
  for (let i = weeks.length - 1; i >= 0; i--) { const w = weeks[i]; if (w.skipped) continue; if (w.counted) curRun++; else if (w.current) continue; else break; }
  const thisWeek = weeks[weeks.length - 1], done = thisWeek.done, need = Math.max(0, thisWeek.required - done), left = thisWeek.left;
  const state = !thisWeek.planned ? 'none' : thisWeek.counted ? (thisWeek.full ? 'full' : 'counted') : need >= left && left > 0 ? 'risk' : left === 0 ? 'lost' : 'on';
  const last = weeks.slice(-16).map(w => w.current ? (w.counted ? (w.full ? 'full' : 'counted') + '-now' : 'cur') : w.skipped ? (w.paused ? 'pause' : 'skip') : w.full ? 'full' : w.counted ? 'counted' : 'miss');
  const completed = weeks.filter(w => !w.current && !w.skipped).slice(-15), countedLast = completed.filter(w => w.counted).length;
  const prev = (() => { let r = 0; for (let i = weeks.length - 2; i >= 0; i--) { const w = weeks[i]; if (w.skipped) continue; if (w.counted) r++; else break; } return r; })();
  const dayStreak = ffStreaks(settings, days, overrides, sessions, rides || {}, phases).dayStreak;
  return { weekStreak: curRun, prevStreak: prev, best: Math.max(best, curRun), dayStreak, thisWeek, need, state, pills: last, countedLast, ofLast: completed.length, weeks };
}

// ---- milestones ----
const WORKOUT_LADDER = [1, 10, 25, 50, 100, 150, 200, 250, 300, 400, 500, 750, 1000, 1500, 2000];
const WEEK_LADDER = [4, 8, 12, 26, 52, 78, 104];
const LIFT_LADDER = { lbs: [10000, 25000, 50000, 100000, 250000, 500000, 750000, 1000000, 2000000, 5000000], kg: [5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000, 2000000] };
const PR_LADDER = [5, 10, 25, 50, 100, 250, 500];
const ord = n => n === 1 ? 'First workout' : n + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10 < 4 ? n % 10 : 0]) + ' workout';
const nextOf = (ladder, v) => ladder.find(x => x > v) || ladder[ladder.length - 1];
export function milestones(ctx, cons) {
  const { settings, sessions } = ctx, unit = settings.unit || 'lbs', dates = Object.keys(sessions || {}).filter(k => sessionDone(sessions, k)).sort();
  const workouts = dates.length; let lifted = 0; const liftSeries = [];
  dates.forEach(k => { Object.values(sessions[k].exercises || {}).forEach(arr => (arr || []).filter(isWorkSet).forEach(s => { if (isLoaded(s)) lifted += num(s.weight) * num(s.reps); })); liftSeries.push([k, lifted]); });
  const prs = allPRs(sessions), weekN = cons.best;
  const ladderL = LIFT_LADDER[unit] || LIFT_LADDER.lbs;
  const reached = [];
  WORKOUT_LADDER.forEach(n => { if (workouts >= n) reached.push({ date: dates[n - 1], label: ord(n) }); });
  ladderL.forEach(n => { const hit = liftSeries.find(([, v]) => v >= n); if (hit) reached.push({ date: hit[0], label: n.toLocaleString('en-US') + ' ' + unit + ' lifted' }); });
  PR_LADDER.forEach(n => { if (prs.length >= n) reached.push({ date: prs[n - 1].date, label: n + ' PRs' }); });
  // streak milestones: replay the weeks to find when each length was first reached
  let run = 0; const hitW = {}; cons.weeks.forEach(w => { if (w.skipped) return; if (w.counted) { run++; if (WEEK_LADDER.includes(run) && !hitW[run]) hitW[run] = toDateKey(addDays(parseDateKey(w.monday), Math.min(6, Math.max(0, Math.round((getToday() - parseDateKey(w.monday)) / 864e5))))); } else if (!w.current) run = 0; });
  Object.keys(hitW).forEach(n => reached.push({ date: hitW[n], label: n + '-week streak' }));
  reached.sort((a, b) => a.date < b.date ? 1 : -1);
  const perWeek = (() => { const t = toDateKey(getToday()), since = toDateKey(addDays(getToday(), -56)); const c = dates.filter(k => k >= since && k <= t).length; return c / 8; })();
  const wn = nextOf(WORKOUT_LADDER, workouts), ln = nextOf(ladderL, lifted), sn = nextOf(WEEK_LADDER, weekN), pn = nextOf(PR_LADDER, prs.length);
  const rows = [
    { key: 'workouts', label: ord(wn), value: workouts, target: wn, text: workouts + ' of ' + wn, eta: perWeek > 0 ? Math.ceil((wn - workouts) / perWeek) : null },
    { key: 'streak', label: sn + '-week streak', value: cons.weekStreak, target: sn, text: cons.weekStreak + ' of ' + sn + ' weeks' },
    { key: 'lifted', label: ln.toLocaleString('en-US') + ' ' + unit + ' lifted', value: Math.round(lifted), target: ln, text: Math.round(lifted).toLocaleString('en-US') + ' of ' + ln.toLocaleString('en-US') },
    { key: 'prs', label: pn + ' PRs', value: prs.length, target: pn, text: prs.length + ' of ' + pn }];
  return { workouts, lifted: Math.round(lifted), prs: prs.length, rows, next: rows[0], reached };
}

// ---- the week, projected: sets done + sets still planned against each muscle's aim ----
export function weekProjection(ctx) {
  const { settings, days, overrides, phases, sessions } = ctx, today = getToday(), mon = startOfWeek(today), sun = addDays(mon, 6), tk = toDateKey(today);
  const focus = normalizeFocus(settings.focus), full = ffBalance('1W', 0, settings, days, overrides, phases, sessions, { start: mon, end: sun });
  const from = sessionDone(sessions, tk) ? addDays(today, 1) : today;
  const rest = from <= sun ? ffBalance('1W', 0, settings, days, overrides, phases, {}, { start: from, end: sun }) : null;
  const restOf = g => rest ? (rest.groups.find(x => x.name === g) || {}).planVal || 0 : 0;
  const rows = full.groups.map(g => { const aim = aimOf(settings, focus, g.name), done = r1(g.actVal), plan = r1(restOf(g.name)), total = r1(done + plan), short = total < aim[0] - 1e-9 ? r1(aim[0] - total) : 0, above = total > aim[1] + 1e-9;
    return { name: g.name, done, plan, total, aim, short, above, status: short ? 'short' : above ? 'above' : 'on', unplanned: short > 0 && plan === 0 }; });
  return { rows, focus: focus.preset, empty: full.empty && !rest };
}

// ---- the week that just ended ----
// Volume = weight x reps on finished work sets of loaded exercises (the same sum the "lifted" milestone uses). Warm-ups, holds and bodyweight sets count as sets, not volume.
export function weekVolume(sessions, monday) {
  let vol = 0, sets = 0; const perDay = {};
  for (let i = 0; i < 7; i++) {
    const dk = toDateKey(addDays(monday, i)), s = sessions && sessions[dk]; if (!s) continue;
    let v = 0, n = 0, ex = 0;
    Object.values(s.exercises || {}).forEach(arr => { const w = (arr || []).filter(isWorkSet); if (w.length) ex++; w.forEach(t => { n++; if (isLoaded(t)) v += num(t.weight) * num(t.reps); }); });
    if (n) perDay[dk] = { volume: Math.round(v), sets: n, exercises: ex }; vol += v; sets += n;
  }
  return { volume: Math.round(vol), sets, perDay };
}
// Last week's numbers for the Progress card, or null until there is a finished week with something planned or done.
export function lastWeek(ctx) {
  const { settings, days, overrides, phases, sessions } = ctx, mon = addDays(startOfWeek(getToday()), -7), sun = addDays(mon, 6), prevMon = addDays(mon, -7);
  const info = weekInfo(mon, ctx); if (info.skipped || (!info.planned && !info.done)) return null;
  const vol = weekVolume(sessions, mon), prev = weekVolume(sessions, prevMon), prevInfo = weekInfo(prevMon, ctx);
  const volDelta = prev.volume > 0 && !prevInfo.skipped ? Math.round((vol.volume - prev.volume) / prev.volume * 100) : null;
  const a = toDateKey(mon), b = toDateKey(sun), prs = allPRs(sessions).filter(p => p.date >= a && p.date <= b);
  const focus = normalizeFocus(settings.focus), bal = ffBalance('1W', 0, settings, days, overrides, phases, sessions, { start: mon, end: sun });
  const short = [], above = [];
  if (info.planned && !bal.empty) bal.groups.forEach(g => { const aim = aimOf(settings, focus, g.name), done = r1(g.actVal); if (done < aim[0] - 1e-9) short.push(g.name); else if (done > aim[1] + 1e-9) above.push(g.name); });
  const rows = info.days.filter(d => d.state === 'done' || d.state === 'missed').map(d => ({ dk: d.dk, label: d.label || 'Workout', state: d.state, ...(vol.perDay[d.dk] || { volume: 0, sets: 0, exercises: 0 }) }));
  return { monday: a, sunday: b, planned: info.planned, done: info.done, missed: Math.max(0, info.planned - info.done), met: info.planned > 0 && info.done >= info.planned, counted: info.counted, volume: vol.volume, volDelta, prs, short, above, rows };
}

// ---- cardio ----
export function cardioWeeks(rides, cat, n = 8, today = getToday()) {
  const cur = startOfWeek(today), out = [];
  for (let i = n - 1; i >= 0; i--) {
    const ws = addDays(cur, -7 * i); let min = 0, dist = 0, sessions = 0;
    for (let d = 0; d < 7; d++) { const r = rides && rides[toDateKey(addDays(ws, d))]; if (!r) continue; const items = cardioItems(r).filter(it => cat === 'All' || catOf(it.type) === cat); if (items.length) sessions++; items.forEach(it => { min += num(it.duration); dist += num(it.distance); }); }
    out.push({ start: toDateKey(ws), min, dist: r1(dist), sessions });
  }
  return out;
}
export const catOf = t => { const s = String(t || '').toLowerCase(); return /run|jog/.test(s) ? 'Run' : /bike|cycl|ride|peloton/.test(s) ? 'Bike' : /swim/.test(s) ? 'Swim' : /walk|hike/.test(s) ? 'Walk' : /row/.test(s) ? 'Row' : /ellip/.test(s) ? 'Elliptical' : 'Other'; };
export function cardioCats(rides) { const c = {}; Object.values(rides || {}).forEach(r => cardioItems(r).forEach(it => { const k = catOf(it.type); c[k] = (c[k] || 0) + 1; })); return Object.keys(c).sort((a, b) => c[b] - c[a]); }
// "On pace for ~N": minutes so far plus the planned cardio left this week at your usual session length.
export function cardioProjection(ctx, cat = 'All') {
  const { settings, rides } = ctx, weeks = cardioWeeks(rides, cat, 5), cur = weeks[weeks.length - 1], prior = weeks.slice(0, -1).filter(w => w.sessions);
  const per = prior.length ? prior.reduce((a, w) => a + w.min, 0) / prior.reduce((a, w) => a + w.sessions, 0) : 0;
  const today = getToday(), mon = startOfWeek(today); let left = 0;
  for (let i = 0; i < 7; i++) { const d = addDays(mon, i), dk = toDateKey(d); if (dk < toDateKey(today) || (rides && rides[dk])) continue; const p = dayPlan(d, { ...ctx, sessions: ctx.sessions || {} }); if (p.cardio) left++; }
  const projected = Math.round(cur.min + left * per), target = settings.cardioTarget === 0 ? 0 : (num(settings.cardioTarget) || CARDIO_TARGET_DEFAULT);
  return { so: Math.round(cur.min), projected, target, left, per: Math.round(per) };
}
export function cardioTotals(rides, cat, days = 90, today = getToday()) {
  const since = toDateKey(addDays(today, -days)), by = {}; let min = 0, dist = 0, workouts = 0;
  Object.keys(rides || {}).sort().forEach(k => { if (k < since) return; cardioItems(rides[k]).forEach(it => { const c = catOf(it.type); if (cat !== 'All' && c !== cat) return; workouts++; min += num(it.duration); dist += num(it.distance); const b = by[c] || (by[c] = { n: 0, min: 0, dist: 0 }); b.n++; b.min += num(it.duration); b.dist += num(it.distance); }); });
  return { workouts, min: Math.round(min), dist: r1(dist), by };
}

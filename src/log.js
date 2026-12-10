// v14 Log tab: pure logic (no React), so it can be unit-tested in node.
// A logged set is { weight, reps, done, warm?, hold? }. Hold seconds are stored in `weight` (as before) with hold:true,
// so history, PRs and strength scores keep working without a migration.
import { MUSCLE_TIERS } from './muscleWeights.js';
import { profileFor, exerciseIndex } from './balance.js';
import { FULL_LIBRARY, enabledEquipment, canon } from './library.js';
import { addDays, toDateKey, parseDateKey, isWorkSet, getWeekAndDay, dayAt, isRoutineMode, makeRoutinePhase, phaseForWeek, phaseKey, resolveExercises, resolveCardio } from './utils.js';
import { CATEGORY_COLORS } from './theme.js';

import { findPRs } from './lifts.js';
export { isWorkSet };
export const workSets = arr => (arr || []).filter(isWorkSet);
const num = v => parseFloat(v) || 0;

// ---- exercise kinds (data-driven, from the rep target) ----
// "45–60 sec" -> timed hold. "40 ft" -> carry (weight + distance). Bodyweight with a rep target -> reps only. Else loaded.
const SEC_RE = /(\bsec(onds?|s)?\b|\d\s*s\b)/i, DIST_RE = /\b(ft|feet|m|meters?|yd|yards?)\b/i;
export const parseBand = reps => {
  const nums = String(reps == null ? '' : reps).replace(/[–—]/g, '-').match(/\d+(\.\d+)?/g);
  if (!nums) return null;
  const a = parseFloat(nums[0]), b = nums.length > 1 ? parseFloat(nums[1]) : a;
  return { lo: Math.min(a, b), hi: Math.max(a, b) };
};
export const isTimedTarget = reps => SEC_RE.test(String(reps || '')) && !DIST_RE.test(String(reps || ''));
export function exerciseKind(ex) {
  const reps = ex && ex.reps;
  if (isTimedTarget(reps)) return 'timed';
  if (DIST_RE.test(String(reps || ''))) return 'carry';
  if (ex && ex.equip === 'Bodyweight') return 'bodyweight';
  return 'loaded';
}
// A hint needs a numeric rep range ("8-12", "6-10"); "To failure" has none.
export const repTop = ex => { if (exerciseKind(ex) !== 'loaded') return 0; const b = parseBand(ex.reps); return b ? b.hi : 0; };

// ---- history ----
// Most recent earlier session (any weekday) with a done work set for this exercise, within maxDays.
export function lastPerformance(sessions, exId, beforeKey, maxDays = 182) {
  const floor = toDateKey(addDays(parseDateKey(beforeKey), -maxDays));
  const keys = Object.keys(sessions || {}).filter(k => k < beforeKey && k >= floor).sort().reverse();
  for (const k of keys) {
    const arr = (sessions[k] && sessions[k].exercises && sessions[k].exercises[exId]) || [];
    const work = workSets(arr);
    if (work.length) return { date: k, sets: work, warm: arr.filter(s => s.done && s.warm), planned: arr.filter(s => !s.warm).length };
  }
  return null;
}
export const lastSessions = (sessions, exId, beforeKey, n = 3) => Object.keys(sessions || {}).filter(k => k < beforeKey).sort().reverse()
  .map(k => ({ date: k, sets: workSets(sessions[k] && sessions[k].exercises && sessions[k].exercises[exId]), warm: ((sessions[k] && sessions[k].exercises && sessions[k].exercises[exId]) || []).filter(s => s.done && s.warm) }))
  .filter(x => x.sets.length).slice(0, n);

// ---- weight jump ----
export const JUMP_CHOICES = { lbs: [2.5, 5, 10], kg: [1.25, 2.5, 5] };
export const defaultJump = unit => (unit === 'kg' ? 2.5 : 5);
export const jumpFor = (settings, jumpMap, exId) => {
  const per = jumpMap && jumpMap[exId];
  if (per > 0) return per;
  const d = settings && settings.weightJump;
  return d > 0 ? d : defaultJump(settings && settings.unit);
};
export const fmtNum = n => { const r = Math.round(n * 100) / 100; return String(r); };

// ---- progression hint (simple double progression) ----
// Every working set done last time hit the top of the rep range -> suggest the top weight + jump. Reps missed -> repeat. Else nothing.
export function progressionHint(ex, last, jump) {
  const top = repTop(ex);
  if (!top || !last || !last.sets.length) return null;
  const sets = last.sets, planned = Math.max(Number(ex.sets) || 0, 1);
  const w = Math.max(...sets.map(s => num(s.weight)));
  if (!(w > 0)) return null;
  const allTop = sets.length >= planned && sets.every(s => num(s.reps) >= top);
  const summary = sets.length + '×' + fmtNum(Math.round(sets.reduce((a, s) => a + num(s.reps), 0) / sets.length)) + ' at ' + fmtNum(w);
  const info = { from: w, summary, top, n: sets.length, planned, hit: sets.filter(s => num(s.reps) >= top).length, jump };
  if (allTop && jump > 0) return { kind: 'up', weight: Math.round((w + jump) * 100) / 100, ...info };
  return { kind: 'repeat', weight: w, ...info };
}

// ---- next target (reps and weight) ----
// prog: { mode: 'reps' | 'weight' | 'none', step: 1-3, jump }. Modes:
//  reps   – same reps on every set; add `step` reps a week up to the top of the range, then add the jump and drop to the bottom.
//  weight – reps stay at the top of the range; add the jump when every set hits it.
// A short set last time (or fewer sets than planned) repeats the target. Reps always land inside the current range, so a phase change snaps them.
// Three weeks or more away from a lift repeats last time instead of progressing.
export const PROG_MODES = ['reps', 'weight', 'none'];
export const GAP_DAYS = 21;
export function nextTarget(ex, last, prog, todayKey) {
  const p = prog || {}, mode = p.mode || 'reps', step = Math.min(Math.max(Math.round(p.step) || 1, 1), 3), jump = p.jump > 0 ? p.jump : 0;
  if (mode === 'none' || exerciseKind(ex) !== 'loaded' || !last || !last.sets.length) return null;
  const band = parseBand(ex.reps); if (!band) return null;
  const lo = band.lo, hi = band.hi, clamp = r => Math.min(Math.max(r, lo), hi);
  const sets = last.sets, planned = Math.max(Number(ex.sets) || 0, 1);
  const w = Math.max(...sets.map(s => num(s.weight))); if (!(w > 0)) return null;
  const at = sets.filter(s => num(s.weight) === w), reps = at.map(s => num(s.reps));
  const aim = Math.max(...reps), complete = at.length >= planned, even = reps.every(r => r >= aim);
  const base = { from: w, fromReps: aim, lo, hi, n: at.length, planned, hit: reps.filter(r => r >= aim).length, jump, mode, step, lastSets: at.map(s => num(s.reps)) };
  const gap = todayKey && last.date ? Math.round((parseDateKey(todayKey) - parseDateKey(last.date)) / 86400000) : 0;
  if (gap >= GAP_DAYS) return { kind: 'repeat', weight: w, reps: clamp(aim), gap: Math.round(gap / 7), ...base };
  if (mode === 'weight') {
    const allTop = complete && reps.every(r => r >= hi);
    return allTop && jump > 0 ? { kind: 'up', weight: Math.round((w + jump) * 100) / 100, reps: hi, ...base } : { kind: 'repeat', weight: w, reps: hi, ...base };
  }
  if (complete && even && aim >= hi) return jump > 0 ? { kind: 'up', weight: Math.round((w + jump) * 100) / 100, reps: lo, ...base } : { kind: 'repeat', weight: w, reps: hi, ...base };
  if (complete && even) return { kind: 'rep', weight: w, reps: clamp(aim + step), ...base };
  return { kind: 'repeat', weight: w, reps: clamp(aim), ...base };
}
// ---- bodyweight and to-failure exercises (dips, push-ups, pull-ups): more reps, then make it harder ----
// Every set last time reached the same reps -> +step reps (up to the top of the range). All sets at the top -> add weight (when a jump is set)
// or a harder variation, restarting at the bottom. "To failure" has no range: beat your weakest set by step. Short or missing sets, or 3+ weeks
// away -> repeat.
export function bodyTarget(ex, last, prog, todayKey) {
  const p = prog || {}, mode = p.mode || 'reps', step = Math.min(Math.max(Math.round(p.step) || 1, 1), 3), jump = p.jump > 0 ? p.jump : 0;
  if (mode === 'none' || exerciseKind(ex) !== 'bodyweight' || !last || !last.sets.length) return null;
  const sets = last.sets, planned = Math.max(Number(ex.sets) || 0, 1), reps = sets.map(s => num(s.reps)).filter(v => v > 0); if (!reps.length) return null;
  const band = parseBand(ex.reps), fail = !band, lo = band ? band.lo : 0, hi = band ? (band.hi > band.lo ? band.hi : band.lo) : 0;
  const w = Math.max(0, ...sets.map(s => num(s.weight))), ref = Math.min(...reps), complete = sets.length >= planned, clamp = v => fail ? v : Math.min(Math.max(v, lo), hi);
  const base = { bodyweight: true, fail, from: ref, fromReps: ref, lo, hi, n: sets.length, planned, lastSets: reps, w, jump, step };
  const gap = todayKey && last.date ? Math.round((parseDateKey(todayKey) - parseDateKey(last.date)) / 86400000) : 0;
  if (gap >= GAP_DAYS) return { kind: 'repeat', reps: clamp(ref), weight: w, gap: Math.round(gap / 7), ...base };
  if (!fail && complete && ref >= hi) return jump > 0 ? { kind: 'up', reps: lo, weight: Math.round((w + jump) * 100) / 100, ...base } : { kind: 'up', reps: hi, weight: w, harder: true, ...base };
  if (complete && (fail || ref >= lo)) return { kind: 'rep', reps: clamp(ref + step), weight: w, ...base };
  return { kind: 'repeat', reps: clamp(ref), weight: w, ...base };
}
export const bodyWhy = (tg, ex) => tg.kind === 'up' ? 'Every set hit ' + tg.hi + ', the top of ' + ex.reps + '. ' + (tg.harder ? 'Make it harder: add weight or try a harder variation, then start back at ' + tg.lo + '.' : 'Add weight (or try a harder variation) and start back at ' + tg.lo + ' reps.')
  : tg.kind === 'rep' ? (tg.fail ? 'Your weakest set was ' + tg.from + ' reps. Beat it.' : 'Every set reached ' + tg.from + ' reps or more last time, so add ' + (tg.reps - tg.from) + '.')
  : tg.gap ? tg.gap + ' weeks since you last did this. Repeat it before you progress.' : tg.n < tg.planned ? 'Only ' + tg.n + ' of ' + tg.planned + ' sets last time.' : 'Reach ' + tg.lo + ' reps on every set to add reps.';
// ---- timed holds (planks etc.): add seconds, then make it harder ----
// Every set last time held at least the bottom of the range -> add `step` x 5 s (up to the top). Hitting the top on every set -> same hold, but
// make it harder (a tougher variation or added weight). A short set, fewer sets than planned, or 3+ weeks away -> repeat.
export function holdTarget(ex, last, prog, todayKey) {
  const p = prog || {}, step = (Math.min(Math.max(Math.round(p.step) || 1, 1), 3)) * 5;
  if (p.mode === 'none' || exerciseKind(ex) !== 'timed' || !last || !last.sets.length) return null;
  const band = parseBand(ex.reps); if (!band || !(band.lo > 0)) return null;
  const lo = band.lo, hi = band.hi > lo ? band.hi : lo, sets = last.sets, planned = Math.max(Number(ex.sets) || 0, 1);
  const secs = sets.map(s => num(s.weight)).filter(v => v > 0); if (!secs.length) return null;
  const ref = Math.min(...secs), complete = sets.length >= planned, clamp = v => Math.min(Math.max(v, lo), hi);
  const base = { hold: true, from: ref, lo, hi, n: sets.length, planned, lastSets: secs, step };
  const gap = todayKey && last.date ? Math.round((parseDateKey(todayKey) - parseDateKey(last.date)) / 86400000) : 0;
  if (gap >= GAP_DAYS) return { kind: 'repeat', secs: clamp(ref), gap: Math.round(gap / 7), ...base };
  if (complete && ref >= hi) return { kind: 'up', secs: hi, ...base };
  if (complete && ref >= lo) return { kind: 'rep', secs: clamp(ref + step), ...base };
  return { kind: 'repeat', secs: clamp(ref), ...base };
}
export const holdWhy = tg => tg.kind === 'up' ? 'Every set hit ' + tg.hi + ' s. Same hold, but make it harder: a tougher variation or added weight.' : tg.kind === 'rep' ? 'Every set held ' + tg.from + ' s or more last time, so add ' + (tg.secs - tg.from) + ' s.' : tg.gap ? tg.gap + ' weeks since you last did this. Repeat it before you progress.' : tg.n < tg.planned ? 'Only ' + tg.n + ' of ' + tg.planned + ' sets last time.' : 'Hold ' + tg.lo + ' s on every set to add time.';
export const progOf = (settings, exId) => {
  const s = settings || {}, per = (s.exProg && s.exProg[exId]) || {};
  return { mode: per.mode || s.progMode || 'reps', step: per.step || s.progStep || 1, jump: jumpFor(s, s.exJump, exId) };
};

// ---- ghost (prefill) values: grey placeholders, never stored until the set is checked ----
export function ghostFor(ex, last, sets, i) {
  const s = sets[i], kind = exerciseKind(ex);
  const pool = last ? (s && s.warm ? last.warm : last.sets) : [];
  let order = 0; for (let j = 0; j < i; j++) if (!!sets[j].warm === !!(s && s.warm)) order++;
  const src = pool.length ? pool[Math.min(order, pool.length - 1)] : null;
  if (kind === 'timed') { const b = parseBand(ex.reps); return { weight: src ? String(src.weight) : '', reps: '', secs: src ? num(src.weight) : (b ? b.lo : 0) }; }
  if (kind === 'carry') return { weight: src ? String(src.weight) : '', reps: src && src.reps ? String(src.reps) : String(parseBand(ex.reps) ? parseBand(ex.reps).hi : '') };
  return { weight: src ? String(src.weight) : '', reps: src ? String(src.reps || '') : '' };
}

// What a tap on the check will log for this set (typed value wins, then the ghost). null when there is nothing to log.
export function checkValues(ex, set, ghost) {
  const kind = exerciseKind(ex), w = set.weight !== '' && set.weight != null ? String(set.weight) : (ghost && ghost.weight) || '';
  const r = set.reps !== '' && set.reps != null ? String(set.reps) : (ghost && ghost.reps) || '';
  if (kind === 'timed') return num(w) > 0 ? { weight: w, reps: '' } : null;
  if (kind === 'bodyweight') return num(r) > 0 ? { weight: w, reps: r } : null;
  return num(w) > 0 && num(r) > 0 ? { weight: w, reps: r } : null;
}

// ---- sets for a new draft ----
// k is a stable key so a row's swipe state never jumps to a neighbour after a delete.
let uid = 0;
export const newSet = extra => ({ weight: '', reps: '', done: false, k: 's' + Date.now().toString(36) + (uid++), ...(extra || {}) });
export function buildSets(ex, last) {
  const n = Math.max(Number(ex.sets) || 1, 1), out = [];
  if (exerciseKind(ex) === 'loaded' && last) last.warm.forEach(() => out.push(newSet({ warm: true })));
  for (let i = 0; i < n; i++) out.push(newSet());
  return out;
}

// ---- rest timer "next" line ----
export function nextSetInfo(list, exSets, currentId, ghosts) {
  const order = list.slice(); const start = Math.max(order.findIndex(x => x.id === currentId), 0);
  for (let k = 0; k < order.length; k++) {
    const ex = order[(start + k) % order.length], sets = exSets[ex.id] || [];
    const i = sets.findIndex(s => !s.done && !s.warm);
    if (i >= 0) {
      const g = ghosts[ex.id] ? ghosts[ex.id][i] : null, s = sets[i], n = sets.slice(0, i + 1).filter(x => !x.warm).length;
      const w = s.weight || (g && g.weight), r = s.reps || (g && g.reps);
      return { name: ex.name, set: n, text: w && r ? fmtNum(num(w)) + ' × ' + r : '', same: ex.id === currentId };
    }
  }
  return null;
}

// ---- PRs, volume, recap ----
export const topWeight = arr => Math.max(0, ...workSets(arr).map(s => num(s.weight)));
export { findPRs };
export function volumeOf(list, exSets) {
  let v = 0;
  list.forEach(ex => { if (exerciseKind(ex) !== 'loaded') return; workSets(exSets[ex.id]).forEach(s => { v += num(s.weight) * num(s.reps); }); });
  return Math.round(v);
}
export const setsDoneCount = (list, exSets) => list.reduce((a, ex) => a + workSets(exSets[ex.id]).length, 0);
export function nextTime(list, exSets, jumpFn) {
  const out = [];
  list.forEach(ex => {
    const work = workSets(exSets[ex.id]); if (!work.length) return;
    const h = progressionHint(ex, { sets: work }, jumpFn(ex.id)); if (h) out.push({ exId: ex.id, name: ex.name, kind: h.kind, weight: h.weight });
  });
  return out;
}
export function recapStats(list, exSets, sessions, dateKey, session) {
  const lifted = list.filter(ex => workSets(exSets[ex.id]).length);
  return { exercises: lifted.length, sets: setsDoneCount(list, exSets), volume: volumeOf(list, exSets), prs: session && session.prs ? session.prs : findPRs(list, exSets, sessions, dateKey) };
}

export const WEEK_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

// ---- swap candidates ----
const groupVec = prof => { const v = {}; MUSCLE_TIERS.forEach(([g, cols]) => { v[g] = cols.reduce((a, c) => a + (prof && prof.w && prof.w[c] || 0), 0); }); return v; };
const cosine = (a, b) => { let d = 0, na = 0, nb = 0; Object.keys(a).forEach(k => { d += a[k] * b[k]; na += a[k] * a[k]; nb += b[k] * b[k]; }); return na && nb ? d / Math.sqrt(na * nb) : 0; };
export function musclesOf(ex, days, overrides, n = 3) {
  const p = profileFor(ex.id, exerciseIndex(days, overrides), ex.name); if (!p) return [];
  const v = groupVec(p); return Object.keys(v).filter(k => v[k] >= 0.15).sort((a, b) => v[b] - v[a]).slice(0, n);
}
export function swapCandidates(ex, ctx) {
  const { settings, days, overrides, sessions, limit = 8 } = ctx, index = exerciseIndex(days, overrides), p0 = profileFor(ex.id, index, ex.name, ex);
  if (!p0) return [];
  const v0 = groupVec(p0), eq = enabledEquipment(settings), inList = new Set((ctx.list || []).map(x => canon(x.name)));
  const lastDone = {}; Object.keys(sessions || {}).sort().forEach(k => Object.keys((sessions[k] && sessions[k].exercises) || {}).forEach(id => { if (workSets(sessions[k].exercises[id]).length) lastDone[id] = k; }));
  const seen = new Set(), out = [];
  FULL_LIBRARY.forEach(x => {
    const key = canon(x.name); if (inList.has(key) || seen.has(key) || x.id === ex.id) return;
    if (!eq.has(x.equip) || (exerciseKind(x) === 'timed') !== (exerciseKind(ex) === 'timed')) return;
    const pr = profileFor(x.id, index, x.name, x); if (!pr) return;
    const sim = cosine(v0, groupVec(pr)); if (sim < 0.6) return;
    seen.add(key);
    const done = lastDone[x.id] || lastDone[x.id.replace(/^lb_/, '')] || null;
    out.push({ ex: x, sim, done, score: sim + (done ? 0.25 : 0), muscles: musclesOf(x, days, overrides, 3) });
  });
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}
export const weeksAgo = (key, todayKey) => Math.max(0, Math.round((parseDateKey(todayKey) - parseDateKey(key)) / (7 * 864e5)));

// ---- swap: replace in the program (template) ----
// Replaces oldId with newEx in the day's list for the given phase key; returns a new days array. Array lists become per-phase objects.
export function replaceInTemplate(days, dayIdx, phaseKeys, curKey, oldId, newEx) {
  const out = days.slice(), d = { ...out[dayIdx] };
  const lists = Array.isArray(d.exercises) ? Object.fromEntries(phaseKeys.map(k => [k, d.exercises.slice()])) : Object.fromEntries(Object.entries(d.exercises || {}).map(([k, v]) => [k, (v || []).slice()]));
  const arr = lists[curKey] || (lists[curKey] = []), i = arr.findIndex(x => x.id === oldId);
  if (i >= 0) arr[i] = newEx; else return days;
  d.exercises = lists; out[dayIdx] = d; return out;
}

// Does the program template (current phase) hold this exercise on that day? Removing it from the program is only offered then.
export function templateHas(base, curKey, id) { return !!base && resolveExercises(base, curKey).some(x => x.id === id); }
export function removeFromTemplate(days, dayIdx, phaseKeys, curKey, id) {
  const out = days.slice(), d = { ...out[dayIdx] };
  const lists = Array.isArray(d.exercises) ? Object.fromEntries(phaseKeys.map(k => [k, d.exercises.slice()])) : Object.fromEntries(Object.entries(d.exercises || {}).map(([k, v]) => [k, (v || []).slice()]));
  const arr = lists[curKey] || (lists[curKey] = []), i = arr.findIndex(x => x.id === id);
  if (i < 0) return days;
  arr.splice(i, 1); d.exercises = lists; out[dayIdx] = d; return out;
}
// Heavier / same / lighter than last time, for a checked set (null when there is nothing to compare).
export function trendOf(set, ghost) {
  if (!set || !set.done || set.warm || !ghost) return null;
  const a = num(set.weight), b = num(ghost.weight);
  if (!(b > 0) && !(a > 0)) return null;
  if (!(b > 0)) return null;
  return a > b ? 'up' : a < b ? 'down' : 'same';
}

export const estMinutes = (list, setRest) => Math.round(list.reduce((a, x) => a + (Number(x.sets) || 0), 0) * (40 + (setRest || 60)) / 60);
export const fmtClock = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');

// ---- what the program plans for a date ----
// day: the program day merged with that date's override and, once logged, the saved label; null = rest day.
export function dayPlan(date, ctx) {
  const { settings, days, overrides, phases, sessions } = ctx, key = toDateKey(date);
  const { weekNum, dayIndex } = getWeekAndDay(parseDateKey(settings.startDate), date, settings), base = dayAt(dayIndex, days);
  const routine = isRoutineMode(weekNum, phases, settings), phase = routine ? makeRoutinePhase(phases) : phaseForWeek(weekNum, phases);
  const ovr = overrides && overrides[key], saved = sessions && sessions[key];
  let day = ovr && ovr.rest ? null : ovr && ovr.day ? { ...(base || {}), ...ovr.day, ...ovr } : base && ovr ? { ...base, ...ovr } : base;
  if (day && saved) day = { ...day, label: saved.label || day.label, type: saved.type || day.type, color: saved.color || day.color };
  const exercises = day ? (ovr && ovr.exercises ? ovr.exercises : base ? resolveExercises(base, phaseKey(phase)) : []) : [];
  const cardio = ovr && 'cardio' in ovr ? ovr.cardio : (base ? resolveCardio(base, phaseKey(phase)) : resolveCardio(days[dayIndex] || { type: 'rest' }, phaseKey(phase)));
  return { key, weekNum, dayIndex, routine, phase, base, day, exercises, cardio, color: day ? (day.color || CATEGORY_COLORS[day.type] || null) : null };
}
export const listSig = list => (list || []).map(x => x.id + ':' + x.sets + ':' + x.reps).join('|');
export const toSentence = names => names.length <= 1 ? (names[0] || '') : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];

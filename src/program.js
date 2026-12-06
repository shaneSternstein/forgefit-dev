// v15 Program board: pure logic (week/day views, scoped day edits, coaching line, balance line). No React here.
import { addDays, toDateKey, parseDateKey, getToday, startOfWeek, phaseKey, resolveExercises, resolveCardio, isRoutineMode, makeRoutinePhase, phaseForWeek, totalWeeks } from './utils.js';
import { CATEGORY_COLORS } from './theme.js';
import { ffBalance } from './balance.js';
import { compareFocus, normalizeFocus } from './focus.js';
import { toSentence } from './log.js';

export const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const weekStartOf = (settings, w) => addDays(parseDateKey(settings.startDate), (w - 1) * 7);
export const phaseOfWeek = (w, phases, settings) => isRoutineMode(w, phases, settings) ? makeRoutinePhase(phases) : phaseForWeek(w, phases);
export const scopeLabels = routine => routine ? { phase: 'Every week', week: 'This week only' } : { phase: 'This phase', week: 'This week only', all: 'All phases' };

// One day of one week as the board shows it: what the program plans (override first, else the phase template), frozen once logged.
export function dayCard(ctx, w, i) {
  const { settings, days, overrides, phases, sessions, rides } = ctx, date = addDays(weekStartOf(settings, w), i), key = toDateKey(date);
  const base = days[i] || { type: 'rest', label: 'Rest' }, ph = phaseOfWeek(w, phases, settings), pk = phaseKey(ph);
  const ovr = overrides && overrides[key], session = sessions && sessions[key], logged = !!(session && session.finished);
  const shown = logged ? session : (ovr && ovr.label ? ovr : base);
  const rest = !days[i];
  const exercises = rest ? [] : (ovr && ovr.exercises ? ovr.exercises : resolveExercises(base, pk));
  const cardio = ovr && 'cardio' in ovr ? ovr.cardio : resolveCardio(base, pk);
  return { i, name: DAY_NAMES[i], date, key, base, rest, logged, session, exercises, cardio, phase: ph, phaseKey: pk, hasOverride: !!(ovr && (ovr.exercises || 'cardio' in ovr)),
    label: rest ? 'Rest' : (shown.label || base.label), type: shown.type || base.type, color: shown.color || CATEGORY_COLORS[shown.type || base.type] || null, today: key === toDateKey(getToday()), rode: !!(rides && rides[key]) };
}

// Phase keys a scope writes to.
export function scopeKeys(scope, card, phases, routine) {
  if (scope === 'all' && !routine) return phases.map(phaseKey);
  return [card.phaseKey];
}

function setTemplate(days, idx, keys, allKeys, list, cardio, cardioChanged) {
  const out = days.slice(), d = { ...(out[idx] || { id: 'sun', label: 'Rest', type: 'rest' }) };
  if (list) {
    const lists = Array.isArray(d.exercises) ? Object.fromEntries(allKeys.map(k => [k, d.exercises.slice()])) : Object.fromEntries(Object.entries(d.exercises || {}).map(([k, v]) => [k, (v || []).slice()]));
    keys.forEach(k => { lists[k] = list.map(x => ({ ...x })); });
    d.exercises = lists;
  }
  if (cardioChanged) {
    const c = { ...(d.cardio || {}) }, p = { ...(d.peloton || {}) };
    keys.forEach(k => { delete p[k]; if (cardio) c[k] = { ...cardio }; else delete c[k]; });
    d.cardio = c; d.peloton = p;
  }
  out[idx] = d; return out;
}

// Apply one day edit under a scope. snap = { days, overrides } as they were before the edit, so the scope can be changed or undone.
// edit = { list, cardio, cardioChanged }. 'week' writes this date's override; 'phase'/'all' write the template and clear this date's override for what was edited.
export function applyDayEdit(snap, ctx, scope, card, edit) {
  const { days, overrides } = snap, { phases } = ctx, routine = !!ctx.routine;
  const ov = { ...overrides }, cur = { ...(ov[card.key] || {}) }, listChanged = !!edit.list;
  if (scope === 'week') {
    if (listChanged) cur.exercises = edit.list.map(x => ({ ...x }));
    if (edit.cardioChanged) cur.cardio = edit.cardio ? { ...edit.cardio } : null;
    ov[card.key] = cur; return { days, overrides: ov };
  }
  const keys = scopeKeys(scope, card, phases, routine), allKeys = Array.from(new Set([...phases.map(phaseKey), card.phaseKey]));
  const nd = setTemplate(days, card.i, keys, allKeys, listChanged ? edit.list : null, edit.cardio, edit.cardioChanged);
  if (listChanged) delete cur.exercises;
  if (edit.cardioChanged) delete cur.cardio;
  if (Object.keys(cur).length) ov[card.key] = cur; else delete ov[card.key];
  return { days: nd, overrides: ov };
}

// "Week 3 of Phase 1": the line that used to sit on Home. Program mode only.
export function coachLine(phases, w, settings) {
  if (isRoutineMode(w, phases, settings)) return '';
  const ph = phaseForWeek(w, phases); let start = 1;
  for (const p of phases) { if (p === ph) break; start += p.weeks; }
  const idx = Math.max(0, w - start);
  return (ph.weekFocus && ph.weekFocus[idx % 4]) || ph.desc || '';
}

// Plain-words verdict: which groups run light versus the Focus (gap in points of share; 2 or more is flagged).
export const tagOf = gap => gap <= -2 ? 'Light' : gap >= 2 ? 'Heavy' : 'On';
export function plainLine(cmp, focus) {
  const light = cmp.filter(g => g.gap <= -2).sort((a, b) => a.gap - b.gap).map(g => g.name), heavy = cmp.filter(g => g.gap >= 2).sort((a, b) => b.gap - a.gap).slice(0, 2).map(g => g.name);
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1), names = light.map((n, i) => i === 0 ? n : n.toLowerCase());
  const line = light.length ? cap(toSentence(names)) + (light.length > 1 || /s$/.test(light[0]) ? ' are' : ' is') + ' light vs focus: ' + focus.preset : 'Your plan matches your focus: ' + focus.preset;
  return { preset: focus.preset, light, heavy, line };
}
// Date range the Balance numbers cover: one routine week, the whole program, or a single phase (sc = 'all' or a phase index).
export function scopeRange(settings, phases, routine, sc) {
  const progStart = parseDateKey(settings.startDate);
  if (routine) { const start = startOfWeek(getToday()); return { start, end: addDays(start, 6), label: 'one routine week', targets: [phases.length - 1] }; }
  if (sc === 'all' || sc == null || sc >= phases.length) return { start: progStart, end: addDays(progStart, totalWeeks(phases) * 7 - 1), label: 'the whole program', targets: phases.map((p, i) => i) };
  let w0 = 0; for (let i = 0; i < sc; i++) w0 += phases[i].weeks;
  const start = addDays(progStart, w0 * 7); return { start, end: addDays(start, phases[sc].weeks * 7 - 1), label: phases[sc].name, targets: [sc] };
}
// Per-group comparison rows ({name, gap, ...}) for the ribbon; null when nothing is planned.
export function balanceCmp(settings, days, overrides, phases, routine) {
  const rg = scopeRange(settings, phases, routine, 'all'), data = ffBalance('All', 0, settings, days, overrides, phases, {}, { start: rg.start, end: rg.end });
  return data.empty || !data.planTot ? null : compareFocus(data, normalizeFocus(settings.focus));
}
export function balanceLine(ctx) {
  const { settings, days, overrides, phases } = ctx, focus = normalizeFocus(settings.focus), rg = scopeRange(settings, phases, settings.mode === 'routine', 'all');
  const data = ffBalance('All', 0, settings, days, overrides, phases, {}, { start: rg.start, end: rg.end });
  if (data.empty || !data.planTot) return { preset: focus.preset, light: [], heavy: [], line: 'Add exercises to see how your plan balances.', empty: true };
  return { ...plainLine(compareFocus(data, focus), focus), empty: false };
}

// Add or remove one week at the end of the last phase (program mode). Only future, unlogged weeks can be removed.
export const addWeek = phases => phases.map((p, i) => i === phases.length - 1 ? { ...p, weeks: p.weeks + 1 } : p);
export function removeLastWeek(phases, currentWeek) {
  const total = totalWeeks(phases); if (total <= currentWeek || total <= 1) return phases;
  const last = phases[phases.length - 1];
  return last.weeks > 1 ? phases.map((p, i) => i === phases.length - 1 ? { ...p, weeks: p.weeks - 1 } : p) : phases.slice(0, -1);
}

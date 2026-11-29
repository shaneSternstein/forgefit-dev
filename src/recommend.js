// Recommendations: suggested Adds, Replaces and a Full-routine rebalance that close the gap between plan and focus.
// Score = drop in total gap (sum over groups of |plan share - focus share|, in points). That already counts side effects:
// an exercise that fixes one group by pushing another further from focus scores lower. Day types are respected
// (push / pull / legs days only receive matching exercises; Core goes on legs days). Only equipment enabled in Settings is used.
import { EXERCISE_LIBRARY, EQUIPMENT_TYPES } from './constants.js';
import { MUSCLE_TIERS } from './muscleWeights.js';
import { profileFor, exerciseIndex, ffBalance, norm } from './balance.js';
import { addDays, getWeekAndDay, parseDateKey, phaseForWeek, phaseKey, resolveExercises, isRoutineMode, dayAt } from './utils.js';
import { focusShares, FOCUS_GROUPS } from './focus.js';

export const MAX_PER_DAY = 8, MIN_GAIN = 0.5, FULL_STEPS = 6, FULL_PER_DAY = 2;
const PULL_SHOULDER = new Set(['lb_rear_fly', 'lb_hi_lo_rear', 'lb_face_pull']);

export const enabledEquipment = settings => new Set(settings && Array.isArray(settings.equipment) ? settings.equipment : EQUIPMENT_TYPES);

// Which day type a library exercise belongs on: 'push' | 'pull' | 'legs' | null (Full Body is never suggested).
export function libType(x) {
  const m = x.muscle;
  if (m === 'Chest' || m === 'Triceps') return 'push';
  if (m === 'Back' || m === 'Biceps') return 'pull';
  if (m === 'Shoulders') return PULL_SHOULDER.has(x.id) ? 'pull' : 'push';
  if (m === 'Legs' || m === 'Core') return 'legs';
  return null;
}

const groupVec = prof => { const v = {}; MUSCLE_TIERS.forEach(([g, cols]) => { v[g] = cols.reduce((a, c) => a + (prof.w[c] || 0), 0); }); return v; };
const l1 = (T, tgt) => { const tot = FOCUS_GROUPS.reduce((a, g) => a + T[g], 0); return tot ? FOCUS_GROUPS.reduce((a, g) => a + Math.abs(T[g] / tot * 100 - tgt[g]), 0) : 0; };
const shares = T => { const tot = FOCUS_GROUPS.reduce((a, g) => a + T[g], 0), o = {}; FOCUS_GROUPS.forEach(g => { o[g] = tot ? T[g] / tot * 100 : 0; }); return o; };
const effects = (before, after) => FOCUS_GROUPS.map(g => [g, after[g] - before[g]]).filter(([, d]) => Math.abs(d) >= 0.4).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3).map(([g, d]) => ({ group: g, delta: d }));

// How many times each (day, phase) template slot occurs in the range, ignoring dates that have their own override.
function occurrences(settings, days, overrides, phases, range, targets) {
  const N = {}, progStart = parseDateKey(settings.startDate);
  for (let d = new Date(Math.max(range.start, progStart)); d <= range.end; d = addDays(d, 1)) {
    const dk = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    if (dk < settings.startDate) continue;
    const { weekNum, dayIndex } = getWeekAndDay(progStart, d); if (!dayAt(dayIndex, days)) continue;
    if (overrides && overrides[dk] && overrides[dk].exercises) continue;
    const p = isRoutineMode(weekNum, phases, settings) ? phases.length - 1 : phases.indexOf(phaseForWeek(weekNum, phases));
    if (!targets.includes(p)) continue;
    const k = dayIndex + '|' + p; N[k] = (N[k] || 0) + 1;
  }
  return N;
}

// Pure helper shared by the editor and the tests: apply actions to a days array, returning new days with per-phase exercise lists.
export function applyRecActions(days, phases, actions, stamp) {
  const out = days.map(d => ({ ...d, exercises: Array.isArray(d.exercises) ? Object.fromEntries(phases.map(p => [phaseKey(p), [...d.exercises]])) : Object.fromEntries(Object.entries(d.exercises || {}).map(([k, v]) => [k, [...(v || [])]])) }));
  let n = 0;
  actions.forEach(a => a.phases.forEach(p => {
    const key = phaseKey(phases[p]), list = out[a.dayIdx].exercises[key] || (out[a.dayIdx].exercises[key] = []);
    const id = 'custom_' + (stamp || Date.now()) + '_' + (n++);
    if (a.kind === 'add') list.push({ id, name: a.name, equip: a.equip, sets: a.sets, reps: a.reps, note: a.note });
    else { const i = list.findIndex(x => x.id === a.replaceIds[p]); if (i >= 0) list[i] = { id, name: a.name, equip: a.equip, sets: list[i].sets, reps: a.reps, note: a.note }; }
  }));
  return out;
}

// opts: { settings, days, overrides, phases, focus, range:{start,end}, targets:[phase indexes] }
export function recommend(opts) {
  const { settings, days, overrides, phases, focus, range, targets } = opts;
  const tgt = focusShares(focus), index = exerciseIndex(days, overrides), eq = enabledEquipment(settings);
  const base = ffBalance('All', 0, settings, days, overrides, phases, {}, range), T0 = {}; base.groups.forEach(g => { T0[g.name] = g.planVal; });
  const N = occurrences(settings, days, overrides, phases, range, targets);
  const cands = EXERCISE_LIBRARY.filter(x => eq.has(x.equip) && libType(x)).map(x => { const pr = profileFor(x.id, index, x.name); return pr ? { x, type: libType(x), gv: groupVec(pr), key: norm(x.name) } : null; }).filter(Boolean);
  const slots = [];
  for (let d = 0; d < 6; d++) {
    const day = days[d]; if (!day || !['push', 'pull', 'legs'].includes(day.type)) continue;
    if (!targets.some(p => N[d + '|' + p])) continue;
    slots.push({ d, day, lists: targets.map(p => resolveExercises(day, phaseKey(phases[p])).map(e => ({ ...e }))) });
  }
  const profOf = e => profileFor(e.id, index, e.name);
  const state = { T: { ...T0 }, slots, touched: new Set(), perDay: {} };

  const delta = (slot, fn) => { const D = {}; FOCUS_GROUPS.forEach(g => { D[g] = 0; }); targets.forEach((p, ti) => { const n = N[slot.d + '|' + p] || 0; if (n) fn(slot.lists[ti], ti, n, D); }); return D; };
  const score = (D, st) => { const T2 = {}; FOCUS_GROUPS.forEach(g => { T2[g] = Math.max(0, st.T[g] + D[g]); }); return { T2, gain: l1(st.T, tgt) - l1(T2, tgt) }; };
  const finish = (a, D, st) => { const { T2, gain } = score(D, st); a.gain = gain; a.effects = effects(shares(st.T), shares(T2)); a.T2 = T2; return a; };

  function best(st, kind) {
    const out = [];
    st.slots.forEach(slot => {
      const type = slot.day.type;
      cands.forEach(c => {
        if (c.type !== type) return;
        if (slot.lists.some(l => l.some(e => norm(e.name) === c.key))) return;
        if (kind === 'add') {
          if (slot.lists.some(l => l.length >= MAX_PER_DAY)) return;
          const D = delta(slot, (l, ti, n, D2) => { FOCUS_GROUPS.forEach(g => { D2[g] += n * c.x.sets * c.gv[g]; }); });
          out.push(finish({ kind: 'add', dayIdx: slot.d, dayLabel: slot.day.label, name: c.x.name, equip: c.x.equip, sets: c.x.sets, reps: c.x.reps, note: c.x.note, phases: targets, libId: c.x.id }, D, st));
        } else {
          const first = slot.lists[0];
          first.forEach(e => {
            if (st.touched.has(norm(e.name)) || !slot.lists.every(l => l.some(z => norm(z.name) === norm(e.name)))) return;
            const pe = profOf(e); if (!pe) return; const gve = groupVec(pe);
            const D = delta(slot, (l, ti, n, D2) => { const z = l.find(q => norm(q.name) === norm(e.name)); FOCUS_GROUPS.forEach(g => { D2[g] += n * (Number(z.sets) || 0) * (c.gv[g] - gve[g]); }); });
            const replaceIds = {}; targets.forEach((p, ti) => { replaceIds[p] = slot.lists[ti].find(q => norm(q.name) === norm(e.name)).id; });
            out.push(finish({ kind: 'replace', dayIdx: slot.d, dayLabel: slot.day.label, name: c.x.name, equip: c.x.equip, reps: c.x.reps, note: c.x.note, sets: Number(e.sets) || 0, replaceName: e.name, replaceIds, phases: targets, libId: c.x.id }, D, st));
          });
        }
      });
    });
    return out.filter(a => a.gain >= MIN_GAIN).sort((a, b) => b.gain - a.gain);
  }
  // At most `per` suggestions per day so the list is not five near-identical back exercises.
  const diverse = (arr, per, total) => { const c = {}, o = []; arr.forEach(a => { const k = a.dayIdx; c[k] = c[k] || 0; if (c[k] < per && o.length < total) { c[k]++; o.push(a); } }); return o; };
  const strip = a => { const { T2, ...r } = a; return r; };

  const adds = diverse(best(state, 'add'), 2, 6).map(strip), replaces = diverse(best(state, 'replace'), 2, 6).map(strip);

  // Full routine: greedy, best Add-or-Replace each step on a working copy, at most FULL_PER_DAY changes per day.
  const work = { T: { ...T0 }, slots: slots.map(s => ({ ...s, lists: s.lists.map(l => l.map(e => ({ ...e }))) })), touched: new Set() }, steps = [], before = l1(T0, tgt);
  for (let i = 0; i < FULL_STEPS; i++) {
    const open = { ...work, slots: work.slots.filter(s => (steps.filter(a => a.dayIdx === s.d).length) < FULL_PER_DAY) };
    const cand = best(open, 'add').concat(best(open, 'replace')).sort((a, b) => b.gain - a.gain)[0];
    if (!cand) break;
    const slot = work.slots.find(s => s.d === cand.dayIdx);
    slot.lists.forEach((l, ti) => {
      if (cand.kind === 'add') l.push({ id: 'new_' + i, name: cand.name, sets: cand.sets });
      else { const z = l.find(q => q.id === cand.replaceIds[targets[ti]]); z.name = cand.name; z.id = 'new_' + i; }
    });
    work.touched.add(norm(cand.name)); work.T = cand.T2; steps.push(strip(cand));
  }
  return { before: l1(T0, tgt), adds, replaces, full: { steps, before, after: l1(work.T, tgt) }, targets };
}

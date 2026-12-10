// Recommendations: suggested Adds, Replaces and a Full-routine rebalance that close the gap between plan and focus.
// Score = drop in total gap (sum over groups of |plan share - focus share|, in points). That already counts side effects:
// an exercise that fixes one group by pushing another further from focus scores lower. Day types are respected
// (push / pull / legs days only receive matching exercises; Core can go on any day). Only equipment enabled in Settings is used.
// With a target group, candidates must really work that group and are ranked by how much of THAT group's gap they close,
// as long as they do not make the total gap clearly worse.
import { EQUIPMENT_TYPES } from './constants.js';
import { MUSCLE_TIERS } from './muscleWeights.js';
import { FULL_LIBRARY, enabledEquipment, canon } from './library.js';
import { profileFor, exerciseIndex, ffBalance } from './balance.js';
import { addDays, getWeekAndDay, parseDateKey, phaseForWeek, phaseKey, resolveExercises, isRoutineMode, dayAt } from './utils.js';
import { focusShares, FOCUS_GROUPS } from './focus.js';

export { enabledEquipment };
export const MAX_PER_DAY = 8, MIN_GAIN = 0.5, FULL_STEPS = 6, FULL_PER_DAY = 2, TARGET_MIN = 0.2, TARGET_MAX_WORSE = 1.0, TARGET_MIN_WEIGHT = 0.5;

// Which day type an exercise belongs on, from its primary muscle group: 'push' | 'pull' | 'legs' | 'any' (Core) | null (never suggested).
export function dayTypeFor(x, prof) {
  if (!prof || (x && x.muscle === 'Full Body')) return null;
  const g = prof.g;
  if (g === 'Core') return 'any';
  if (g === 'Chest' || g === 'Triceps') return 'push';
  if (g === 'Back' || g === 'Biceps') return 'pull';
  if (g === 'Shoulders') return (prof.w['Rear delt'] || 0) >= 0.5 ? 'pull' : 'push';
  return 'legs';
}
// Day types a program can have. push/pull/legs take their own exercises; upper takes push and pull, lower takes legs, full takes everything; 'any' exercises (Core) fit anywhere.
export const DAY_TYPES = ['push', 'pull', 'legs', 'upper', 'lower', 'full'];
export const dayAccepts = (dayType, exType) => exType === 'any' || dayType === 'full' || dayType === exType || (dayType === 'upper' && (exType === 'push' || exType === 'pull')) || (dayType === 'lower' && exType === 'legs');
export const libType = x => dayTypeFor(x, profileFor(x.id, {}, x.name, x));
export const suggestable = x => x.cat !== 'x' && x.cat !== 'o' && x.lvl !== 2;   // no strongman, olympic or expert-level imports

const groupVec = prof => { const v = {}; MUSCLE_TIERS.forEach(([g, cols]) => { v[g] = cols.reduce((a, c) => a + (prof.w[c] || 0), 0); }); return v; };
const NG = FOCUS_GROUPS.length;
const vecOf = o => FOCUS_GROUPS.map(g => o[g]);
const sharesA = T => { let tot = 0; for (let i = 0; i < NG; i++) tot += T[i]; return T.map(v => (tot ? v / tot * 100 : 0)); };
const effectsA = (b, a) => FOCUS_GROUPS.map((g, i) => [g, a[i] - b[i]]).filter(([, d]) => Math.abs(d) >= 0.4).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, 3).map(([g, d]) => ({ group: g, delta: d }));

// How many times each (day, phase) template slot occurs in the range, ignoring dates that have their own override.
function occurrences(settings, days, overrides, phases, range, targets) {
  const N = {}, progStart = parseDateKey(settings.startDate);
  for (let d = new Date(Math.max(range.start, progStart)); d <= range.end; d = addDays(d, 1)) {
    const dk = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    if (dk < settings.startDate) continue;
    const { weekNum, dayIndex } = getWeekAndDay(progStart, d, settings); if (!dayAt(dayIndex, days)) continue;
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
    if (a.kind === 'sets' || a.kind === 'remove') { n--; const i = list.findIndex(x => x.id === a.replaceIds[p]); if (i >= 0) { if (a.kind === 'remove') list.splice(i, 1); else list[i] = { ...list[i], sets: a.newSets }; } return; }
    if (a.kind === 'add') list.push({ id, name: a.name, equip: a.equip, sets: a.sets, reps: a.reps, note: a.note });
    else { const i = list.findIndex(x => x.id === a.replaceIds[p]); if (i >= 0) list[i] = { id, name: a.name, equip: a.equip, sets: list[i].sets, reps: a.reps, note: a.note }; }
  }));
  return out;
}

// opts: { settings, days, overrides, phases, focus, range:{start,end}, targets:[phase indexes], target: group name or null }
export function recommend(opts) {
  const { settings, days, overrides, phases, focus, range, targets } = opts, target = opts.target && FOCUS_GROUPS.includes(opts.target) ? opts.target : null;
  const tgt = focusShares(focus), tgtA = vecOf(tgt), index = exerciseIndex(days, overrides), eq = enabledEquipment(settings), tI = target ? FOCUS_GROUPS.indexOf(target) : -1;
  const base = ffBalance('All', 0, settings, days, overrides, phases, {}, range), byG = {}; base.groups.forEach(g => { byG[g.name] = g.planVal; });
  const T0 = vecOf(byG), N = occurrences(settings, days, overrides, phases, range, targets);
  const l1a = T => { let tot = 0; for (let i = 0; i < NG; i++) tot += T[i]; if (!tot) return 0; let s = 0; for (let i = 0; i < NG; i++) s += Math.abs(T[i] / tot * 100 - tgtA[i]); return s; };
  const cands = FULL_LIBRARY.filter(x => eq.has(x.equip) && suggestable(x)).map(x => { const pr = profileFor(x.id, index, x.name, x), type = dayTypeFor(x, pr); return type ? { x, type, gv: vecOf(groupVec(pr)), key: canon(x.name) } : null; }).filter(Boolean);
  const slots = [];
  for (let d = 0; d < days.length; d++) {
    const day = days[d]; if (!day || !DAY_TYPES.includes(day.type)) continue;
    if (!targets.some(p => N[d + '|' + p])) continue;
    slots.push({ d, day, lists: targets.map(p => resolveExercises(day, phaseKey(phases[p])).map(e => ({ ...e }))), M: targets.reduce((a, p) => a + (N[d + '|' + p] || 0), 0) });
  }
  const info = new Map(), infoOf = e => { const k = e.id + '|' + e.name; if (!info.has(k)) { const pe = profileFor(e.id, index, e.name, e); info.set(k, pe ? { gv: vecOf(groupVec(pe)), type: dayTypeFor(e, pe) } : null); } return info.get(k); };
  const buf = new Float64Array(NG); let bufTot = 0;
  const evalD = (T, K, cv, ev) => { let tot = 0; for (let i = 0; i < NG; i++) { let v = T[i] + K * (cv[i] - (ev ? ev[i] : 0)); if (v < 0) v = 0; buf[i] = v; tot += v; } bufTot = tot; if (!tot) return 0; let s = 0; for (let i = 0; i < NG; i++) s += Math.abs(buf[i] / tot * 100 - tgtA[i]); return s; };
  const dayOk = (c, slot) => dayAccepts(slot.day.type, c.type);
  const order = (a, b) => target ? (b.tgain - a.tgain) || (b.gain - a.gain) : b.gain - a.gain;

  function best(st, kind) {
    const out = [], base1 = l1a(st.T), tTot = st.T.reduce((a, v) => a + v, 0), tBefore = tI >= 0 ? Math.abs((tTot ? st.T[tI] / tTot * 100 : 0) - tgtA[tI]) : 0;
    const consider = (a, s) => {
      const gain = base1 - s, tgain = tI >= 0 ? tBefore - Math.abs((bufTot ? buf[tI] / bufTot * 100 : 0) - tgtA[tI]) : 0;
      if (target ? !(tgain >= TARGET_MIN && gain >= -TARGET_MAX_WORSE) : !(gain >= MIN_GAIN)) return;
      a.gain = gain; if (target) a.tgain = tgain; a.T1 = st.T; a.T2 = Array.from(buf); out.push(a);
    };
    st.slots.forEach(slot => {
      const keys = slot.lists.map(l => new Set(l.map(e => canon(e.name)))), full = slot.lists.some(l => l.length >= MAX_PER_DAY);
      let exs = null;
      if (kind === 'replace') exs = slot.lists[0].map(e => {
        const ce = canon(e.name), ie = infoOf(e);
        if (!ie || st.touched.has(ce) || !slot.lists.every((l, ti) => keys[ti].has(ce))) return null;
        let K = 0; slot.lists.forEach((l, ti) => { const z = l.find(q => canon(q.name) === ce); K += (N[slot.d + '|' + targets[ti]] || 0) * (Number(z.sets) || 0); });
        return { e, ie, K };
      }).filter(Boolean);
      cands.forEach(c => {
        if (!dayOk(c, slot) || (tI >= 0 && c.gv[tI] < TARGET_MIN_WEIGHT) || keys.some(k => k.has(c.key))) return;
        if (kind === 'add') {
          if (full) return;
          const s = evalD(st.T, slot.M * c.x.sets, c.gv, null);
          consider({ kind: 'add', dayIdx: slot.d, dayLabel: slot.day.label, name: c.x.name, equip: c.x.equip, sets: c.x.sets, reps: c.x.reps, note: c.x.note, phases: targets, libId: c.x.id }, s);
        } else exs.forEach(({ e, ie, K }) => {
          if (ie.type !== c.type) return;                                   // swap like for like: push for push, pull for pull, core for core
          if (tI >= 0 && c.gv[tI] < ie.gv[tI] + 0.25) return;
          const s = evalD(st.T, K, c.gv, ie.gv);
          consider({ kind: 'replace', dayIdx: slot.d, dayLabel: slot.day.label, name: c.x.name, equip: c.x.equip, reps: c.x.reps, note: c.x.note, sets: Number(e.sets) || 0, replaceName: e.name, replaceIds: null, _rid: e, phases: targets, libId: c.x.id }, s);
        });
      });
    });
    return out.sort(order);
  }
  // At most `per` suggestions per day so the list is not five near-identical back exercises.
  const diverse = (arr, per, total) => { const c = {}, o = []; arr.forEach(a => { const k = a.dayIdx; c[k] = c[k] || 0; if (c[k] < per && o.length < total) { c[k]++; o.push(a); } }); return o; };
  const slotOf = (st, d) => st.slots.find(s => s.d === d);
  const strip = (a, st) => {   // fill in the details only for suggestions that are shown or applied
    const { T1, T2, _rid, ...r } = a; r.effects = effectsA(sharesA(T1), sharesA(T2));
    if (a.kind === 'replace') { const slot = slotOf(st, a.dayIdx), ce = canon(a.replaceName); r.replaceIds = {}; targets.forEach((p, ti) => { r.replaceIds[p] = slot.lists[ti].find(q => canon(q.name) === ce).id; }); }
    return r;
  };

  const state = { T: T0, slots, touched: new Set() };
  const perDay = opts.perDay || 2, limit = opts.limit || 6;
  const adds = diverse(best(state, 'add'), perDay, limit).map(a => strip(a, state)), replaces = diverse(best(state, 'replace'), perDay, limit).map(a => strip(a, state));

  // Full routine: greedy, best Add-or-Replace each step on a working copy, at most FULL_PER_DAY changes per day.
  const work = { T: T0, slots: slots.map(s => ({ ...s, lists: s.lists.map(l => l.map(e => ({ ...e }))) })), touched: new Set() }, steps = [], before = l1a(T0);
  for (let i = 0; i < FULL_STEPS; i++) {
    const open = { ...work, slots: work.slots.filter(s => steps.filter(a => a.dayIdx === s.d).length < FULL_PER_DAY) };
    const cand = best(open, 'add').concat(best(open, 'replace')).sort(order)[0];
    if (!cand) break;
    steps.push(strip(cand, work));
    const slot = slotOf(work, cand.dayIdx);
    slot.lists.forEach((l, ti) => {
      if (cand.kind === 'add') l.push({ id: 'new_' + i, name: cand.name, sets: cand.sets });
      else { const z = l.find(q => q.id === steps[steps.length - 1].replaceIds[targets[ti]]); z.name = cand.name; z.id = 'new_' + i; }
    });
    work.touched.add(canon(cand.name)); work.T = cand.T2;
  }
  const sh0 = sharesA(T0), gaps = FOCUS_GROUPS.map((g, i) => ({ name: g, gap: sh0[i] - tgtA[i] })).sort((a, b) => a.gap - b.gap);
  const none = target && gaps.find(x => x.name === target).gap >= -TARGET_MIN;   // already at or above its focus: nothing to add for it
  return { before, adds: none ? [] : adds, replaces: none ? [] : replaces, full: none ? { steps: [], before, after: before } : { steps, before, after: l1a(work.T) }, targets, target, gaps, focusShares: tgt };
}

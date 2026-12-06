// Weekly-set balance: how many (fractional) sets each muscle group gets per week, compared with an aim range from Focus.
// Evidence base: fractional set counting (indirect sets count partly) predicts growth best (Pelland et al. 2025, Sports Medicine);
// growth is detectable from about 4 weekly sets and returns diminish steadily (about 20+ is high); per-session gains taper past about 11 sets.
// The aim ranges are adjustable defaults, not published thresholds. No React here.
import { MUSCLE_TIERS } from './muscleWeights.js';
import { FULL_LIBRARY, enabledEquipment, canon } from './library.js';
import { profileFor, exerciseIndex, ffBalance, primaryGroup } from './balance.js';
import { dialOf, FOCUS_GROUPS } from './focus.js';
import { dayTypeFor, suggestable, DAY_TYPES, dayAccepts } from './recommend.js';
import { phaseKey, resolveExercises } from './utils.js';

// Default Normal aim per muscle, in weekly sets (fractional counting). Low and High are derived from it. Adjustable in Focus (settings.aims).
// Based on three published PPL programs plus the 10-20 "middle" position in the literature; my reading, not a published standard.
export const DEFAULT_AIMS = { Chest: [10, 20], Back: [14, 26], Shoulders: [12, 26], Biceps: [8, 18], Triceps: [8, 18], Core: [4, 12], Quads: [8, 16], Hamstrings: [6, 12], Glutes: [6, 15], Calves: [6, 12] };
const validAim = a => Array.isArray(a) && a.length === 2 && Number.isInteger(a[0]) && Number.isInteger(a[1]) && a[0] >= 1 && a[1] > a[0] && a[1] <= 60;
export const normalAim = (settings, g) => { const a = settings && settings.aims && settings.aims[g]; return validAim(a) ? a : DEFAULT_AIMS[g]; };
// Dial 0 Low: half the Normal floor up to just under it. Dial 2 High: just over the Normal ceiling up to 1.5 times it.
export const aimFor = (settings, dial, g) => { const [lo, hi] = normalAim(settings, g); return dial === 0 ? [Math.max(1, Math.ceil(lo / 2)), Math.max(lo - 1, Math.round(hi * 0.55))] : dial === 2 ? [hi + 1, Math.round(hi * 1.5)] : [lo, hi]; };
export const GROWTH_MIN = 4, SESSION_MAX = 11, FAR_ABOVE = 20;
export const STATUS = { behind: 'Behind', on: 'On aim', above: 'Above' };
const r1 = v => Math.round(v * 10) / 10;

export const aimOf = (settings, focus, g) => aimFor(settings, dialOf(focus, g), g);
export const statusOf = (v, aim) => v < aim[0] - 1e-9 ? STATUS.behind : v > aim[1] + 1e-9 ? STATUS.above : STATUS.on;
export const gapOf = (v, aim) => v < aim[0] ? r1(v - aim[0]) : v > aim[1] ? r1(v - aim[1]) : 0;

const groupVec = prof => { const v = {}; MUSCLE_TIERS.forEach(([g, cols]) => { v[g] = cols.reduce((a, c) => a + (prof && prof.w && prof.w[c] || 0), 0); }); return v; };
export { groupVec };

// range = { start, end } (Dates). Returns one row per group { name, value, aim, status, gap }, or null when nothing is planned.
export function weeklyRows(settings, days, overrides, phases, focus, range) {
  const data = ffBalance('All', 0, settings, days, overrides, phases, {}, range);
  if (data.empty || !data.planTot) return null;
  const weeks = Math.max(1, Math.round(((range.end - range.start) / 864e5 + 1) / 7));
  return data.groups.map(g => { const aim = aimOf(settings, focus, g.name), value = r1(g.planVal / weeks); return { name: g.name, value, aim, status: statusOf(value, aim), gap: gapOf(value, aim) }; });
}

// Groups that get more than SESSION_MAX sets in one session: [{ group, sets }].
export function sessionHeavy(exercises) {
  const tot = {}; (exercises || []).forEach(x => {
    const n = Number(x.sets) || 0; if (!n) return; const v = groupVec(profileFor(x.id, {}, x.name));
    FOCUS_GROUPS.forEach(g => { tot[g] = (tot[g] || 0) + v[g] * n; });
  });
  return FOCUS_GROUPS.filter(g => tot[g] > SESSION_MAX).map(g => ({ group: g, sets: r1(tot[g]) }));
}

// Suggestions for one muscle group. opts: { settings, days, overrides, phases, focus, range, targets:[phase idx], target }
// Returns ranked cards [{ kind:'add'|'replace', name, equip, sets, reps, note, libId, dayIdx, dayLabel, phases, from, to, effects:[{group,from,to,delta}], worked:[groups], replaceName?, replaceIds? }].
export function suggest(opts) {
  const { settings, days, overrides, phases, focus, range, targets, target } = opts, rows = weeklyRows(settings, days, overrides, phases, focus, range);
  if (!rows || !FOCUS_GROUPS.includes(target)) return [];
  const cur = {}; rows.forEach(r => { cur[r.name] = r.value; });
  const aimBy = {}; rows.forEach(r => { aimBy[r.name] = r.aim; });
  const index = exerciseIndex(days, overrides), eq = enabledEquipment(settings), p0 = targets[0];
  const slots = []; days.forEach((day, d) => { if (d < 6 && day && DAY_TYPES.includes(day.type)) slots.push({ d, day, lists: targets.map(p => resolveExercises(day, phaseKey(phases[p])).map(e => ({ ...e }))) }); });
  const have = new Set(); slots.forEach(s => s.lists[0].forEach(e => have.add(canon(e.name))));
  const sessionOf = (slot, extra) => { const tot = {}; slot.lists[0].forEach(e => { const v = groupVec(profileFor(e.id, index, e.name)), n = Number(e.sets) || 0; FOCUS_GROUPS.forEach(g => { tot[g] = (tot[g] || 0) + v[g] * n; }); }); return tot; };
  const sess = slots.map(s => sessionOf(s));
  // score: how much of the target's missing range the change fills, minus overshoot, minus side effects that push another group above its aim.
  const score = (delta) => {
    const t = delta[target], lo = aimBy[target][0], hi = aimBy[target][1], c = cur[target]; if (t < 0.5) return null;
    let s = Math.min(t, Math.max(0, hi - c)) - 0.6 * Math.max(0, c + t - hi);
    FOCUS_GROUPS.forEach(g => { if (g === target) return; const d = delta[g] || 0, a = aimBy[g], b0 = cur[g], b1 = b0 + d;
      if (d > 0.4 && statusOf(b0, a) !== STATUS.above && statusOf(b1, a) === STATUS.above) s -= 3;
      else if (d > 0.4 && statusOf(b0, a) === STATUS.above) s -= 2;
      else if (d > 0.4 && statusOf(b0, a) === STATUS.behind) s += 0.4 * Math.min(d, a[0] - b0);
      if (d < -0.4 && statusOf(b0, a) !== STATUS.behind && statusOf(b1, a) === STATUS.behind) s -= 3; });
    return s;
  };
  const fxOf = (delta) => FOCUS_GROUPS.filter(g => g !== target && Math.abs(delta[g] || 0) >= 0.5).sort((a, b) => Math.abs(delta[b]) - Math.abs(delta[a])).slice(0, 3).map(g => ({ group: g, from: cur[g], to: r1(cur[g] + delta[g]), delta: r1(delta[g]) }));
  const cands = [];
  FULL_LIBRARY.forEach(x => {
    if (!eq.has(x.equip) || !suggestable(x) || primaryGroup(x) !== target) return;
    const prof = profileFor(x.id, index, x.name), type = dayTypeFor(x, prof); if (!type || have.has(canon(x.name))) return;
    const gv = groupVec(prof), n = Math.max(2, Math.min(5, Number(x.sets) || 3)), vec = {}; FOCUS_GROUPS.forEach(g => { vec[g] = gv[g] * n; });
    cands.push({ x, prof, type, n, vec, gv });
  });
  const out = [];
  cands.forEach(c => {
    const ok = slots.filter(s => dayAccepts(s.day.type, c.type)); if (!ok.length) return;
    const best = ok.map(s => ({ s, over: (sess[slots.indexOf(s)][target] || 0) + c.vec[target] > SESSION_MAX ? 1 : 0, have: sess[slots.indexOf(s)][target] || 0 })).sort((a, b) => a.over - b.over || a.have - b.have || a.s.d - b.s.d)[0].s;
    const sc = score(c.vec); if (sc == null) return;
    out.push({ kind: 'add', score: sc, name: c.x.name, equip: c.x.equip, sets: c.n, reps: c.x.reps, note: c.x.note || '', libId: c.x.id, dayIdx: best.d, dayLabel: best.day.label, phases: targets, from: cur[target], to: r1(cur[target] + c.vec[target]), effects: fxOf(c.vec), worked: FOCUS_GROUPS.filter(g => c.gv[g] >= 0.3) });
    // swaps: replace an existing move on a matching day (its set count stays)
    ok.forEach(s => s.lists[0].forEach((e, ei) => {
      if (ei === 0) return;   // never swap out a day's first (main) lift
      const pe = profileFor(e.id, index, e.name); if (!pe || canon(e.name) === canon(c.x.name)) return;
      const ge = groupVec(pe), ns = Number(e.sets) || 0, delta = {}; FOCUS_GROUPS.forEach(g => { delta[g] = c.gv[g] * ns - ge[g] * ns; });
      const sw = score(delta); if (sw == null || sw < 1) return;
      out.push({ kind: 'replace', score: sw - 1, name: c.x.name, equip: c.x.equip, sets: ns, reps: c.x.reps, note: c.x.note || '', libId: c.x.id, dayIdx: s.d, dayLabel: s.day.label, phases: targets, from: cur[target], to: r1(cur[target] + delta[target]), effects: fxOf(delta), worked: FOCUS_GROUPS.filter(g => c.gv[g] >= 0.3), replaceName: e.name, _slot: s, _e: e });
    }));
  });
  out.sort((a, b) => b.score - a.score);
  const seen = new Set(), res = [];
  out.forEach(a => { const k = a.kind + '|' + a.name + (a.kind === 'replace' ? '|' + a.replaceName + a.dayIdx : ''); if (seen.has(k)) return; seen.add(k); if (a.kind === 'add' && res.filter(r => r.kind === 'add' && r.name === a.name).length) return; res.push(a); });
  // one swap per replaced exercise, one add per exercise; keep adds first when scores tie
  const swapsSeen = new Set();
  const final = res.filter(a => { if (a.kind !== 'replace') return true; const k = a.dayIdx + '|' + a.replaceName; if (swapsSeen.has(k)) return false; swapsSeen.add(k); return true; }).slice(0, 40);
  final.forEach(a => { if (a.kind === 'replace') { a.replaceIds = {}; targets.forEach((p, ti) => { const hit = a._slot.lists[ti].find(q => canon(q.name) === canon(a.replaceName)); if (hit) a.replaceIds[p] = hit.id; }); } delete a._slot; delete a._e; });
  return final;
}

// Which groups one exercise works, as weekly sets from this exercise: [{ group, sets }] (0.5 or more), biggest first.
export function exerciseGroups(x) {
  const v = groupVec(profileFor(x.id, {}, x.name)), n = Number(x.sets) || 0;
  return FOCUS_GROUPS.map(g => ({ group: g, sets: r1(v[g] * n) })).filter(o => o.sets >= 0.5).sort((a, b) => b.sets - a.sets);
}

// Ways to bring an Above muscle down: drop one set of, or remove, exercises that work it. opts as for suggest().
// Returns cards { kind:'sets'|'remove', name, equip, sets, newSets, dayIdx, dayLabel, phases, replaceIds, from, to, effects }.
export function trim(opts) {
  const { settings, days, overrides, phases, focus, range, targets, target } = opts, rows = weeklyRows(settings, days, overrides, phases, focus, range);
  if (!rows || !FOCUS_GROUPS.includes(target)) return [];
  const cur = {}, aimBy = {}; rows.forEach(r => { cur[r.name] = r.value; aimBy[r.name] = r.aim; });
  const index = exerciseIndex(days, overrides), out = [];
  days.forEach((day, d) => {
    if (d >= 6 || !day || !DAY_TYPES.includes(day.type)) return;
    resolveExercises(day, phaseKey(phases[targets[0]])).forEach(e => {
      const gv = groupVec(profileFor(e.id, index, e.name)), n = Number(e.sets) || 0, per = gv[target]; if (!n || per * n < 0.5) return;
      const opt = (kind, k) => { const delta = {}; FOCUS_GROUPS.forEach(g => { delta[g] = -gv[g] * k; }); return { kind, delta, k }; };
      const options = [...(n > 1 ? [opt('sets', 1)] : []), opt('remove', n)];
      let best = null;
      options.forEach(o => {
        const to = cur[target] + o.delta[target]; let sc = -Math.abs(to - aimBy[target][1]) - (to < aimBy[target][0] ? 2 * (aimBy[target][0] - to) : 0);
        FOCUS_GROUPS.forEach(g => { if (g === target) return; const b0 = cur[g], b1 = b0 + o.delta[g]; if (statusOf(b0, aimBy[g]) !== STATUS.behind && statusOf(b1, aimBy[g]) === STATUS.behind) sc -= 3; else if (statusOf(b0, aimBy[g]) === STATUS.behind && o.delta[g] < -0.4) sc -= 2; });
        if (o.kind === 'remove') sc -= 0.5;
        if (!best || sc > best.sc) best = { ...o, sc, to };
      });
      if (!best) return;
      const ids = {}; targets.forEach(p => { const hit = resolveExercises(day, phaseKey(phases[p])).find(q => canon(q.name) === canon(e.name)); if (hit) ids[p] = hit.id; });
      const fx = FOCUS_GROUPS.filter(g => g !== target && Math.abs(best.delta[g]) >= 0.5).sort((a, b) => Math.abs(best.delta[b]) - Math.abs(best.delta[a])).slice(0, 3).map(g => ({ group: g, from: cur[g], to: r1(cur[g] + best.delta[g]), delta: r1(best.delta[g]) }));
      out.push({ kind: best.kind, score: best.sc, name: e.name, equip: e.equip, sets: n, newSets: best.kind === 'sets' ? n - 1 : 0, reps: e.reps, dayIdx: d, dayLabel: day.label, phases: targets, replaceIds: ids, from: cur[target], to: r1(best.to), effects: fx });
    });
  });
  return out.sort((a, b) => b.score - a.score).slice(0, 12);
}

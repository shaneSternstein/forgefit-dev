// Best sets, estimated max and PRs: pure, imports nothing from log.js so both log.js and progress.js can use it.
import { isWorkSet } from './utils.js';
const num = v => parseFloat(v) || 0;

// ---- sets, best set, estimated max ----
// Estimated max (Epley): weight x (1 + reps / 30). Reps above 12 count as 12, so long sets never inflate it.
export const estMax = (w, reps) => { const W = num(w), R = Math.min(num(reps), 12); return W > 0 && R > 0 ? W * (1 + R / 30) : 0; };
const isLoaded = s => num(s.weight) > 0 && num(s.reps) > 0 && !s.hold;
const isReps = s => !(num(s.weight) > 0) && num(s.reps) > 0 && !s.hold;
const isHold = s => !!s.hold && num(s.weight) > 0;
// What one exercise looked like in one session: kind, best set, estimated max and a number to compare sessions by.
export function sessionBest(sets) {
  const work = (sets || []).filter(isWorkSet);
  const loaded = work.filter(isLoaded);
  if (loaded.length) {
    let best = null; loaded.forEach(s => { const e = estMax(s.weight, s.reps); if (!best || e > best.est || (e === best.est && num(s.weight) > best.weight)) best = { weight: num(s.weight), reps: num(s.reps), est: e }; });
    return { kind: 'loaded', value: best.est, set: best, text: fmt(best.weight) + ' × ' + fmt(best.reps), est: best.est, sets: work.length, volume: loaded.reduce((a, s) => a + num(s.weight) * num(s.reps), 0) };
  }
  const holds = work.filter(isHold);
  if (holds.length) { const t = Math.max(...holds.map(s => num(s.weight))); return { kind: 'time', value: t, text: fmt(t) + ' s', sets: work.length, volume: 0 }; }
  const reps = work.filter(isReps);
  if (reps.length) { const r = Math.max(...reps.map(s => num(s.reps))); return { kind: 'reps', value: r, text: fmt(r) + ' reps', sets: work.length, volume: 0 }; }
  return null;
}
export const fmt = n => { const r = Math.round(n * 100) / 100; return String(r); };

// Every session an exercise appears in, oldest first: [{ date, best }].
export function exerciseHistory(sessions, exId, before) {
  const out = [];
  Object.keys(sessions || {}).sort().forEach(k => {
    if (before && k >= before) return;
    const b = sessionBest(sessions[k] && sessions[k].exercises && sessions[k].exercises[exId]); if (b) out.push({ date: k, best: b });
  });
  return out;
}

// ---- PRs ----
// A PR is a session whose best beats every earlier session of that exercise (estimated max for loaded work, seconds for holds, reps for bodyweight).
// The first time you do an exercise is a baseline, not a PR. Warm-ups never count.
export function prsFor(sessions, exId, list) {
  const hist = exerciseHistory(sessions, exId), out = [];
  let top = 0;
  hist.forEach((h, i) => { if (i > 0 && h.best.value > top + 1e-9) out.push({ date: h.date, exId, best: h.best, prev: top }); top = Math.max(top, h.best.value); });
  return out;
}
// PRs set in one workout (the exercises of `list` as logged in exSets) against earlier sessions: used by the recap.
export function findPRs(list, exSets, sessions, dateKey) {
  const out = [];
  (list || []).forEach(ex => {
    const b = sessionBest(exSets && exSets[ex.id]); if (!b) return;
    const hist = exerciseHistory(sessions, ex.id, dateKey); if (!hist.length) return;
    const prev = Math.max(...hist.map(h => h.best.value));
    if (b.value > prev + 1e-9) out.push({ exId: ex.id, name: ex.name, kind: b.kind, text: b.text, weight: b.kind === 'loaded' ? b.set.weight : b.value, reps: b.kind === 'loaded' ? b.set.reps : 0, est: b.est || 0, prev, timed: b.kind === 'time' });
  });
  return out;
}

// Starting plan generator for the setup wizard. Answers in, a whole program out: days, phases, focus and equipment. No React here.
// Picks exercises from the library by equipment, day type and muscle slot, then adds up to three exercises for muscles that still read Behind.
import { FULL_LIBRARY, canon } from './library.js';
import { EQUIPMENT_TYPES } from './constants.js';
import { profileFor, primaryGroup } from './balance.js';
import { dayTypeFor, suggestable, applyRecActions, dayAccepts } from './recommend.js';
import { weeklyRows, suggest, trim, STATUS, aimOf, exerciseGroups } from './bands.js';
import { applyPreset, FOCUS_PRESETS, dialOf } from './focus.js';
import { enabledEquipment } from './library.js';
import { startOfWeek, getToday, toDateKey, addDays, phaseKey } from './utils.js';

export const GOALS = [['muscle', 'Build muscle', 'Moderate to high volume, 8–15 reps on most lifts.'], ['strength', 'Get stronger', 'Main lifts at 4–6 reps, other compound lifts at 6–8, accessories at 8–12.'], ['general', 'Stay fit and healthy', 'A balanced plan that is quick to recover from.']];
export const CARDIO_PICKS = [['run', 'Run', 'Easy pace, 20–30 min'], ['bike', 'Bike', 'Easy ride, 30 min'], ['swim', 'Swim', 'Steady laps, 20–30 min'], ['walk', 'Walk', 'Brisk walk, 30–45 min'], ['row', 'Row', 'Steady, 20 min'], ['elliptical', 'Elliptical', 'Steady, 25 min']];
export const WIZARD_FOCI = ['Balanced', 'Upper focus', 'Lower focus', 'Glute focus', 'V-taper', 'Classic physique'];
export const EQUIPMENT_SETS = [['gym', 'Full gym', 'Barbells, machines, cables, dumbbells', null],
  ['home', 'Home dumbbells', 'Dumbbells, bench, pull-up bar', ['Dumbbells', 'Bodyweight', 'Kettlebells', 'Bands', 'Pull-up bar']],
  ['body', 'Bodyweight only', 'No equipment', ['Bodyweight']]];
export const equipmentOffFor = (key, custom) => { if (key === 'custom') { const on = new Set([...(custom || []), 'Bodyweight']); return EQUIPMENT_TYPES.filter(t => !on.has(t)); } const e = EQUIPMENT_SETS.find(x => x[0] === key); return !e || !e[3] ? [] : EQUIPMENT_TYPES.filter(t => !e[3].includes(t)); };
const HEAVY = ['Barbell', 'Machine', 'Cable', 'Smith machine', 'Levergym'];
// small exercise pools (no barbell, machines or cables): fewer days and full-body splits work better
export const limitedEquip = (key, custom) => { const off = equipmentOffFor(key, custom); return HEAVY.every(t => off.includes(t)); };

const S = (g, c, t) => ({ g, c: !!c, t });
const SLOTS = {
  push: [S('Chest', 1), S('Shoulders', 1, 'push'), S('Chest'), S('Shoulders', 0, 'push'), S('Triceps'), S('Triceps'), S('Chest')],
  pull: [S('Back', 1), S('Back', 1), S('Back'), S('Shoulders', 0, 'pull'), S('Biceps'), S('Biceps'), S('Back')],
  legs: [S('Quads', 1), S('Hamstrings', 1), S('Glutes'), S('Quads'), S('Calves'), S('Core'), S('Hamstrings')],
  upper: [S('Chest', 1), S('Back', 1), S('Shoulders', 0, 'push'), S('Back'), S('Biceps'), S('Triceps'), S('Chest')],
  lower: [S('Quads', 1), S('Hamstrings', 1), S('Glutes'), S('Quads'), S('Calves'), S('Core'), S('Calves')],
  full: [S('Quads', 1), S('Chest', 1), S('Back', 1), S('Hamstrings'), S('Shoulders'), S('Biceps'), S('Triceps')],
  chest: [S('Chest', 1), S('Chest', 1), S('Chest'), S('Triceps'), S('Triceps'), S('Chest'), S('Triceps')],
  backbi: [S('Back', 1), S('Back', 1), S('Back'), S('Biceps'), S('Biceps'), S('Back'), S('Biceps')],
  shoulders: [S('Shoulders', 1, 'push'), S('Shoulders', 0, 'push'), S('Shoulders', 0, 'pull'), S('Shoulders'), S('Shoulders'), S('Core'), S('Shoulders')],
  chestback: [S('Chest', 1), S('Back', 1), S('Chest', 1), S('Back', 1), S('Chest'), S('Back'), S('Back')],
  sharms: [S('Shoulders', 1, 'push'), S('Shoulders', 0, 'push'), S('Shoulders', 0, 'pull'), S('Biceps', 1), S('Triceps', 1), S('Biceps'), S('Triceps')],
  arms: [S('Biceps', 1), S('Triceps', 1), S('Biceps'), S('Triceps'), S('Biceps'), S('Triceps'), S('Core')]
};
// split key -> [label, day type, slot list]
const D = (label, type, slots) => ({ label, type, slots: slots || type });
export const SPLITS = {
  3: [{ key: 'fb', name: 'Full body ×3', desc: 'Every muscle three times a week. Simple, good for beginners.', rec: 1, days: [D('Full body A', 'full'), D('Full body B', 'full'), D('Full body C', 'full')] },
    { key: 'ppl3', name: 'Push / Pull / Legs', desc: 'Once a week each. Fewer, longer sessions.', days: [D('Push', 'push'), D('Pull', 'pull'), D('Legs', 'legs')] }],
  4: [{ key: 'ul', name: 'Upper / Lower ×2', desc: 'Each muscle twice a week with room to recover.', rec: 1, days: [D('Upper A', 'upper'), D('Lower A', 'lower'), D('Upper B', 'upper'), D('Lower B', 'lower')] },
    { key: 'fb4', name: 'Full body ×4', desc: 'Shorter sessions, high frequency.', days: [D('Full body A', 'full'), D('Full body B', 'full'), D('Full body C', 'full'), D('Full body D', 'full')] },
    { key: 'ppla', name: 'Push / Pull / Legs / Arms', desc: 'Three big days plus a day for arms and shoulders.', days: [D('Push', 'push'), D('Pull', 'pull'), D('Legs', 'legs'), D('Arms + shoulders', 'upper', 'sharms')] }],
  5: [{ key: 'ulppl', name: 'Upper / Lower / Push / Pull / Legs', desc: 'Hybrid that hits most muscles twice.', rec: 1, days: [D('Upper', 'upper'), D('Lower', 'lower'), D('Push', 'push'), D('Pull', 'pull'), D('Legs', 'legs')] },
    { key: 'bro', name: 'Body-part split', desc: 'One or two muscles a day.', days: [D('Chest + triceps', 'push', 'chest'), D('Back + biceps', 'pull', 'backbi'), D('Legs', 'legs'), D('Shoulders', 'upper', 'shoulders'), D('Arms', 'upper', 'arms')] },
    { key: 'pplul', name: 'Push / Pull / Legs / Upper / Lower', desc: 'Three focused days, then a full upper and lower.', days: [D('Push', 'push'), D('Pull', 'pull'), D('Legs', 'legs'), D('Upper', 'upper'), D('Lower', 'lower')] }],
  6: [{ key: 'ppl', name: 'Push / Pull / Legs ×2', desc: 'Each muscle twice a week. The classic.', rec: 1, days: [D('Push A', 'push'), D('Pull A', 'pull'), D('Legs A', 'legs'), D('Push B', 'push'), D('Pull B', 'pull'), D('Legs B', 'legs')] },
    { key: 'ul3', name: 'Upper / Lower ×3', desc: 'Every muscle three times a week with moderate sessions.', days: [D('Upper A', 'upper'), D('Lower A', 'lower'), D('Upper B', 'upper'), D('Lower B', 'lower'), D('Upper C', 'upper'), D('Lower C', 'lower')] },
    { key: 'arnold', name: 'Arnold split ×2', desc: 'Chest and back, shoulders and arms, then legs. Twice a week.', days: [D('Chest + back A', 'upper', 'chestback'), D('Shoulders + arms A', 'upper', 'sharms'), D('Legs A', 'legs'), D('Chest + back B', 'upper', 'chestback'), D('Shoulders + arms B', 'upper', 'sharms'), D('Legs B', 'legs')] },
    { key: 'bro6', name: 'Body-part split', desc: 'One or two muscles a day, with legs twice.', days: [D('Chest + triceps', 'push', 'chest'), D('Back + biceps', 'pull', 'backbi'), D('Legs A', 'legs'), D('Shoulders', 'upper', 'shoulders'), D('Arms', 'upper', 'arms'), D('Legs B', 'legs')] },
    { key: 'hybrid', name: 'Push / Pull / Legs / Upper / Lower / Arms', desc: 'The big three, a full upper and lower, then an arms and shoulders day.', days: [D('Push', 'push'), D('Pull', 'pull'), D('Legs', 'legs'), D('Upper', 'upper'), D('Lower', 'lower'), D('Arms + shoulders', 'upper', 'sharms')] }]
};
export const splitFor = (dayCount, key) => (SPLITS[dayCount] || SPLITS[4]).find(s => s.key === key) || (SPLITS[dayCount] || SPLITS[4])[0];
export const WEEKDAYS = { 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 3, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
// Rolling cycle: `n` sessions in groups of `g`, each group followed by one rest day (g = 1 is every other day). Returns { layout: positions of the sessions, len }.
export const RHYTHMS = [[1, 'Every other day', 'Train, rest, train, rest'], [2, '2 on, 1 off', 'Two sessions in a row, then a rest day'], [3, '3 on, 1 off', 'Three sessions in a row, then a rest day']];
export function cycleLayout(n, g) {
  const layout = []; let pos = 0;
  for (let k = 0; k < n; k++) { layout.push(pos); pos++; if ((k + 1) % g === 0 || k === n - 1) pos++; }
  return { layout, len: pos };
}
const COUNT = { 45: 5, 60: 6, 75: 7 };

const PH_NOTES = [['Learn the movements. Leave 2–3 reps in reserve.', 'Add a little weight or a rep where it felt easy.', 'Keep form clean as the weights climb.', 'A good week to check your numbers.'],
  ['Push closer to failure on the last set of each lift.', 'Add weight where you hit the top of the rep range.', 'Keep adding where you can.', 'Hold what works. Sleep and food matter most now.'],
  ['Heaviest block. Aim for the top of each rep range.', 'Keep pushing the main lifts.', 'Stay consistent.', 'Last week: test, then plan what is next.']];
export function makePhases(structure) {
  if (structure === 'routine') return [{ id: 1, name: 'Routine', weeks: 4, desc: 'Repeats every week.', weekFocus: [], rideGuidance: '' }];
  return [['Foundation', 'Learn the lifts and build a baseline.'], ['Build', 'Add weight and sets of effort.'], ['Peak', 'Your heaviest block.']].map(([name, desc], i) => ({ id: i + 1, name, weeks: 4, desc, weekFocus: PH_NOTES[i], rideGuidance: '' }));
}

// Preferred exercise names first, per muscle, for main lifts (c) and for accessories (i). Lower index = picked first.
const PREF = {
  Chest: { c: [/bench press/i, /incline.*press|press.*incline/i, /\bpress\b/i, /push-?up/i], i: [/fly|flye|crossover|pec deck/i] },
  Back: { c: [/pull-?up|chin-?up|pulldown|pull down/i, /\brow\b/i], i: [/pullover|straight.arm|face pull|row/i, /shrug/i] },
  Shoulders: { c: [/(overhead|shoulder|military|arnold) press/i, /\bpress\b/i], i: [/lateral raise/i, /rear delt|face pull|reverse fly/i, /front.*raise|upright row/i] },
  Biceps: { c: [/curl/i], i: [/curl/i] }, Triceps: { c: [/pushdown|pressdown|extension|skull/i], i: [/pushdown|pressdown|extension|skull/i, /kickback|dip/i] },
  Quads: { c: [/^(?!.*(split|lunge|bulgarian|goblet|jump|pistol)).*\bsquat\b/i, /\bsquat\b/i, /leg press|hack/i, /lunge|split squat/i], i: [/leg extension/i, /lunge|step-?up|split squat/i] },
  Hamstrings: { c: [/romanian|stiff|\brdl\b/i, /deadlift/i, /leg curl|nordic|ham/i], i: [/leg curl|nordic|ham/i] },
  Glutes: { c: [/hip thrust|glute bridge/i, /deadlift|lunge/i], i: [/hip thrust|glute bridge|kickback/i] },
  Calves: { c: [/calf raise|calf press/i], i: [/calf raise|calf press/i] }, Core: { c: [/plank|crunch|raise/i], i: [/plank|crunch|raise|twist/i] }
};
const prefRank = (g, c, name) => { const l = (PREF[g] || {})[c ? 'c' : 'i'] || []; const i = l.findIndex(r => r.test(name)); return i < 0 ? 99 : i; };
const compound = pr => Object.values(pr.w || {}).reduce((a, v) => a + v, 0);
function pool(settings) {
  const eq = enabledEquipment(settings), out = [];
  FULL_LIBRARY.forEach(x => {
    if (!eq.has(x.equip) || !suggestable(x)) return;
    const pr = profileFor(x.id, {}, x.name, x); if (!pr) return;
    const type = dayTypeFor(x, pr), g = primaryGroup(x); if (!type || !g) return;
    out.push({ x, type, g, comp: compound(pr), hand: x.imported ? 0 : 1, cred: Object.fromEntries(exerciseGroups({ id: x.id, name: x.name, sets: 10 }).map(o => [o.group, o.sets / 10])) });
  });
  return out;
}

// "Build my own": the chosen number of training days (Day 1, Day 2, ...) with no exercises, as a weekly routine. Equipment and focus are kept.
export function blankPlan(a) {
  const cyc = a.sched === 'cycle', dayCount = cyc ? Math.max(3, Math.min(6, a.days || 4)) : a.days || 4, cl = cyc ? cycleLayout(dayCount, a.rhythm || 1) : null, layout = cl ? cl.layout : WEEKDAYS[dayCount] || WEEKDAYS[4], phases = makePhases('routine'), start = startOfWeek(getToday());
  const days = Array.from({ length: cl ? cl.len : 6 }, (_, i) => { const k = layout.indexOf(i); return k >= 0 ? { id: 'own_' + k, label: 'Day ' + (k + 1), type: 'full', dayOfWeek: i + 1, exercises: [] } : { id: 'rest_' + i, label: 'Rest', type: 'rest', dayOfWeek: i + 1, exercises: [] }; });
  const st = { startDate: toDateKey(start), mode: 'routine', focus: applyPreset(a.focus || 'Balanced'), equipmentOff: equipmentOffFor(a.equip, a.custom) };
  if (cl) { st.cycle = cl.len; const off = Math.round((getToday() - start) / 864e5); if (off > 0) st.shifts = [{ from: st.startDate, by: off }]; days.forEach((d, i) => { d.dayName = d.type === 'rest' ? 'Day ' + (i + 1) : 'Day ' + (i + 1); }); }
  return { days, phases, settings: st };
}
export function generatePlan(a) {
  const cyc = a.sched === 'cycle', dayCount = cyc ? Math.max(3, Math.min(6, a.days || 4)) : a.days || 4, sp = splitFor(dayCount, a.split), n = COUNT[a.time] || 6, structure = a.structure === 'routine' ? 'routine' : 'phases';
  const cl = cyc ? cycleLayout(dayCount, a.rhythm || 1) : null, CL = cl ? cl.len : 6, positions = Array.from({ length: CL }, (_, i) => i);
  const settings = { equipmentOff: equipmentOffFor(a.equip, a.custom), focus: applyPreset(a.focus || 'Balanced') };
  const items = pool(settings), used = new Set(), layout = cl ? cl.layout : WEEKDAYS[dayCount] || WEEKDAYS[4];
  const pick = (slot, dayType, reuse, inDay, avoid) => {
    const ok = items.filter(it => it.g === slot.g && !(reuse ? inDay.has(canon(it.x.name)) : used.has(canon(it.x.name))) && (!slot.t || it.type === slot.t) && (it.type === 'any' || dayAccepts(dayType, it.type)));
    if (!ok.length) return null;
    const leak = it => avoid && avoid.length ? (avoid.reduce((t, g) => t + (it.cred[g] || 0), 0) >= 0.25 ? 1 : 0) : 0;
    ok.sort((p, q) => leak(p) - leak(q) || prefRank(slot.g, slot.c, p.x.name) - prefRank(slot.g, slot.c, q.x.name) || q.hand - p.hand || (slot.c ? q.comp - p.comp : p.comp - q.comp) || (p.x.lvl || 0) - (q.x.lvl || 0) || p.x.name.length - q.x.name.length);
    return ok[0];
  };
  const phases = makePhases(structure);
  const start = startOfWeek(getToday());
  const full = { startDate: toDateKey(start), mode: structure === 'routine' ? 'routine' : 'program', focus: settings.focus, equipmentOff: settings.equipmentOff };
  if (cyc) { // Day 1 of the cycle is today; startDate stays the Monday so weeks line up
    full.cycle = CL; const off = Math.round((getToday() - start) / 864e5); if (off > 0) full.shifts = [{ from: toDateKey(start), by: off }];
  }
  const range = { start, end: addDays(start, phases[0].weeks * 7 - 1) };
  // strength goal: tiered reps. Main lifts 4–6 (set when seeded), other compounds 6–8, accessories 8–12.
  const repsFor = it => a.goal !== 'strength' ? it.x.reps : Object.values(it.cred).filter(v => v >= 0.15).length >= 2 ? '6–8' : '8–12';
  const entry = (it, sets, note) => ({ id: it.x.id, name: it.x.name, equip: it.x.equip, sets, reps: repsFor(it), note: note || '', _c: it.comp });
  const setsOf = (slot, goal) => goal === 'general' ? 3 : slot.c ? 4 : 3;
  // 1. seed each day with its main lifts from the template (compound slots)
  const dayList = sp.days.map((d, di) => {
    const list = [], slots = SLOTS[d.slots] || SLOTS[d.type];
    for (const slot of slots) {
      if (!slot.c || list.length >= n) continue;
      const am = aimOf(settings, settings.focus, slot.g); if (am && (am[0] + am[1]) / 2 < 9) continue; // a de-emphasised muscle gets no main lift
      const it = pick(slot, d.type); if (!it) continue; used.add(canon(it.x.name));
      const e = entry(it, setsOf(slot, a.goal)); if (a.goal === 'strength') e.reps = '4–6'; e._grp = slot.g; e._seed = 1; list.push(e);
    }
    return { id: sp.key + '_' + di, label: d.label, type: d.type, dayOfWeek: layout[di] + 1, exercises: list, _g: d.type === 'full' ? ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Core', 'Quads', 'Hamstrings', 'Glutes', 'Calves'] : [...new Set(slots.map(x => x.g))], _slots: slots };
  });
  const asDays = () => positions.map(i => { const k = layout.indexOf(i); return k >= 0 ? (cyc ? { ...dayList[k], dayName: 'Day ' + (i + 1) } : dayList[k]) : { id: 'rest_' + i, label: 'Rest', type: 'rest', dayOfWeek: i + 1, ...(cyc ? { dayName: 'Day ' + (i + 1) } : {}), exercises: [] }; });
  // 2. fill toward each muscle's aim: the muscle furthest below its aim (as a share of the aim) gets the next exercise, on the day that has the least of it
  const done = new Set();
  for (let guard = 0; guard < dayCount * n + 10; guard++) {
    const rows = weeklyRows(full, asDays(), {}, phases, full.focus, range); if (!rows) break;
    // first bring every muscle up to the bottom of its aim, then toward the middle
    const goal = i => rows.filter(r => !done.has(r.name)).map(r => ({ r, t: i ? (dialOf(settings.focus, r.name) === 2 ? r.aim[1] : (r.aim[0] + r.aim[1]) / 2) : r.aim[0], mid: (r.aim[0] + r.aim[1]) / 2 })).filter(o => o.r.value < o.t - (i ? (dialOf(settings.focus, o.r.name) === 2 ? 0.5 : 1.5) : 0.5)).sort((p, q) => p.r.value / p.t - q.r.value / q.t);
    const lowPass = goal(0).length > 0, need = lowPass ? goal(0) : goal(1);
    if (!need.length) break;
    let placed = false;
    for (const { r, mid } of need) {
      const days = dayList.filter(d => d.exercises.length < (lowPass ? n + 2 : dialOf(settings.focus, r.name) === 2 ? n + 1 : n) && d._g.includes(r.name));
      const cnt = d => d.exercises.filter(e => e._grp === r.name).length;
      days.sort((p, q) => cnt(p) - cnt(q) || p.exercises.length - q.exercises.length);
      for (const d of days) {
        const slot = S(r.name, !dayList.some(x => x.exercises.some(e => e._grp === r.name)));
        const avoid = rows.filter(o => o.name !== r.name && o.value >= o.aim[1] * 0.75).map(o => o.name), it = pick(slot, d.type, false, null, avoid) || pick(S(r.name, 0), d.type, false, null, avoid) || pick(S(r.name, 0), d.type, true, new Set(d.exercises.map(e => canon(e.name))));
        if (!it) continue; used.add(canon(it.x.name));
        const gapNow = (lowPass ? r.aim[0] : dialOf(settings.focus, r.name) === 2 ? r.aim[1] : mid) - r.value, e = entry(it, mid < 6 ? Math.max(2, Math.min(3, Math.round(gapNow))) : (gapNow >= 8 || slot.c) && a.goal !== 'general' ? 4 : 3); e._grp = r.name; d.exercises.push(e); placed = true; break;
      }
      if (placed) break; done.add(r.name);
    }
    if (!placed) break;
  }
  // 2b. days are full but a muscle is still short of its aim: add a set to its own exercises (up to four sets each)
  for (let guard = 0; guard < 20; guard++) {
    const rows = weeklyRows(full, asDays(), {}, phases, full.focus, range); if (!rows) break;
    const goalOf = r => dialOf(settings.focus, r.name) === 2 ? r.aim[1] - 1 : r.aim[0] - 0.5, short = rows.filter(r => r.value < goalOf(r)).sort((p, q) => p.value / goalOf(p) - q.value / goalOf(q))[0]; if (!short) break;
    const cand = dayList.flatMap(d => d.exercises).filter(e => e._grp === short.name && Number(e.sets) < 4).sort((p, q) => q._c - p._c)[0]; if (!cand) break;
    cand.sets = Number(cand.sets) + 1;
  }
  // 3. thin pools (small equipment lists): make sure every day has at least three exercises
  for (const d of dayList) {
    const inDay = () => new Set(d.exercises.map(e => canon(e.name)));
    const rr = weeklyRows(full, [...dayList, ...positions.filter(i => !layout.includes(i)).map(i => ({ id: 'r' + i, type: 'rest', exercises: [] }))].map((x, i) => ({ ...x, dayOfWeek: i + 1 })), {}, phases, full.focus, range) || [];
    const ratio = g => { const r = rr.find(x => x.name === g); return r ? r.value / Math.max(1, r.aim[1]) : 0; };
    const tries = [...d._slots.map(x => ({ ...x, t: null, c: 0 })), ...['Core', 'Shoulders', 'Back', 'Chest', 'Triceps', 'Biceps', 'Glutes', 'Quads'].map(g => S(g, 0))].sort((p, q) => ratio(p.g) - ratio(q.g));
    for (const reuse of [false, true]) for (const slot of tries) {
      if (d.exercises.length >= Math.min(n, 4)) break;
      const it = pick(slot, d.type, reuse, inDay()); if (!it) continue; used.add(canon(it.x.name));
      d.exercises.push(entry(it, 3));
    }
    // main lifts first, then the rest in the order they were added
    const seeded = d.exercises.filter(e => e._seed), rest = d.exercises.filter(e => !e._seed);
    d.exercises = [...seeded, ...rest.sort((p, q) => q._c - p._c)].map(({ _c, _grp, _seed, ...e }, i) => ({ ...e, note: i === 0 ? 'Main lift' : '' }));
    delete d._g; delete d._slots;
  }
  let outDays = asDays();
  const listLen = (d, di) => { const day = outDays[di]; const l = Array.isArray(day.exercises) ? day.exercises : (Object.values(day.exercises || {})[0] || []); return l.length; };
  const apply = c => { outDays = applyRecActions(outDays, phases, [{ ...c, phases: phases.map((p, i) => i) }], Date.now() + Math.floor(Math.random() * 1e6)); };
  const base = { settings: full, overrides: {}, phases, focus: full.focus, range, targets: [0] };
  // trim: up to 4 sets off muscles that are well above their aim (never below 2 sets)
  for (let it = 0; it < 16; it++) {
    const rows = weeklyRows(full, outDays, {}, phases, full.focus, range); if (!rows) break;
    const above = rows.filter(r => r.status === STATUS.above && r.gap > 0.25).sort((p, q) => q.gap - p.gap)[0]; if (!above) break;
    const card = trim({ ...base, days: outDays, target: above.name }).find(c => c.kind === 'sets' && c.newSets >= 2); if (!card) break;
    apply(card);
  }
  // cardio: sessions a week, on rest days first (spread out), then after lifting on the lightest days; activities rotate
  const per = Math.max(0, Math.min(7, Number(a.cardio) || 0)), acts = (a.cardioActs && a.cardioActs.length ? a.cardioActs : ['run']).filter(k => CARDIO_PICKS.some(c => c[0] === k));
  if (per && acts.length) {
    if (!cyc && outDays.length < 7) outDays = [...outDays, { id: 'rest_6', label: 'Rest', type: 'rest', dayOfWeek: 7, exercises: [] }];
    const restIdx = outDays.map((d, i) => d.type === 'rest' ? i : -1).filter(i => i >= 0), trainIdx = outDays.map((d, i) => d.type === 'rest' ? -1 : i).filter(i => i >= 0);
    const spread = (arr, k) => k >= arr.length ? arr : Array.from({ length: k }, (_, j) => arr[Math.floor(j * arr.length / k)]);
    const lightest = [...trainIdx].sort((p, q) => listLen(null, p) - listLen(null, q));
    const chosen = [...spread(restIdx, Math.min(per, restIdx.length)), ...lightest.slice(0, per - Math.min(per, restIdx.length))].sort((p, q) => p - q);
    chosen.forEach((di, j) => { const c = CARDIO_PICKS.find(x => x[0] === acts[j % acts.length]); outDays[di] = { ...outDays[di], cardio: Object.fromEntries(phases.map(ph => [phaseKey(ph), { activity: c[0], label: c[2] }])) }; });
  }
  return { days: outDays, phases, settings: full };
}
export { FOCUS_PRESETS };

// Starting plan generator for the setup wizard. Answers in, a whole program out: days, phases, focus and equipment. No React here.
// Picks exercises from the library by equipment, day type and muscle slot, then adds up to three exercises for muscles that still read Behind.
import { FULL_LIBRARY, canon } from './library.js';
import { EQUIPMENT_TYPES } from './constants.js';
import { profileFor, primaryGroup } from './balance.js';
import { dayTypeFor, suggestable, applyRecActions, dayAccepts } from './recommend.js';
import { weeklyRows, suggest, trim, STATUS } from './bands.js';
import { applyPreset, FOCUS_PRESETS } from './focus.js';
import { enabledEquipment } from './library.js';
import { startOfWeek, getToday, toDateKey, addDays } from './utils.js';

export const GOALS = [['muscle', 'Build muscle', 'Moderate to high volume, 8–15 reps on most lifts.'], ['strength', 'Get stronger', 'Heavier main lifts, 4–6 reps, plus accessories.'], ['general', 'Stay fit and healthy', 'A balanced plan that is quick to recover from.']];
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
  arms: [S('Biceps', 1), S('Triceps', 1), S('Biceps'), S('Triceps'), S('Biceps'), S('Triceps'), S('Core')]
};
// split key -> [label, day type, slot list]
const D = (label, type, slots) => ({ label, type, slots: slots || type });
export const SPLITS = {
  3: [{ key: 'fb', name: 'Full body ×3', desc: 'Every muscle three times a week. Simple, good for beginners.', rec: 1, days: [D('Full body A', 'full'), D('Full body B', 'full'), D('Full body C', 'full')] },
    { key: 'ppl3', name: 'Push / Pull / Legs', desc: 'Once a week each. Fewer, longer sessions.', days: [D('Push', 'push'), D('Pull', 'pull'), D('Legs', 'legs')] }],
  4: [{ key: 'ul', name: 'Upper / Lower ×2', desc: 'Each muscle twice a week with room to recover.', rec: 1, days: [D('Upper A', 'upper'), D('Lower A', 'lower'), D('Upper B', 'upper'), D('Lower B', 'lower')] },
    { key: 'fb4', name: 'Full body ×4', desc: 'Shorter sessions, high frequency.', days: [D('Full body A', 'full'), D('Full body B', 'full'), D('Full body C', 'full'), D('Full body D', 'full')] }],
  5: [{ key: 'ulppl', name: 'Upper / Lower / Push / Pull / Legs', desc: 'Hybrid that hits most muscles twice.', rec: 1, days: [D('Upper', 'upper'), D('Lower', 'lower'), D('Push', 'push'), D('Pull', 'pull'), D('Legs', 'legs')] },
    { key: 'bro', name: 'Body-part split', desc: 'One or two muscles a day.', days: [D('Chest + triceps', 'push', 'chest'), D('Back + biceps', 'pull', 'backbi'), D('Legs', 'legs'), D('Shoulders', 'upper', 'shoulders'), D('Arms', 'upper', 'arms')] }],
  6: [{ key: 'ppl', name: 'Push / Pull / Legs ×2', desc: 'Each muscle twice a week. The classic.', rec: 1, days: [D('Push A', 'push'), D('Pull A', 'pull'), D('Legs A', 'legs'), D('Push B', 'push'), D('Pull B', 'pull'), D('Legs B', 'legs')] }]
};
export const splitFor = (dayCount, key) => (SPLITS[dayCount] || SPLITS[4]).find(s => s.key === key) || (SPLITS[dayCount] || SPLITS[4])[0];
const WEEKDAYS = { 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 3, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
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
    const pr = profileFor(x.id, {}, x.name); if (!pr) return;
    const type = dayTypeFor(x, pr), g = primaryGroup(x); if (!type || !g) return;
    out.push({ x, type, g, comp: compound(pr), hand: x.imported ? 0 : 1 });
  });
  return out;
}

export function generatePlan(a) {
  const dayCount = a.days || 4, sp = splitFor(dayCount, a.split), n = COUNT[a.time] || 6, structure = a.structure === 'routine' ? 'routine' : 'phases';
  const settings = { equipmentOff: equipmentOffFor(a.equip, a.custom), focus: applyPreset(a.focus || 'Balanced') };
  const items = pool(settings), used = new Set(), layout = WEEKDAYS[dayCount] || WEEKDAYS[4];
  const pick = (slot, dayType, reuse, inDay) => {
    const ok = items.filter(it => it.g === slot.g && !(reuse ? inDay.has(canon(it.x.name)) : used.has(canon(it.x.name))) && (!slot.t || it.type === slot.t) && (it.type === 'any' || dayAccepts(dayType, it.type)));
    if (!ok.length) return null;
    ok.sort((p, q) => prefRank(slot.g, slot.c, p.x.name) - prefRank(slot.g, slot.c, q.x.name) || q.hand - p.hand || (slot.c ? q.comp - p.comp : p.comp - q.comp) || (p.x.lvl || 0) - (q.x.lvl || 0) || p.x.name.length - q.x.name.length);
    return ok[0];
  };
  const dayList = sp.days.map((d, di) => {
    const list = []; const slots = SLOTS[d.slots] || SLOTS[d.type];
    for (const slot of slots) {
      if (list.length >= n) break;
      const it = pick(slot, d.type); if (!it) continue; used.add(canon(it.x.name));
      const first = list.length === 0, strong = a.goal === 'strength' && slot.c;
      const sets = a.goal === 'general' ? 3 : slot.c ? 4 : 3;
      list.push({ id: it.x.id, name: it.x.name, equip: it.x.equip, sets, reps: strong ? '4–6' : it.x.reps, note: first ? 'Main lift' : '' });
    }
    // thin pool (e.g. bodyweight shoulders): relax the push/pull preference, then borrow from nearby muscles
    for (const slot of [...slots.map(x => ({ ...x, t: null })), ...['Core', 'Shoulders', 'Back', 'Chest', 'Triceps', 'Biceps', 'Glutes', 'Quads'].map(g => S(g, 0))]) {
      if (list.length >= Math.min(n, 4)) break;
      const it = pick(slot, d.type); if (!it) continue; used.add(canon(it.x.name));
      list.push({ id: it.x.id, name: it.x.name, equip: it.x.equip, sets: 3, reps: it.x.reps, note: '' });
    }
    // still thin (small pool, repeated day types): repeat an exercise used on another day
    const inDay = new Set(list.map(e => canon(e.name)));
    for (const slot of slots) {
      if (list.length >= Math.min(n, 4)) break;
      const it = pick(slot, d.type, true, inDay); if (!it) continue; inDay.add(canon(it.x.name));
      list.push({ id: it.x.id, name: it.x.name, equip: it.x.equip, sets: 3, reps: it.x.reps, note: '' });
    }
    return { id: sp.key + '_' + di, label: d.label, type: d.type, dayOfWeek: layout[di] + 1, exercises: list };
  });
  const days = Array.from({ length: 6 }, (_, i) => { const k = layout.indexOf(i); return k >= 0 ? dayList[k] : { id: 'rest_' + i, label: 'Rest', type: 'rest', dayOfWeek: i + 1, exercises: [] }; });
  const phases = makePhases(structure);
  const start = startOfWeek(getToday());
  const full = { startDate: toDateKey(start), mode: structure === 'routine' ? 'routine' : 'program', focus: settings.focus, equipmentOff: settings.equipmentOff };
  let outDays = days;
  const range = { start, end: addDays(start, phases[0].weeks * 7 - 1) };
  const listLen = (d, di) => { const day = outDays[di]; const l = Array.isArray(day.exercises) ? day.exercises : (Object.values(day.exercises || {})[0] || []); return l.length; };
  const apply = c => { outDays = applyRecActions(outDays, phases, [{ ...c, phases: phases.map((p, i) => i) }], Date.now() + Math.floor(Math.random() * 1e6)); };
  const base = { settings: full, overrides: {}, phases, focus: full.focus, range, targets: [0] };
  // fill: up to 3 exercises for muscles still Behind (never pushing a day past one more than the chosen length)
  for (let it = 0; it < 3; it++) {
    const rows = weeklyRows(full, outDays, {}, phases, full.focus, range); if (!rows) break;
    const behind = rows.filter(r => r.status === STATUS.behind).sort((p, q) => p.gap - q.gap)[0]; if (!behind) break;
    const card = suggest({ ...base, days: outDays, target: behind.name }).find(c => c.kind === 'add' && listLen(null, c.dayIdx) < n + 1); if (!card) break;
    apply(card);
  }
  // trim: up to 4 sets off muscles that are well above their aim (never below 2 sets)
  for (let it = 0; it < 4; it++) {
    const rows = weeklyRows(full, outDays, {}, phases, full.focus, range); if (!rows) break;
    const above = rows.filter(r => r.status === STATUS.above && r.gap > 1.5).sort((p, q) => q.gap - p.gap)[0]; if (!above) break;
    const card = trim({ ...base, days: outDays, target: above.name }).find(c => c.kind === 'sets' && c.newSets >= 2); if (!card) break;
    apply(card);
  }
  return { days: outDays, phases, settings: full };
}
export { FOCUS_PRESETS };

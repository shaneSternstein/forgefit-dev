// Run: node tests/cycle.test.js   (rolling cycles: layouts, generated plans, dates, shift, skip, streaks)
const esbuild = require('esbuild'), path = require('path');
const C = esbuild.buildSync({ stdin: { contents: "export * from './src/utils.js'; export * from './src/plan.js'; export * from './src/move.js'; export { dayPlan } from './src/log.js'; export { ffStreaks } from './src/stats.js'; export { consistency } from './src/progress.js'; export { weeklyRows } from './src/bands.js'; export { dayCard } from './src/program.js'; export { makeSnap, loadResult } from './src/saved.js';", resolveDir: path.join(__dirname, '..') }, bundle: true, write: false, format: 'iife', globalName: 'M', platform: 'node', logLevel: 'error' });
const mod = {}; new Function('module', C.outputFiles[0].text + '; module.exports = M;')(mod); const M = mod.exports;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const K = M.toDateKey, D = s => M.parseDateKey(s);

// layouts
const lay = (n, g) => M.cycleLayout(n, g);
ok(JSON.stringify(lay(3, 1)) === '{"layout":[0,2,4],"len":6}' && JSON.stringify(lay(4, 1)) === '{"layout":[0,2,4,6],"len":8}' && lay(5, 1).len === 10, 'every other day: 3, 4, 5 sessions give 6, 8, 10 day cycles');
ok(JSON.stringify(lay(4, 2)) === '{"layout":[0,1,3,4],"len":6}' && JSON.stringify(lay(3, 3)) === '{"layout":[0,1,2],"len":4}' && JSON.stringify(lay(5, 2)) === '{"layout":[0,1,3,4,6],"len":8}', '2 on 1 off and 3 on 1 off layouts');

ok(JSON.stringify(lay(6, 1)) === '{"layout":[0,2,4,6,8,10],"len":12}' && lay(6, 3).len === 8 && lay(6, 2).len === 9, 'six sessions: 12 days every other day, 8 days 3 on 1 off, 9 days 2 on 1 off');
{ const p6 = M.generatePlan({ goal: 'muscle', focus: 'Balanced', days: 6, split: 'ppl2', equip: 'gym', custom: [], time: 60, cardio: 0, cardioActs: ['run'], structure: 'phases', sched: 'cycle', rhythm: 3 });
  ok(p6.days.length === 8 && p6.settings.cycle === 8 && p6.days.filter(d => d.type !== 'rest').length === 6 && p6.days.filter(d => d.type !== 'rest').every(d => d.exercises && Object.keys(d.exercises).length), 'generated plan: 6 sessions, 3 on 1 off = 8-day cycle with exercises'); }
// generated plan
const a = { goal: 'muscle', focus: 'Balanced', days: 4, split: 'ul', equip: 'gym', custom: ['Dumbbells'], time: 60, cardio: 0, cardioActs: ['run'], structure: 'phases', sched: 'cycle', rhythm: 1 };
const plan = M.generatePlan(a), pat = plan.days.map(d => d.type === 'rest' ? '-' : 'S').join('');
ok(plan.days.length === 8 && pat === 'S-S-S-S-' && plan.settings.cycle === 8, 'generated plan: 4 sessions every other day = 8-day cycle, rest between');
ok(plan.days.filter(d => d.type !== 'rest').every(d => d.exercises.length >= 3), 'generated plan: every session has exercises');
ok(plan.days.every((d, i) => d.dayName === 'Day ' + (i + 1)), 'generated plan: days are named Day 1..N');
const plan2 = M.generatePlan({ ...a, days: 5, rhythm: 2, split: 'ulppl' });
ok(plan2.days.map(d => d.type === 'rest' ? '-' : 'S').join('') === 'SS-SS-S-' && plan2.settings.cycle === 8, 'generated plan: 5 sessions, 2 on 1 off');
ok(M.blankPlan({ ...a, days: 3 }).settings.cycle === 6, 'build my own honours the cycle');
ok(!('cycle' in M.generatePlan({ ...a, sched: 'week' }).settings), 'fixed week plans have no cycle');

// dates follow the cycle, Day 1 is today
const today = M.getToday(), settings = { ...plan.settings }, ctx = { settings, days: plan.days, overrides: {}, phases: plan.phases, sessions: {} };
const labelOn = (c, d) => { const p = M.dayPlan(M.addDays(today, d), c); return p.day ? p.day.label : '-'; };
const seq = Array.from({ length: 16 }, (_, i) => labelOn(ctx, i));
ok(seq[0] !== '-' && seq[1] === '-' && seq[2] !== '-' && seq[7] === '-' && seq[8] === seq[0] && seq[10] === seq[2] && seq[15] === '-', 'today is Day 1 and the cycle repeats every 8 days: ' + seq.join(','));
ok(M.dayPlan(today, ctx).dayIndex === 0 && M.dayPlan(M.addDays(today, 3), ctx).dayIndex === 3, 'dayPlan reports the cycle position');
// weekly balance normalises by calendar weeks, so cycle plans still show sets a week
const rows = M.weeklyRows(settings, plan.days, {}, plan.phases, settings.focus, { start: M.startOfWeek(today), end: M.addDays(M.startOfWeek(today), 27) });
ok(rows && rows.every(r => r.value >= 0) && rows.reduce((t, r) => t + r.value, 0) > 20, 'weekly balance works on a cycle plan');
// board cards follow the cycle
const wk = Array.from({ length: 7 }, (_, i) => M.dayCard(ctx, 1, i));
ok(wk.every(c => c.ti >= 0 && c.ti < 8) && wk.filter(c => !c.rest).length >= 3, 'program board cards read the cycle position');

// shift: today moves to tomorrow, everything after follows
const t0 = labelOn(ctx, 0), shifted = { ...ctx, settings: M.shiftCycle(settings, today) };
ok(labelOn(shifted, 0) === '-' && labelOn(shifted, 1) === t0 && labelOn(shifted, 3) === labelOn(ctx, 2), 'shift: today becomes rest, the session moves a day later, the rest follows');
ok(labelOn(shifted, -1) === labelOn(ctx, -1) && labelOn(shifted, -2) === labelOn(ctx, -2), 'shift: earlier days are unchanged');
const twice = { ...ctx, settings: M.shiftCycle(M.shiftCycle(settings, today), M.addDays(today, 4)) };
ok(labelOn(twice, 6) === labelOn(ctx, 4), 'shift: shifts add up');
// skip
const sk = M.skipSession(ctx, today), skc = { ...ctx, overrides: sk.overrides };
ok(labelOn(skc, 0) === '-' && labelOn(skc, 2) === labelOn(ctx, 2) && labelOn(skc, 8) === t0, 'skip: only that session goes, the cycle is unchanged');
// streak: a skipped (rest) day does not break it, an unlogged session does
const rec = { ...settings, since: settings.startDate };
ok(typeof M.ffStreaks(rec, plan.days, skc.overrides, {}, {}, plan.phases).dayStreak === 'number', 'streak computes on a cycle plan');
// saved programs keep the cycle
const snap = M.makeSnap({ days: plan.days, phases: plan.phases, overrides: {}, settings }, {});
ok(snap.cycle === 8 && M.loadResult(snap, { overrides: {} }, K(today)).cycle === 8, 'saved snapshot keeps the cycle');
ok(M.getWeekAndDay(D('2026-11-30'), D('2026-10-07')).dayIndex === 2, 'dates before the start get the right weekday across a daylight saving change');
const rs = M.makeSnap({ days: plan.days, phases: plan.phases, overrides: {}, settings: { ...settings, mode: 'routine', startDate: '2026-09-07' } }, {});
ok(M.loadResult(rs, { overrides: {} }, K(today)).mode === 'routine' && M.loadResult(rs, { overrides: {} }, K(today)).startDate === '2026-09-07', 'saved snapshot keeps Routine mode and the start date');
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);

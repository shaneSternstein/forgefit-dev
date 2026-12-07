// Run: node tests/schedule.test.js   (change schedule after setup: week <-> cycle, edits, history frozen)
const esbuild = require('esbuild');
const C = esbuild.buildSync({ stdin: { contents: "export * from './src/utils.js'; export * from './src/plan.js'; export * from './src/schedule.js'; export { dayPlan } from './src/log.js';", resolveDir: process.cwd(), loader: 'js' }, bundle: true, write: false, format: 'iife', globalName: 'M', platform: 'node' });
const mod = {}; new Function('module', C.outputFiles[0].text + '; module.exports = M;')(mod); const M = mod.exports;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const a = { goal: 'muscle', focus: 'Balanced', days: 4, split: 'ul', equip: 'gym', custom: ['Dumbbells'], time: 60, cardio: 0, cardioActs: ['run'], structure: 'phases', sched: 'week' };
const plan = M.generatePlan(a), today = M.getToday(), mon = M.startOfWeek(today);
const settings = { ...plan.settings, startDate: M.toDateKey(M.addDays(mon, -21)) };
let ctx = { settings, days: plan.days, overrides: {}, phases: plan.phases, sessions: {} };
const lab = (c, d) => { const p = M.dayPlan(d, c); return p.day ? p.day.label : '-'; };
const run = (c, from, n) => Array.from({ length: n }, (_, i) => lab(c, M.addDays(from, i)));
const pastBefore = run(ctx, M.addDays(today, -20), 20);

const pool = M.sessionsOf(ctx.days), sch = M.scheduleOf(ctx.settings, ctx.days);
ok(pool.length === 4 && sch.type === 'week' && sch.len === 7, 'current schedule is a fixed week with 4 sessions');

// week -> every other day
const ci = M.cycleItems(pool, 4, 1);
ok(ci.items.length === 8 && ci.spare.length === 0 && ci.items.map(x => x.rest ? '-' : 'S').join('') === 'S-S-S-S-', 'cycle items: 4 sessions every other day');
let r = M.applySchedule(ctx, { type: 'cycle', items: ci.items, from: today });
let c2 = { ...ctx, ...r };
ok(r.settings.cycle === 8 && r.days.length === 8 && r.days[0].dayName === 'Day 1', 'cycle settings and day names');
const fut = run(c2, today, 16);
ok(fut[0] === pool[0].label && fut[1] === '-' && fut[2] === pool[1].label && fut[8] === fut[0] && fut[15] === '-', 'Day 1 is the chosen date and it repeats every 8 days: ' + fut.join(','));
ok(JSON.stringify(run(c2, M.addDays(today, -20), 20)) === JSON.stringify(pastBefore), 'past days keep their old layout');
ok(M.dayPlan(today, c2).dayIndex === 0, 'dayIndex today is 0');
// starting tomorrow
r = M.applySchedule(ctx, { type: 'cycle', items: ci.items, from: M.addDays(today, 1) }); c2 = { ...ctx, ...r };
ok(lab(c2, M.addDays(today, 1)) === pool[0].label && JSON.stringify(run(c2, M.addDays(today, -20), 21)) === JSON.stringify(run(ctx, M.addDays(today, -20), 21)), 'starting tomorrow leaves today as planned');

// cycle -> fixed week with default weekdays
const cur = M.applySchedule(ctx, { type: 'cycle', items: ci.items, from: today }), cctx = { ...ctx, ...cur };
const pool2 = M.sessionsOf(cctx.days), wi = M.weekItems(pool2, M.defaultWeekdays(4));
ok(wi.items.map(x => x.rest ? '-' : 'S').join('') === 'SS-SS--', 'week items: 4 sessions on Mon Tue Thu Fri');
const before = run(cctx, M.addDays(today, -20), 20);
r = M.applySchedule(cctx, { type: 'week', items: wi.items, from: today }); const w2 = { ...cctx, ...r };
ok(!('cycle' in r.settings) && !('shifts' in r.settings) && r.days.length === 7 && !r.days.some(d => 'dayName' in d), 'cycle and shifts removed, no Day N names');
ok(JSON.stringify(run(w2, M.addDays(today, -20), 20)) === JSON.stringify(before), 'past days keep the cycle layout');
const fw = Array.from({ length: 14 }, (_, i) => M.addDays(today, i)).filter(d => M.dayPlan(d, w2).day).map(d => (d.getDay() + 6) % 7);
ok(fw.every(k => [0, 1, 3, 4].includes(k)) && fw.length >= 7, 'future training days fall on Mon Tue Thu Fri');

const c6 = M.cycleItems(pool, 6, 1); ok(c6.items.length === 12 && c6.added === 2 && c6.items.filter(x => !x.rest).length === 6, '6 sessions every other day: 12-day cycle, two empty sessions added');
// session counts: extra sessions wait, short pools get empty ones
const c3 = M.cycleItems(pool, 3, 1); ok(c3.spare.length === 1 && c3.items.filter(x => !x.rest).length === 3, '3 sessions leaves one not scheduled');
const c5 = M.cycleItems(pool, 5, 2); ok(c5.added === 1 && c5.items.filter(x => !x.rest).length === 5 && c5.items.some(x => !x.rest && x.s.exercises.length === 0), '5 sessions adds one empty session');
const ids = c5.items.filter(x => !x.rest).map(x => x.s.id); ok(new Set(ids).size === ids.length, 'session ids stay unique');
ok(M.nudge(ci.items, 0, 1)[2] === ci.items[0] && M.nudge(ci.items, 0, 1)[0] === ci.items[2], 'nudge swaps with the next session, rest stays in place');

// cycle edits keep Day N
const items = ci.items.slice(), idx = M.dayPlan(today, cctx).dayIndex;
const added = M.addToCycle(items, pool, 'rest'); ok(added.length === 9 && added[8].rest, 'add a rest day');
const addS = M.addToCycle(items, pool, 'session'); ok(addS.length === 9 && !addS[8].rest && addS[8].s.exercises.length === 0, 'add a session');
ok(M.removeFromCycle(items, 7).length === 7 && M.removeFromCycle(items.slice(0, 3), 1).length === 3, 'remove a day, but never below 3 days');
const rem = M.removeFromCycle(items, 1), anchor = M.anchorAfterEdit(items, rem, idx);
r = M.applySchedule(cctx, { type: 'cycle', items: rem, from: today, anchor }); const e2 = { ...cctx, ...r };
ok(lab(e2, today) === lab(cctx, today) && r.settings.cycle === 7, 'removing a rest day keeps today on the same session');
ok(JSON.stringify(run(e2, M.addDays(today, -20), 20)) === JSON.stringify(before), 'history unchanged after a cycle edit');
// overrides from the start date on are cleared, earlier ones frozen
const ov = {}; ov[M.toDateKey(M.addDays(today, 3))] = { rest: true, exercises: [], cardio: null };
r = M.applySchedule({ ...ctx, overrides: ov }, { type: 'cycle', items: ci.items, from: today });
ok(!r.overrides[M.toDateKey(M.addDays(today, 3))], 'single-day changes from the start date on are cleared');
console.log(fails ? 'FAILS ' + fails : 'all passed'); process.exit(fails ? 1 : 0);

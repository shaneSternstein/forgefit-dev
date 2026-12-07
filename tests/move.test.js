// Run: node tests/move.test.js   (Move session: this-week swap, every-week swap, history frozen, streak and balance unchanged)
const esbuild = require('esbuild'), path = require('path');
const C = esbuild.buildSync({ stdin: { contents: "export * from './src/move.js'; export * from './src/utils.js'; export * from './src/constants.js'; export { dayPlan } from './src/log.js'; export { ffStreaks, ffDayStatus } from './src/stats.js'; export { ffBalance } from './src/balance.js'; export { dayCard } from './src/program.js'; export { consistency } from './src/progress.js';", resolveDir: path.join(__dirname, '..') }, bundle: true, write: false, format: 'iife', globalName: 'M', platform: 'node', logLevel: 'error' });
const mod = {}; new Function('module', C.outputFiles[0].text + '; module.exports = M;')(mod); const M = mod.exports;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const K = M.toDateKey, D = s => M.parseDateKey(s);
const settings = { startDate: '2026-11-02', unit: 'lbs', mode: 'program' }, phases = M.PHASE_SUMMARIES, days = M.DEFAULT_PROGRAM_DAYS.map((d, i) => i === 1 || i === 4 ? { id: 'rest_' + i, label: 'Rest', type: 'rest', dayOfWeek: i + 1, exercises: [] } : d);
const ctx = { settings, days, overrides: {}, phases, sessions: {} };
const names = (c, w) => Array.from({ length: 7 }, (_, i) => { const p = M.dayPlan(M.addDays(D(w), i), c); return p.day ? p.day.label : '-'; }).join('|');
const W3 = '2026-11-16', W4 = '2026-11-23';
const base3 = names(ctx, W3), labels = base3.split('|');
const restIdx = labels.findIndex(x => x === '-'), trainIdx = labels.findIndex(x => x !== '-');
ok(restIdx >= 0 && trainIdx >= 0, 'fixture has a rest day and a training day: ' + base3);
const from = M.addDays(D(W3), trainIdx), to = M.addDays(D(W3), restIdx);

// this week only onto a rest day
let r = M.moveSession(ctx, from, to, 'week'), c2 = { ...ctx, overrides: r.overrides };
const n3 = names(c2, W3).split('|');
ok(n3[restIdx] === labels[trainIdx] && n3[trainIdx] === '-', 'week: session lands on the rest day and its old day becomes rest');
ok(M.dayPlan(to, c2).exercises.length === M.dayPlan(from, ctx).exercises.length && M.dayPlan(from, c2).exercises.length === 0, 'week: exercises move with the session');
ok(names(c2, W4) === names(ctx, W4) && r.days === days, 'week: next week and the program are untouched');
ok(M.dayPlan(to, c2).color === M.dayPlan(from, ctx).color, 'week: colour moves with the session');
// moving back removes the overrides again
let back = M.moveSession(c2, to, from, 'week');
ok(Object.keys(back.overrides).length === 0, 'week: moving it back leaves no overrides behind');
// swap two training days
const t2 = labels.findIndex((x, i) => x !== '-' && i !== trainIdx), sw = M.moveSession(ctx, from, M.addDays(D(W3), t2), 'week'), c3 = { ...ctx, overrides: sw.overrides }, n3b = names(c3, W3).split('|');
ok(n3b[t2] === labels[trainIdx] && n3b[trainIdx] === labels[t2], 'week: two training days swap');

// every week from this week on
const ev = M.moveSession(ctx, from, to, 'every'), c4 = { ...ctx, days: ev.days, overrides: ev.overrides };
ok(names(c4, W3).split('|')[restIdx] === labels[trainIdx] && names(c4, W4).split('|')[restIdx] === labels[trainIdx] && names(c4, W4).split('|')[trainIdx] === '-', 'every: this week and later weeks use the new weekday');
ok(names(c4, '2026-11-02') === names(ctx, '2026-11-02') && names(c4, '2026-11-09') === names(ctx, '2026-11-09'), 'every: earlier weeks keep their old layout');
ok(ev.days[restIdx].dayOfWeek === restIdx + 1 && ev.days[trainIdx].dayOfWeek === trainIdx + 1, 'every: weekday numbers follow the new positions');
ok(names(c4, '2026-12-14').split('|')[restIdx] === labels[trainIdx], 'every: still holds weeks later');
ok(days[trainIdx].label === labels[trainIdx] && days[restIdx].type === 'rest', 'every: input program not mutated');
// a one-off edit in a later week travels with its session
const ed = { ...ctx, overrides: { [K(M.addDays(D(W4), trainIdx))]: { exercises: [{ id: 'x1', name: 'X', sets: 3, reps: '10' }] } } };
const ev2 = M.moveSession(ed, from, to, 'every'), c5 = { ...ed, days: ev2.days, overrides: ev2.overrides };
ok(M.dayPlan(M.addDays(D(W4), restIdx), c5).exercises[0].id === 'x1' && M.dayPlan(M.addDays(D(W4), trainIdx), c5).day === null, 'every: a later one-off edit moves with its day');

// streak and balance
const sess = {}; const tk = K(M.getToday());
const bal = c => M.ffBalance('All', 0, settings, c.days, c.overrides, phases, {}, { start: D(W3), end: M.addDays(D(W3), 6) }).planTot;
ok(bal(ctx) === bal(c2) && bal(ctx) === bal(c4), 'balance: weekly planned sets are unchanged by a move');
const st = c => M.ffStreaks(settings, c.days, c.overrides, c.sessions, {}, phases).dayStreak;
ok(typeof st(c2) === 'number', 'streak: computes with moved days');
// a moved session that is not logged counts as missed on its new date, the old date is rest
const dayAfter = D(W3), stat = (c, d) => M.dayPlan(d, c).day ? 'train' : 'rest';
ok(stat(c2, from) === 'rest' && stat(c2, to) === 'train', 'status: old day is rest, new day is training');
// program board
const card = M.dayCard(c2, 3, restIdx), cardOld = M.dayCard(c2, 3, trainIdx);
ok(!card.rest && card.label === labels[trainIdx] && card.exercises.length > 0 && cardOld.rest && cardOld.label === 'Rest', 'board: cards follow the move');
// choices
const ch = M.weekChoices(from, ctx, { [K(from)]: { finished: true } }, {}, {});
ok(ch.length === 7 && ch[trainIdx].logged && ch[trainIdx].blocked && !ch[restIdx].rest === false, 'choices: seven days, logged day is blocked');
// Sunday as a training day, every week, on a 6-entry program
const six = M.DEFAULT_PROGRAM_DAYS.slice(0, 6).map((d, i) => i === 1 ? { id: 'rest_1', label: 'Rest', type: 'rest', dayOfWeek: 2, exercises: [] } : d), c6 = { ...ctx, days: six, overrides: {} };
const sun = M.addDays(D(W3), 6), tue = M.addDays(D(W3), 1), sat = M.addDays(D(W3), 5);
const e6 = M.moveSession(c6, sat, sun, 'every'), c7 = { ...c6, days: e6.days, overrides: e6.overrides };
ok(M.dayPlan(sun, c7).day && M.dayPlan(sun, c7).day.label === 'Legs B' && !M.dayPlan(sat, c7).day, 'Sunday: a session can move to Sunday every week');
ok(M.dayPlan(M.addDays(sun, 7), c7).day && M.dayPlan(M.addDays(sun, 7), c7).day.label === 'Legs B' && M.dayPlan(M.addDays(D('2026-11-09'), 6), c7).day === null && M.dayPlan(M.addDays(D('2026-11-09'), 5), c7).day.label === 'Legs B', 'Sunday: later weeks follow, earlier weeks keep Saturday');
// A new program keeps history and streaks: start date moves to this week, earlier logged days still count
const early = { '2026-10-05': { finished: true, type: 'push', label: 'Push A', exercises: { a: [{ weight: '100', reps: '8', done: true }] } }, '2026-10-06': { finished: true, type: 'pull', label: 'Pull A', exercises: { a: [{ weight: '100', reps: '8', done: true }] } }, '2026-10-12': { finished: true, type: 'push', label: 'Push A', exercises: { a: [{ weight: '100', reps: '8', done: true }] } } };
const np = { startDate: '2026-11-30', unit: 'lbs', mode: 'program' };
ok(M.sinceOf(np, early, {}) === '2026-10-05', 'history start: the first logged workout, not the new program start');
const npv = { ...np, since: M.sinceOf(np, early, {}) };
ok(M.ffDayStatus(D('2026-10-05'), npv, days, {}, early, {}, phases) === 'active' && M.ffDayStatus(D('2026-10-07'), npv, days, {}, early, {}, phases) === 'missed', 'status: logged days before the new program are active, unlogged training days are missed');
ok(M.ffDayStatus(D('2026-10-07'), np, days, {}, early, {}, phases) === 'before', 'status: without history start those days are hidden (the old bug)');
const cons = M.consistency({ settings: npv, days, overrides: {}, phases, sessions: early, rides: {} });
ok(cons.weeks.length > 8 && cons.weeks.find(w => w.monday === '2026-10-05').planned >= 4 && !cons.weeks.find(w => w.monday === '2026-10-05').counted && !cons.weeks.find(w => w.monday === '2026-10-12').counted && !cons.weeks.find(w => w.monday === '2026-10-19').counted, 'consistency: weeks before the new program are judged by the plan, so thin weeks do not count');
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);

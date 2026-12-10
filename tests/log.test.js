// Run: node tests/log.test.js   (v14 Log tab logic: kinds, hint rule, jump, ghosts, check values, PRs, warm-up exclusion, swap)
const esbuild = require('esbuild'), path = require('path');
const root = path.join(__dirname, '..');
const C = esbuild.buildSync({ stdin: { contents: "export * from './src/constants.js'; export * from './src/utils.js'; export * from './src/log.js'; export * from './src/stats.js'; export * from './src/balance.js'; export * from './src/library.js';", resolveDir: root, loader: 'js' }, bundle: true, write: false, format: 'cjs', platform: 'node' });
const mod = { exports: {} }; new Function('module', 'exports', 'require', C.outputFiles[0].text)(mod, mod.exports, require);
const M = mod.exports;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const S = (w, r, extra) => ({ weight: String(w), reps: String(r), done: true, ...(extra || {}) });

// kinds are data-driven
const kind = (reps, equip) => M.exerciseKind({ reps, equip: equip || 'Levergym' });
ok(kind('45–60 sec', 'Bodyweight') === 'timed' && kind('30-45 sec') === 'timed' && kind('60 s') === 'timed' && kind('2 seconds') === 'timed', 'a rep target in seconds is a timed hold (any id)');
ok(kind('40 ft', 'Dumbbells') === 'carry' && kind('10 m') === 'carry', 'a distance target is a carry, not a hold');
ok(kind('15–20', 'Bodyweight') === 'bodyweight' && kind('8–12') === 'loaded' && kind('To failure') === 'loaded' && kind('10 each') === 'loaded', 'bodyweight reps, loaded, to-failure and "10 each" kinds');
ok(M.FULL_LIBRARY.filter(x => M.exerciseKind(x) === 'timed').length >= 2, 'library has timed exercises found by their rep target (' + M.FULL_LIBRARY.filter(x => M.exerciseKind(x) === 'timed').length + ')');
ok(M.exerciseKind(M.FULL_LIBRARY.find(x => x.id === 'lb_farmer_carry')) === 'carry', 'farmer carry is a carry by its "40 ft" target');
const p = M.parseBand('6–10'); ok(p.lo === 6 && p.hi === 10 && M.parseBand('12 each').hi === 12 && M.parseBand('To failure') === null, 'rep band parsing (en dash, single number, none)');
ok(M.repTop({ reps: '8–12', equip: 'Levergym' }) === 12 && M.repTop({ reps: '45–60 sec', equip: 'Bodyweight' }) === 0 && M.repTop({ reps: 'To failure', equip: 'Levergym' }) === 0, 'rep top only for loaded exercises with a range');

// jump: per-exercise > settings default > unit default (5 lbs / 2.5 kg)
ok(M.jumpFor({ unit: 'lbs' }, {}, 'x') === 5 && M.jumpFor({ unit: 'kg' }, {}, 'x') === 2.5, 'default jump is 5 lbs / 2.5 kg');
ok(M.jumpFor({ unit: 'lbs', weightJump: 2.5 }, {}, 'x') === 2.5 && M.jumpFor({ unit: 'lbs', weightJump: 2.5 }, { x: 10 }, 'x') === 10 && M.jumpFor({ unit: 'lbs', weightJump: 2.5 }, { y: 10 }, 'x') === 2.5, 'settings default, per-exercise override wins');

// progression hint
const ex = { id: 'row', name: 'Row', equip: 'Levergym', sets: 4, reps: '8–10' };
const lastAll = { sets: [S(70, 10), S(70, 10), S(70, 10), S(70, 10)], warm: [] };
let h = M.progressionHint(ex, lastAll, 2.5); ok(h.kind === 'up' && h.weight === 72.5 && h.from === 70, 'all sets hit the top: try last weight + jump (72.5)');
h = M.progressionHint(ex, { sets: [S(70, 10), S(70, 10), S(70, 10), S(70, 9)], warm: [] }, 2.5); ok(h.kind === 'repeat' && h.weight === 70, 'a missed rep: repeat the weight, no increase');
h = M.progressionHint(ex, { sets: [S(70, 10), S(70, 10)], warm: [] }, 2.5); ok(h.kind === 'repeat', 'fewer working sets than planned: repeat');
ok(M.progressionHint({ ...ex, reps: 'To failure' }, lastAll, 2.5) === null && M.progressionHint({ id: 'p', reps: '45–60 sec', equip: 'Bodyweight', sets: 3 }, { sets: [S(50, 0, { hold: true })], warm: [] }, 2.5) === null && M.progressionHint(ex, null, 2.5) === null, 'no hint without a numeric range, for timed holds, or without history');
h = M.progressionHint(ex, { sets: [S(70, 10), S(75, 10), S(75, 10), S(75, 10)], warm: [] }, 5); ok(h.kind === 'up' && h.weight === 80, 'hint builds on the top weight (75 + 5)');

// last performance: any weekday, work sets only, 26-week window, ignores warm-ups
const sessions = {
  '2026-01-05': { exercises: { row: [S(40, 8, { warm: true }), S(60, 10), S(60, 10)] } },
  '2026-01-12': { exercises: { row: [S(45, 8, { warm: true }), S(70, 10), S(70, 10), { weight: '', reps: '', done: false }] } },
  '2025-01-01': { exercises: { row: [S(10, 10)] } }
};
const lp = M.lastPerformance(sessions, 'row', '2026-01-20'); ok(lp.date === '2026-01-12' && lp.sets.length === 2 && lp.warm.length === 1 && lp.sets.every(s => !s.warm), 'last performance is the most recent session, working sets only; warm-ups kept apart');
ok(M.lastPerformance(sessions, 'row', '2026-01-05') === null, 'nothing before the first session (the 2025 one is outside the 26-week window)');
ok(M.lastSessions(sessions, 'row', '2026-02-01', 3).length === 3 && M.lastSessions(sessions, 'row', '2026-02-01', 2)[0].date === '2026-01-12', 'History returns the last 3 sessions with working sets, newest first (no 26-week limit)');

// ghosts and check values
const sets = [{ weight: '', reps: '', done: false, warm: true }, { weight: '', reps: '', done: false }, { weight: '', reps: '', done: false }, { weight: '', reps: '', done: false }];
let g = M.ghostFor(ex, lp, sets, 0); ok(g.weight === '45' && g.reps === '8', 'warm-up ghost comes from last warm-up');
g = M.ghostFor(ex, lp, sets, 1); ok(g.weight === '70' && g.reps === '10', 'first working set ghost = last first working set');
g = M.ghostFor(ex, lp, sets, 3); ok(g.weight === '70', 'extra sets reuse the last working set');
ok(M.ghostFor(ex, null, sets, 1).weight === '', 'no history: no ghost');
ok(M.checkValues(ex, sets[1], { weight: '70', reps: '10' }).weight === '70', 'check accepts the ghost');
ok(M.checkValues(ex, { weight: '75', reps: '' }, { weight: '70', reps: '10' }).weight === '75' && M.checkValues(ex, { weight: '75', reps: '' }, { weight: '70', reps: '10' }).reps === '10', 'typed value wins, ghost fills the rest');
ok(M.checkValues(ex, sets[1], null) === null && M.checkValues(ex, { weight: '70', reps: '' }, null) === null, 'check does nothing without weight and reps');
const bw = { id: 'pu', equip: 'Bodyweight', reps: '15–20', sets: 3 }; ok(M.checkValues(bw, { weight: '', reps: '12' }, null).reps === '12' && M.checkValues(bw, { weight: '', reps: '' }, null) === null, 'bodyweight needs reps only');
const tm = { id: 'pl', equip: 'Bodyweight', reps: '45–60 sec', sets: 3 }; ok(M.checkValues(tm, { weight: '52', reps: '' }, null).weight === '52' && M.checkValues(tm, { weight: '', reps: '' }, null) === null, 'timed needs seconds');
ok(M.ghostFor(tm, null, [{ weight: '', reps: '' }], 0).secs === 45, 'timed ghost with no history = lower band');

// new draft sets
const bs = M.buildSets(ex, lp); ok(bs.length === 5 && bs[0].warm && bs.slice(1).every(s => !s.warm && !s.done && s.weight === ''), 'draft keeps last time\'s warm-up and adds the planned working sets (empty, ghost shows the rest)');
ok(M.buildSets(ex, null).length === 4 && M.buildSets(tm, lp).every(s => !s.warm), 'no history: no warm-up; timed never gets warm-ups');

// PRs, volume, warm-up exclusion
const list = [ex], ex1 = { row: [S(60, 10, { warm: true }), S(75, 10), S(75, 9)] };
let prs = M.findPRs(list, ex1, sessions, '2026-02-01'); ok(prs.length === 1 && prs[0].weight === 75 && prs[0].text === '75 × 10' && prs[0].prev > 0, 'PR = a working set whose estimated max beats every earlier session, shown as the actual set (75 × 10)');
prs = M.findPRs(list, { row: [S(200, 5, { warm: true })] }, sessions, '2026-02-01'); ok(prs.length === 0, 'a heavy warm-up is never a PR');
ok(M.volumeOf(list, ex1) === 75 * 10 + 75 * 9 && M.setsDoneCount(list, ex1) === 2, 'volume and set count exclude warm-ups');
ok(M.volumeOf([tm], { pl: [S(60, '', { hold: true })] }) === 0, 'holds add no volume');
const nt = M.nextTime(list, { row: [S(70, 10), S(70, 10), S(70, 10), S(70, 10)] }, () => 2.5); ok(nt.length === 1 && nt[0].kind === 'up' && nt[0].weight === 72.5, 'recap "next time" uses the same hint rule');

// stats and balance ignore warm-ups
const st = { '2026-02-02': { exercises: { flat_bench: [S(135, 8, { warm: true }), S(185, 8)] } } };
const sc = M.ffStrengthScores(st, {}); const sc2 = M.ffStrengthScores({ '2026-02-02': { exercises: { flat_bench: [S(185, 8)] } } }, {});
ok(Math.abs(sc.byDate['2026-02-02'] - sc2.byDate['2026-02-02']) < 1e-9, 'Strength Output ignores warm-up sets');
const trained = M.ffTrainedExercises(M.DEFAULT_PROGRAM_DAYS, { '2026-02-02': { exercises: { flat_bench: [S(300, 3, { warm: true })] } } }); ok(trained.length === 0, 'a warm-up alone does not make an exercise "trained"');
const bal = M.ffBalance('All', 0, { startDate: '2026-01-05', mode: 'program', unit: 'lbs' }, M.DEFAULT_PROGRAM_DAYS, {}, M.PHASE_SUMMARIES, { '2026-02-02': { exercises: { flat_bench: [S(135, 8, { warm: true }), S(135, 8, { warm: true })] } } }, { start: new Date(2026, 0, 1), end: new Date(2026, 2, 1) });
ok(bal.actTot === 0, 'muscle balance counts no sets from warm-ups');
const hold = M.ffStrengthScores({ '2026-02-02': { exercises: { zz_custom_hold: [S(60, '', { hold: true })] } } }, {}); ok(hold.byDate['2026-02-02'] > 0, 'a hold set on a custom exercise id scores as a hold (hold flag, not id)');

// swap candidates
const cands = M.swapCandidates({ id: 'iso_row', name: 'Isolateral Bent Over Row', equip: 'Levergym', sets: 4, reps: '8–10' }, { settings: { startDate: '2026-01-05' }, days: M.DEFAULT_PROGRAM_DAYS, overrides: {}, sessions: { '2026-01-12': { exercises: { lb_db_row: [S(50, 10)] } } }, list: [{ name: 'Isolateral Bent Over Row' }], todayKey: '2026-02-01' });
ok(cands.length >= 4 && cands.every(c => c.sim >= 0.6) && !cands.some(c => M.canon(c.ex.name) === M.canon('Isolateral Bent Over Row')), 'swap candidates work the same muscles and exclude the exercise itself (' + cands.length + ')');
ok(cands[0].done && cands[0].ex.id === 'lb_db_row', 'ones you have done come first');
const offEq = M.swapCandidates({ id: 'iso_row', name: 'Isolateral Bent Over Row', equip: 'Levergym', sets: 4, reps: '8–10' }, { settings: { startDate: '2026-01-05', equipmentOff: ['Dumbbells', 'Barbell', 'Kettlebells', 'Bands', 'Smith machine', 'Pull-up bar', 'Bodyweight', 'Machine', 'Other'] }, days: M.DEFAULT_PROGRAM_DAYS, overrides: {}, sessions: {}, list: [], todayKey: '2026-02-01' });
ok(offEq.length > 0 && offEq.every(c => ['Levergym', 'Cable'].includes(c.ex.equip)), 'swap respects the equipment switched on in Settings');
ok(M.swapCandidates({ id: 'lb_plank', name: 'Plank', equip: 'Bodyweight', sets: 3, reps: '45–60 sec' }, { settings: { startDate: '2026-01-05' }, days: M.DEFAULT_PROGRAM_DAYS, overrides: {}, sessions: {}, list: [], todayKey: '2026-02-01' }).every(c => M.exerciseKind(c.ex) === 'timed'), 'a timed hold swaps only for other holds');

// replace in program
const days0 = M.DEFAULT_PROGRAM_DAYS, keys = M.PHASE_SUMMARIES.map(x => 'ph' + x.id);
const days1 = M.replaceInTemplate(days0, 1, keys, 'ph2', 'iso_row', { id: 'lb_db_row', name: 'DB Single Arm Row', equip: 'Dumbbells', sets: 4, reps: '10–12' });
ok(days1 !== days0 && M.resolveExercises(days1[1], 'ph2').some(x => x.id === 'lb_db_row') && !M.resolveExercises(days1[1], 'ph2').some(x => x.id === 'iso_row') && M.resolveExercises(days1[1], 'ph1').some(x => x.id === 'iso_row'), 'Replace in program changes only the current phase list');
ok(M.resolveExercises(days0[1], 'ph2').some(x => x.id === 'iso_row'), 'replace does not mutate the original days');

// next-set line
const lst = [ex, { id: 'low_row', name: 'Low Cable Row', equip: 'Levergym', sets: 3, reps: '10–12' }];
const nx = M.nextSetInfo(lst, { row: [S(70, 10), { weight: '', reps: '', done: false }], low_row: [{ weight: '', reps: '', done: false }] }, 'row', { row: [{}, { weight: '70', reps: '10' }], low_row: [{ weight: '50', reps: '12' }] });
ok(nx.name === 'Row' && nx.set === 2 && nx.text === '70 × 10', 'rest dock "next" line: next unfinished set with its ghost numbers');
const nx2 = M.nextSetInfo(lst, { row: [S(70, 10)], low_row: [{ weight: '', reps: '', done: false }] }, 'row', { row: [{}], low_row: [{ weight: '50', reps: '12' }] }); ok(nx2.name === 'Low Cable Row' && nx2.set === 1, 'when the exercise is finished, next is the following exercise');
ok(M.fmtClock(72) === '01:12' && M.estMinutes([{ sets: 6 }], 60) === 10, 'clock and duration formatting');

// v14.1: hint reasons, removing from the program, trend marks
{ const ex2 = { id: 'x', reps: '8–10', sets: 3, equip: 'Levergym' };
  let h2 = M.progressionHint(ex2, { sets: [S(100, 10), S(100, 10), S(100, 8)], warm: [] }, 5);
  ok(h2.kind === 'repeat' && h2.hit === 2 && h2.n === 3 && h2.top === 10 && h2.planned === 3, 'hint carries why: 2 of 3 sets hit 10');
  h2 = M.progressionHint(ex2, { sets: [S(100, 10), S(100, 10), S(100, 10)], warm: [] }, 5); ok(h2.kind === 'up' && h2.hit === 3 && h2.from === 100 && h2.weight === 105, 'upgrade carries the weight it came from'); }
{ const days = [{ id: 'd', exercises: { ph1: [{ id: 'a' }, { id: 'b' }], ph2: [{ id: 'a' }, { id: 'b' }] } }, { id: 'e', exercises: [{ id: 'a' }] }];
  const r = M.removeFromTemplate(days, 0, ['ph1', 'ph2'], 'ph1', 'a');
  ok(r[0].exercises.ph1.map(x => x.id).join() === 'b' && r[0].exercises.ph2.length === 2 && r[1] === days[1] && days[0].exercises.ph1.length === 2, 'remove from program: current phase only, nothing else mutated');
  ok(M.removeFromTemplate(days, 0, ['ph1', 'ph2'], 'ph1', 'zzz') === days, 'removing an unknown id changes nothing');
  const r2 = M.removeFromTemplate(days, 1, ['ph1', 'ph2'], 'ph2', 'a'); ok(r2[1].exercises.ph1.length === 1 && r2[1].exercises.ph2.length === 0, 'a shared list is split per phase before removing');
  ok(M.templateHas(days[0], 'ph1', 'a') && !M.templateHas(days[0], 'ph1', 'q') && !M.templateHas(null, 'ph1', 'a'), 'templateHas'); }
ok(M.trendOf(S(150, 8), { weight: '135' }) === 'up' && M.trendOf(S(135, 8), { weight: '135' }) === 'same' && M.trendOf(S(120, 8), { weight: '135' }) === 'down', 'trend: heavier, same, lighter than last time');
ok(M.trendOf({ weight: '150', done: false }, { weight: '135' }) === null && M.trendOf(S(150, 8, { warm: true }), { weight: '135' }) === null && M.trendOf(S(150, 8), { weight: '' }) === null, 'no trend for unchecked sets, warm-ups or without history');

// timed holds: add seconds, then make it harder
{ const ex = { id: 'pl', reps: '30–60 sec', sets: 3, equip: 'Bodyweight' }, L = (...v) => ({ date: '2026-12-01', sets: v.map(x => S(x, '')) }), T = (l, pr, d) => M.holdTarget(ex, l, pr, d || '2026-12-08');
  ok(T(L(40, 40, 40)).secs === 45 && T(L(40, 40, 40)).kind === 'rep', 'hold: all sets hit the bottom -> +5 s');
  ok(T(L(40, 40, 40), { step: 2 }).secs === 50, 'hold: step setting scales the add (x5 s)');
  ok(T(L(58, 55, 40)).secs === 45, 'hold: the weakest set decides');
  ok(T(L(60, 60, 60)).kind === 'up' && T(L(60, 60, 60)).secs === 60, 'hold: top of range on every set -> make it harder, same time');
  ok(T(L(25, 40, 40)).kind === 'repeat' && T(L(25, 40, 40)).secs === 30, 'hold: a set under the bottom repeats at the bottom');
  ok(T(L(40, 40)).kind === 'repeat', 'hold: fewer sets than planned repeats');
  ok(T(L(40, 40, 40), null, '2027-01-10').gap === 6, 'hold: 3+ weeks away repeats');
  ok(T(L(40, 40, 40), { mode: 'none' }) === null && T(null) === null && M.holdTarget({ reps: '8–12', equip: 'Levergym' }, L(40), null, '2026-12-08') === null, 'hold: no target for none / no history / loaded lifts');
}

// bodyweight / to-failure: more reps, then add weight or a harder variation
{ const ex = { id: 'dip', reps: '10–15', sets: 3, equip: 'Bodyweight' }, R = (w, ...v) => ({ date: '2026-12-01', sets: v.map(x => ({ weight: String(w), reps: String(x), done: true })) }), T = (l, pr, e, d) => M.bodyTarget(e || ex, l, pr, d || '2026-12-08');
  ok(T(R('', 11, 11, 12)).reps === 12 && T(R('', 11, 11, 12)).kind === 'rep', 'body: weakest set 11 -> 12 reps');
  ok(T(R('', 11, 11, 12), { step: 2 }).reps === 13, 'body: step setting adds more reps');
  ok(T(R('', 15, 15, 15), { jump: 5 }).kind === 'up' && T(R('', 15, 15, 15), { jump: 5 }).weight === 5 && T(R('', 15, 15, 15), { jump: 5 }).reps === 10, 'body: top of range with a jump -> add weight, restart at the bottom');
  ok(T(R('', 15, 15, 15)).harder === true && T(R('', 15, 15, 15)).reps === 15, 'body: top of range with no jump -> make it harder');
  ok(T(R(10, 15, 15, 15), { jump: 5 }).weight === 15, 'body: added weight goes up by the jump');
  ok(T(R('', 12, 8)).kind === 'repeat' && T(R('', 12, 8)).reps === 10, 'body: fewer sets than planned repeats at the bottom');
  ok(T(R('', 7, 8, 9)).kind === 'repeat' && T(R('', 7, 8, 9)).reps === 10, 'body: under the bottom repeats at the bottom');
  ok(T(R('', 11, 11, 12), null, null, '2027-01-10').gap === 6, 'body: 3+ weeks away repeats');
  const f = { id: 'pu', reps: 'To failure', sets: 3, equip: 'Bodyweight' };
  ok(T(R('', 12, 10, 11), null, f).reps === 11 && T(R('', 12, 10, 11), null, f).fail, 'body: to failure beats the weakest set by one');
  ok(T(R('', 11, 11, 12), { mode: 'none' }) === null && T(null) === null && M.bodyTarget({ reps: '8–12', equip: 'Levergym' }, R(0, 10), null, '2026-12-08') === null, 'body: none for off / no history / weighted lifts'); }

console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);

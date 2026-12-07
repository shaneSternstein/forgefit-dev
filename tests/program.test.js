// Run: node tests/program.test.js   (v15 Program board logic: scoped day edits, coaching line, balance line, weeks)
const esbuild = require('esbuild'), path = require('path');
const root = path.join(__dirname, '..');
const C = esbuild.buildSync({ stdin: { contents: "export * from './src/program.js'; export * from './src/constants.js'; export * from './src/utils.js';", resolveDir: root, loader: 'js' }, bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'silent' });
const mod = { exports: {} }; new Function('module', 'exports', 'require', C.outputFiles[0].text)(mod, mod.exports, require);
const M = mod.exports;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };

const phases = M.PHASE_SUMMARIES, days = M.DEFAULT_PROGRAM_DAYS;
const startDate = '2026-11-02'; // a Monday
const settings = { startDate, unit: 'lbs', mode: 'program' };
const ctx = { settings, days, overrides: {}, phases, sessions: {}, rides: {}, routine: false };
const ex = (id, n) => ({ id, name: n || id, equip: 'Dumbbells', sets: 3, reps: '8–12', note: '' });

const c1 = M.dayCard(ctx, 1, 0);
ok(c1.name === 'Mon' && c1.key === '2026-11-02' && c1.exercises.length > 0 && !c1.rest && !c1.logged, 'dayCard: Monday of week 1 from the template');
ok(M.dayCard(ctx, 1, 6).rest && M.dayCard(ctx, 1, 6).label === 'Rest' && M.dayCard(ctx, 1, 6).exercises.length === 0, 'dayCard: Sunday is a rest day');
ok(M.dayCard(ctx, 6, 0).phaseKey === 'ph2' && M.dayCard(ctx, 2, 0).phaseKey === 'ph1', 'dayCard: phase follows the week');
const logged = M.dayCard({ ...ctx, sessions: { '2026-11-02': { finished: true, label: 'Push A (old)', exercises: {} } } }, 1, 0);
ok(logged.logged && logged.label === 'Push A (old)', 'dayCard: a logged day shows what was logged');

// edit scopes
const snap = { days, overrides: {} }, list = [ex('a'), ex('b')];
let r = M.applyDayEdit(snap, ctx, 'phase', c1, { list, cardio: null, cardioChanged: false });
const cur = d => Object.fromEntries(Object.entries(d[0].exercises).map(([k, v]) => [k, v.map(x => x.id).join()]));
ok(cur(r.days).ph1 === 'a,b' && cur(r.days).ph2 === days[0].exercises.map(x => x.id).join() && cur(r.days).ph3 === days[0].exercises.map(x => x.id).join(), 'This phase: only that phase changes');
ok(r.overrides['2026-11-02'] === undefined && Array.isArray(snap.days[0].exercises), 'This phase: no override written; the input is not mutated');
r = M.applyDayEdit(snap, ctx, 'all', c1, { list, cardio: null, cardioChanged: false });
ok(['ph1', 'ph2', 'ph3'].every(k => cur(r.days)[k] === 'a,b'), 'All phases: every phase changes');
r = M.applyDayEdit(snap, ctx, 'week', c1, { list, cardio: null, cardioChanged: false });
ok(r.days === days && r.overrides['2026-11-02'].exercises.map(x => x.id).join() === 'a,b', 'This week only: an override for that date, template untouched');
// a phase edit clears that date's old override list
const snap2 = { days, overrides: { '2026-11-02': { exercises: [ex('z')], label: 'Keep' } } };
r = M.applyDayEdit(snap2, ctx, 'phase', M.dayCard({ ...ctx, overrides: snap2.overrides }, 1, 0), { list, cardio: null, cardioChanged: false });
ok(!r.overrides['2026-11-02'].exercises && r.overrides['2026-11-02'].label === 'Keep', 'This phase clears the date\'s own list but keeps its other fields');
// shared (array) template splits per phase
const arrDays = [{ id: 'd', label: 'D', type: 'push', exercises: [ex('x')] }];
r = M.applyDayEdit({ days: arrDays, overrides: {} }, { ...ctx, days: arrDays }, 'phase', { ...c1, i: 0, phaseKey: 'ph2' }, { list: [ex('y')], cardio: null, cardioChanged: false });
ok(r.days[0].exercises.ph2[0].id === 'y' && r.days[0].exercises.ph1[0].id === 'x' && r.days[0].exercises.ph3[0].id === 'x', 'a shared list is split per phase before editing one');
// cardio
r = M.applyDayEdit(snap, ctx, 'phase', c1, { list: null, cardio: { activity: 'run', label: '5K easy' }, cardioChanged: true });
ok(r.days[0].cardio.ph1.activity === 'run' && M.dayCard({ ...ctx, days: r.days }, 1, 0).cardio.label === '5K easy' && M.dayCard({ ...ctx, days: r.days }, 6, 0).cardio !== null && M.dayCard({ ...ctx, days: r.days }, 6, 0).cardio.label !== '5K easy', 'cardio edit writes to that phase only');
r = M.applyDayEdit(snap, ctx, 'phase', c1, { list: null, cardio: null, cardioChanged: true });
ok(M.dayCard({ ...ctx, days: r.days }, 1, 0).cardio === null, 'removing cardio clears it (including the old peloton text)');
r = M.applyDayEdit(snap, ctx, 'week', c1, { list: null, cardio: null, cardioChanged: true });
ok(r.overrides['2026-11-02'].cardio === null && M.dayCard({ ...ctx, overrides: r.overrides }, 1, 0).cardio === null, 'this week only: cardio override of null means none that day');
// routine scope = every week (last phase key)
const rctx = { ...ctx, routine: true, settings: { ...settings, mode: 'routine' } };
r = M.applyDayEdit(snap, rctx, 'phase', { ...c1, phaseKey: 'ph3' }, { list, cardio: null, cardioChanged: false });
ok(cur(r.days).ph3 === 'a,b' && cur(r.days).ph1 !== 'a,b', 'routine: every week writes the routine phase');

// coaching line and weeks
ok(M.coachLine(phases, 1, settings) === phases[0].weekFocus[0] && M.coachLine(phases, 6, settings) === phases[1].weekFocus[1], 'coaching line follows the week inside its phase');
ok(M.coachLine(phases, 3, { ...settings, mode: 'routine' }) === '', 'no coaching line in routine mode');
ok(M.addWeek(phases)[2].weeks === 5 && phases[2].weeks === 4, 'add week extends the last phase');
ok(M.removeLastWeek(phases, 3)[2].weeks === 3 && M.removeLastWeek(phases, 12) === phases, 'remove last week works only for future weeks');
ok(M.removeLastWeek([{ id: 1, weeks: 2 }, { id: 2, weeks: 1 }], 1).length === 1, 'a one-week last phase is dropped');

// balance line (weekly sets vs aim)
const bl = M.balanceLine(ctx);
ok(typeof bl.line === 'string' && bl.preset === 'Balanced' && Array.isArray(bl.behind) && Array.isArray(bl.above) && bl.rows && bl.rows.length === 10, 'balance line has rows for the ten groups: ' + bl.line);
ok(M.balanceLine({ ...ctx, days: days.map(d => ({ ...d, exercises: [] })) }).empty, 'empty plan says so');
const R = (name, status, gap) => ({ name, status, gap });
ok(M.behindLine([R('Chest', 'Behind', -4), R('Core', 'Behind', -2.5), R('Back', 'Above', 3)]) === 'Chest and core behind your aim', 'behind line: groups in a sentence, worst first');
ok(M.behindLine([R('Chest', 'Behind', -4), R('Core', 'Behind', -2.5), R('Quads', 'Behind', -3), R('Calves', 'Behind', -2.2)]) === 'Chest, quads, core and calves behind your aim', 'behind line names every behind group');
ok(M.behindLine([R('Chest', 'On aim', 0), R('Back', 'Above', 2)]) === 'Every muscle is on aim' && M.behindLine(null).startsWith('Add exercises'), 'behind line: on aim and empty');
ok(M.currentPhaseIndex({ ...settings, startDate: '2099-01-04' }, phases) === 0 && M.currentPhaseIndex({ ...settings, startDate: '2000-01-03' }, phases) === phases.length - 1, 'current phase index: first phase before start, last phase once over');
{ const r0 = M.balanceRows(settings, days, {}, phases, false), r1 = M.balanceRows(settings, days, {}, phases, false, 1), rr = M.balanceRows(settings, days, {}, phases, true);
  ok(r0 && r1 && rr && r0.length === 10 && rr.length === 10, 'balanceRows: phase, other phase and routine scopes'); }
{ const all = M.scopeRange(settings, phases, false, 'all'), p2 = M.scopeRange(settings, phases, false, 1), rt = M.scopeRange(settings, phases, true, 'all');
  ok(all.targets.join() === '0,1,2' && p2.targets.join() === '1' && p2.label === phases[1].name && rt.targets.join() === '2' && rt.label === 'one routine week', 'scope ranges and phase targets');
  ok(Math.round((all.end - all.start) / 864e5) + 1 === 84 && Math.round((p2.end - p2.start) / 864e5) + 1 === 28 && Math.round((rt.end - rt.start) / 864e5) + 1 === 7, 'scope ranges: 84 days, 28 days, 7 days'); }

console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);

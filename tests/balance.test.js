// Run: node tests/balance.test.js   (bundles src/balance.js with esbuild, then checks the math)
const esbuild = require('esbuild'), path = require('path'), fs = require('fs'), os = require('os');
const out = path.join(os.tmpdir(), 'balance.bundle.cjs');
esbuild.buildSync({ entryPoints: [path.join(__dirname, '../src/balance.js')], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'error' });
const B = require(out);
const C = esbuild.buildSync({ stdin: { contents: "export * from './src/constants.js'; export * from './src/utils.js'; export * from './src/muscleWeights.js';", resolveDir: path.join(__dirname, '..') }, bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'error' });
const mod = { exports: {} }; new Function('module', 'exports', 'require', C.outputFiles[0].text)(mod, mod.exports, require);
const { DEFAULT_PROGRAM_DAYS, PHASE_SUMMARIES, getToday, startOfWeek, toDateKey, addDays, MUSCLE_WEIGHTS, MUSCLE_TIERS } = mod.exports;

let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const close = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;
const mon = startOfWeek(getToday()), tue = addDays(mon, 1);
const settings = { startDate: toDateKey(mon), mode: 'program', unit: 'lbs' };
const days = DEFAULT_PROGRAM_DAYS, phases = PHASE_SUMMARIES;
const sets = (n, done = true) => Array.from({ length: n }, () => ({ weight: '100', reps: '8', done }));
const sessions = { [toDateKey(mon)]: { label: 'Push A', type: 'push', exercises: { flat_bench: [...sets(3), ...sets(1, false)] } } };

// 1. Plan and actual shares each sum to 100; rows sum to their group.
let d = B.ffBalance('1W', 0, settings, days, {}, phases, sessions);
ok(close(d.groups.reduce((a, g) => a + g.planShare, 0), 100), 'plan shares sum to 100');
ok(close(d.groups.reduce((a, g) => a + g.actShare, 0), 100), 'actual shares sum to 100');
ok(d.groups.every(g => close(g.rows.reduce((a, r) => a + r.planVal, 0), g.planVal) && close(g.rows.reduce((a, r) => a + r.actVal, 0), g.actVal)), 'tier-2 rows add up to their group');
ok(d.groups.every(g => !g.planVal || close(g.rows.reduce((a, r) => a + r.planShare, 0), 100)), 'row shares inside each planned group sum to 100');
// 2. Plan total equals an independent calculation from the weight table (Mon-Sat default program, phase 1).
const byProg = {}; MUSCLE_WEIGHTS.forEach(r => { if (r.p) byProg[r.p] = r; });
let expect = 0; days.forEach(day => day.exercises.forEach(x => { const r = byProg[x.id]; expect += x.sets * Object.values(r.w).reduce((a, v) => a + v, 0); }));
ok(close(d.planTot, expect, 1e-6), `plan total matches table (${d.planTot.toFixed(2)} vs ${expect.toFixed(2)})`);
// 3. Actual counts only done sets: 3 flat bench sets = 3.0 chest, 6.0 total (1.0 + 0.5 + 0.5 per set).
const chest = d.groups.find(g => g.name === 'Chest');
ok(close(chest.actVal, 3), 'actual chest = 3 done sets x 1.0');
ok(close(d.actTot, 3 * 2), 'actual total = 3 sets x (1.0 + 0.5 + 0.5)');
ok(chest.actExercises[0] && chest.actExercises[0].sets === 3, 'exercises-that-fed lists flat bench with 3 sets');
// 4. Past period before the program started: nothing planned, nothing logged.
d = B.ffBalance('1W', -1, settings, days, {}, phases, sessions);
ok(d.empty && d.planTot === 0, 'week before program start is empty');
// 5. Overrides replace the template; unmapped and approximate exercises are reported.
const ov = { [toDateKey(tue)]: { exercises: [{ id: 'custom_1', name: 'Mystery Move', sets: 3 }, { id: 'custom_2', name: 'Made Up Curl', sets: 2 }, { id: 'custom_3', name: 'Flat Lever Bench Press', sets: 4 }] } };
d = B.ffBalance('1W', 0, settings, days, ov, phases, {});
ok(d.unassigned.plan === 3, 'unmapped custom exercise counted as unassigned (3 sets)');
ok(d.approx.plan === 2, 'fallback-mapped custom exercise counted as approximate (2 sets)');
ok(d.groups.find(g => g.name === 'Biceps').planVal > 0, 'fallback maps a curl to Biceps');
// custom id but library name resolves through the name, with exact weights
const only = B.ffBalance('1W', 0, settings, days, { [toDateKey(tue)]: { exercises: [{ id: 'custom_9', name: 'Flat Lever Bench Press', sets: 1 }] } }, phases, {});
ok(only.approx.plan === 0, 'custom id with a library name uses exact weights');
// 6. Period ranges follow the other cards: 1W is Monday to Sunday, 1M is four whole weeks.
const r1 = B.ffPeriodRange('1W', 0, settings), r2 = B.ffPeriodRange('1M', 0, settings);
ok(r1.start.getDay() === 1 && Math.round((r1.end - r1.start) / 864e5) === 6, '1W is a calendar week (Mon-Sun)');
ok(r2.start.getDay() === 1 && Math.round((r2.end - r2.start) / 864e5) === 27, '1M is four whole weeks');
// 7. Table sanity: every group's tier-2 columns exist and every row has a primary group that totals 1.0.
const cols = new Set(MUSCLE_TIERS.flatMap(t => t[1]));
ok(MUSCLE_WEIGHTS.every(r => Object.keys(r.w).every(c => cols.has(c))), 'every weight column is in the taxonomy');
ok(MUSCLE_WEIGHTS.every(r => close(MUSCLE_TIERS.find(t => t[0] === r.g)[1].reduce((a, c) => a + (r.w[c] || 0), 0), 1, 0.01)), 'every exercise primary group totals 1.0');
// 8. Plan completion: logged sets over planned-to-date.
d = B.ffBalance('1W', 0, settings, days, {}, phases, sessions);
ok(d.completion !== null && d.completion > 0, 'plan completion is computed');
// custom exercises: muscles chosen by the person
{ const c1 = B.chosenProfile({ g: 'Back' }, 'Sandbag Carry'), c2 = B.chosenProfile({ g: 'Back', also: ['Core', 'Back', 'Nope'] }, 'Sandbag Carry'), sum = o => Object.values(o).reduce((a, v) => a + v, 0);
  ok(c1 && close(sum(c1.w), 1) && close(c1.w['Lats'], .4) && c1.approx, 'chosen: one main muscle gets the whole generic split, marked approximate');
  ok(close(sum(c2.w), 1) && close(c2.w['Lats'], .28) && close(c2.w['Abs'], .3 * .85), 'chosen: main muscle 70%, Also works shares 30% (the main muscle and unknown groups are ignored in Also works)');
  ok(B.chosenProfile({ g: 'Nope' }, 'x') === null && B.chosenProfile(null, 'x') === null, 'chosen: nothing for an unknown or missing muscle');
  ok(B.profileFor('c1', {}, 'Sandbag Carry') === null, 'a custom exercise the name rules cannot place is not counted');
  ok(B.profileFor('c1', {}, 'Sandbag Carry', { id: 'c1', name: 'Sandbag Carry', muscles: { g: 'Back', also: ['Core'] } }).chosen, 'profileFor uses the muscles the person chose');
  ok(B.profileFor('c1', { c1: { id: 'c1', muscles: { g: 'Core' } } }, 'Sandbag Carry').g === 'Core', 'profileFor finds chosen muscles through the exercise index');
  ok(B.primaryGroup({ id: 'c1', name: 'Sandbag Carry', muscles: { g: 'Quads' } }) === 'Quads' && B.primaryGroup({ id: 'c1', name: 'Sandbag Carry', muscles: { g: 'Glutes' } }) === 'Glutes', 'primaryGroup follows a changed choice (cache keyed on it)'); }
// name guessing uses whole words
{ const g = n => (B.fallbackProfile(n) || {}).g;
  ok(g("I'm flat press") === 'Chest' && g('Flat Dumbbell Press') === 'Chest' && g('Incline Press') === 'Chest' && g('Decline press') === 'Chest', 'guess: flat / incline / decline press are Chest (not Back via "flat")');
  ok(g('Lat Pulldown') === 'Back' && g('Single Arm Row') === 'Back' && g('Overhead Press') === 'Shoulders' && g('Preacher Curl') === 'Biceps', 'guess: lats, rows, overhead press, curls still land');
  ok(g('Platform Throw') === undefined && g('Sandbag Carry') === undefined, 'guess: letters inside other words do not match (throw, platform)');
  ok(g('Bench Pull') === 'Back' && g('Bench Row') === 'Back' && g('Chest Supported Row') === 'Back' && g('Bench Dip') === 'Triceps' && g('Reverse Fly') === 'Shoulders' && g('Cable Fly') === 'Chest' && g('Bench Press') === 'Chest', 'guess: bench pull / bench row / chest-supported row are Back; reverse fly is Shoulders; bench press and flyes stay Chest');
  const gs = B.groupShares(B.profileFor('x', {}, 'Barbell Bench Press - Medium Grip'));
  ok(gs.length === 3 && gs[0][0] === 'Chest' && Math.abs(gs.reduce((a, x) => a + x[1], 0) - 1) < 1e-6, 'groupShares: a library bench press is mostly Chest with Shoulders and Triceps, shares sum to 1'); }
console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);

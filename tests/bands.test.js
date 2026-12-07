// Run: node tests/bands.test.js   (bundles src/bands.js with esbuild; weekly-set bands, statuses, session cap, suggestions)
const esbuild = require('esbuild'), path = require('path'), os = require('os');
const out = path.join(os.tmpdir(), 'bands.bundle.cjs');
esbuild.buildSync({ entryPoints: [path.join(__dirname, '../src/bands.js')], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'error' });
const B = require(out);
const C = esbuild.buildSync({ stdin: { contents: "export * from './src/constants.js'; export * from './src/utils.js'; export * from './src/focus.js'; export * from './src/program.js';", resolveDir: path.join(__dirname, '..') }, bundle: true, write: false, format: 'iife', globalName: 'M', platform: 'node', logLevel: 'error' });
const mod = {}; new Function('module', C.outputFiles[0].text + '; module.exports = M;')(mod);
const M = mod.exports;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const { DEFAULT_PROGRAM_DAYS: days, PHASE_SUMMARIES: phases, startOfWeek, getToday, toDateKey, addDays } = M;
const mon = startOfWeek(getToday()), settings = { startDate: toDateKey(mon), mode: 'program', unit: 'lbs' };
const balanced = { preset: 'Balanced', dials: {} }, rg = M.scopeRange(settings, phases, false, 0), range = { start: rg.start, end: rg.end };

ok(Object.keys(B.DEFAULT_AIMS).length === 10 && Object.values(B.DEFAULT_AIMS).every(a => a[0] < a[1]), 'ten default aims, each low < high');
ok(B.aimFor({}, 0, 'Chest').join() === '5,11' && B.aimFor({}, 1, 'Chest').join() === '10,20' && B.aimFor({}, 2, 'Chest').join() === '21,30', 'Low, Normal, High are derived from the Normal aim');
ok(B.aimFor({}, 1, 'Back')[1] > B.aimFor({}, 1, 'Hamstrings')[1], 'big muscles aim higher than hamstrings');
ok(B.normalAim({ aims: { Chest: [12, 22] } }, 'Chest').join() === '12,22' && B.normalAim({ aims: { Chest: [9, 5] } }, 'Chest').join() === '10,20' && B.normalAim({ aims: { Chest: 'x' } }, 'Chest').join() === '10,20', 'custom aim is used; invalid ones fall back to the default');
ok(B.statusOf(3.9, [4, 9]) === 'Behind' && B.statusOf(4, [4, 9]) === 'On aim' && B.statusOf(9, [4, 9]) === 'On aim' && B.statusOf(9.1, [4, 9]) === 'Above', 'status at the edges of an aim');
ok(B.gapOf(2, [4, 9]) === -2 && B.gapOf(6, [4, 9]) === 0 && B.gapOf(11.5, [4, 9]) === 2.5, 'gap below, inside and above');
ok(B.aimOf({}, { dials: { Chest: 2 } }, 'Chest')[0] === 21 && B.aimOf({}, balanced, 'Chest')[0] === 10 && B.aimOf({}, { dials: { Calves: 0 } }, 'Calves')[1] === 7, 'dial picks the aim range');
ok(B.aimOf({ aims: { Chest: [12, 22] } }, balanced, 'Chest').join() === '12,22', 'settings aims change what the dial means');

const rows = B.weeklyRows(settings, days, {}, phases, balanced, range);
ok(rows && rows.length === 10 && rows.every(r => r.value >= 0 && r.aim.length === 2 && ['Behind', 'On aim', 'Above'].includes(r.status)), 'ten rows with value, aim and status');
ok(B.weeklyRows(settings, days.map(d => ({ ...d, exercises: [] })), {}, phases, balanced, range) === null, 'empty plan gives no rows');
const hi = B.weeklyRows(settings, days, {}, phases, { dials: Object.fromEntries(rows.map(r => [r.name, 2])) }, range), lo = B.weeklyRows(settings, days, {}, phases, { dials: Object.fromEntries(rows.map(r => [r.name, 0])) }, range);
ok(hi.filter(r => r.status === 'Behind').length >= rows.filter(r => r.status === 'Behind').length && lo.filter(r => r.status === 'Above').length >= rows.filter(r => r.status === 'Above').length, 'raising every dial never reduces Behind; lowering never reduces Above');

// session cap
const ex = (id, name, sets) => ({ id, name, sets: String(sets), reps: '10' });
ok(B.sessionHeavy([ex('flat_bench', 'Flat Lever Bench Press', 4)]).length === 0, 'one lift is under the session cap');
ok(B.sessionHeavy([ex('flat_bench', 'Flat Lever Bench Press', 6), ex('inc_bench', 'Incline Lever Bench Press', 6), ex('flat_bench', 'Flat Lever Bench Press', 4)]).some(x => x.group === 'Chest'), 'a chest-heavy session is flagged');

// suggestions
const behind = rows.find(r => r.status === 'Behind');
if (behind) {
  const s = B.suggest({ settings, days, overrides: {}, phases, focus: balanced, range, targets: rg.targets, target: behind.name });
  ok(s.length > 0, 'suggestions exist for a Behind muscle: ' + behind.name);
  ok(s.every(c => c.to > c.from && c.name && c.dayLabel && c.phases.length === 1), 'every suggestion raises the target and names a day');
  ok(s.every(c => c.kind === 'add' || (c.replaceName && c.replaceIds && Object.keys(c.replaceIds).length)), 'swaps say what they replace');
  const names = s.filter(c => c.kind === 'add').map(c => c.name); ok(new Set(names).size === names.length, 'no duplicate adds');
  const have = new Set(days.flatMap(d => Array.isArray(d.exercises) ? d.exercises : Object.values(d.exercises || {}).flat()).map(e => e.name.toLowerCase()));
  ok(s.every(c => !have.has(c.name.toLowerCase())), 'never suggests an exercise already in the plan');
  const dd = days.map(d => ({ ...d, exercises: [] })); ok(B.suggest({ settings, days: dd, overrides: {}, phases, focus: balanced, range, targets: rg.targets, target: 'Chest' }).length === 0, 'empty plan gives no suggestions');
} else console.log('skip suggestion checks: default plan has nothing Behind');
const above = rows.find(r => r.status === 'Above');
if (above) {
  const t = B.trim({ settings, days, overrides: {}, phases, focus: balanced, range, targets: rg.targets, target: above.name });
  ok(t.length >= 2 && t.every(c => c.to < c.from && ['sets', 'remove'].includes(c.kind) && Object.keys(c.replaceIds).length), 'trim cards lower an Above muscle: ' + above.name);
  ok(t.every(c => c.kind !== 'sets' || c.newSets === c.sets - 1), 'dropping a set removes exactly one');
  const out = M.applyRecActions ? null : null;
}
ok(B.exerciseGroups({ id: 'flat_bench', name: 'Flat Lever Bench Press', sets: 4 })[0].group === 'Chest', 'exerciseGroups lists the main muscle first');
console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);

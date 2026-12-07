// Run: node tests/library.test.js   (imported library: merge rules, weights, equipment, reproducibility)
const esbuild = require('esbuild'), path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const root = path.join(__dirname, '..');
const C = esbuild.buildSync({ stdin: { contents: "export * from './src/constants.js'; export * from './src/muscleWeights.js'; export * from './src/balance.js'; export * from './src/focus.js'; export * from './src/library.js';", resolveDir: root }, bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'error' });
const mod = { exports: {} }; new Function('module', 'exports', 'require', C.outputFiles[0].text)(mod, mod.exports, require);
const M = mod.exports;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const sum = (w, cols) => cols.reduce((a, c) => a + (w[c] || 0), 0);
const tiers = Object.fromEntries(M.MUSCLE_TIERS), allCols = new Set(M.MUSCLE_TIERS.flatMap(t => t[1]));

ok(M.IMPORTED.length > 600 && M.FULL_LIBRARY.length === M.EXERCISE_LIBRARY.length + M.IMPORTED.length, 'full library = 77 hand-tuned + ' + M.IMPORTED.length + ' imported');
ok(new Set(M.FULL_LIBRARY.map(x => x.id)).size === M.FULL_LIBRARY.length, 'all library ids are unique');
ok(M.IMPORTED.every(x => x.id.startsWith('fe_')), 'imported ids are prefixed fe_ so they never collide with hand-tuned ids');
const handKeys = new Set(M.EXERCISE_LIBRARY.map(x => M.canon(x.name)));
ok(M.IMPORTED.every(x => !handKeys.has(M.canon(x.name))), 'hand-tuned exercises win: no imported exercise duplicates one of them');
ok(new Set(M.IMPORTED.map(x => M.canon(x.name))).size === M.IMPORTED.length, 'no duplicates inside the imported set');
ok(M.canon('DB Incline Press') === M.canon('Incline Dumbbell Press') && M.canon('Barbell Curls') === M.canon('Barbell Curl') && M.canon('Lever Squat') !== M.canon('Lever Squat (narrow stance)'), 'canonical names ignore word order, DB/BB and plurals but keep real variants apart');
ok(M.IMPORTED.every(x => M.EQUIPMENT_TYPES.includes(x.equip)), 'every imported equipment value is in the app\'s equipment list');
ok(M.EXERCISE_LIBRARY.every(x => M.EQUIPMENT_TYPES.includes(x.equip)), 'every hand-tuned equipment value is in the equipment list');
ok(M.EQUIPMENT_TYPES.length === 11 && M.LEGACY_EQUIPMENT.every(t => M.EQUIPMENT_TYPES.includes(t)), 'equipment list = the 7 old types + Kettlebells, Bands, Smith machine, Pull-up bar');
ok(M.IMPORTED.every(x => M.FOCUS_GROUPS.includes(x.group) && x.sets >= 3 && x.sets <= 4 && x.reps && ['Chest', 'Back', 'Shoulders', 'Arms', 'Core', 'Legs'].includes(x.muscle)), 'imported rows have a group, set/rep defaults and a picker muscle filter');
ok(M.IMPORTED.every(x => Object.keys(x.w).every(c => allCols.has(c) && x.w[c] >= 0)), 'weights use only known muscle columns, none negative');
ok(M.IMPORTED.every(x => Math.abs(sum(x.w, tiers[x.group]) - 1) < 0.02), 'each imported exercise\'s primary group split sums to 1.0');
ok(M.IMPORTED.every(x => M.MUSCLE_TIERS.every(([g, cols]) => g === x.group || sum(x.w, cols) <= 0.51)), 'every secondary group totals at most 0.5');
ok(M.IMPORTED.every(x => ['s', 'p', 'o', 'x'].includes(x.cat) && [0, 1, 2].includes(x.lvl)), 'category and level flags present');

// Lookups feed the balance math
const idx = M.exerciseIndex([], {});
const dl = M.profileFor('custom_9', idx, 'Barbell Deadlift');
ok(dl && !dl.approx && dl.g === 'Back' && dl.imported, 'an imported name added as a custom exercise maps exactly (not approximate)');
const bp = M.profileFor('fe_Bench_Press_-_Powerlifting', idx, '');
ok(bp && bp.g === 'Chest', 'imported id lookup works (and the triceps->chest tag fix applies to bench press)');
ok(M.profileFor('custom_1', idx, 'Flat Lever Bench Press').name === 'Flat Lever Bench Press' && !M.profileFor('custom_1', idx, 'Flat Lever Bench Press').imported, 'hand-tuned weights still take precedence over imported ones');
ok(M.profileFor('x', idx, 'Totally Made Up Curl').approx === true, 'unknown names still fall back to an approximate profile');

// Reproducible: running the importer on the bundled dataset gives exactly src/importedLibrary.js
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'imp-'));
cp.execFileSync('node', [path.join(root, 'tools/import-exercises.js'), path.join(root, 'tools/data/exercises.json'), tmp, path.join(tmp, 'review.csv')], { cwd: root });
ok(fs.readFileSync(path.join(tmp, 'importedLibrary.js'), 'utf8') === fs.readFileSync(path.join(root, 'src/importedLibrary.js'), 'utf8'), 'importer output on tools/data/exercises.json is byte-identical to src/importedLibrary.js');
ok(fs.readFileSync(path.join(tmp, 'review.csv'), 'utf8') === fs.readFileSync(path.join(root, 'tools/import-review.csv'), 'utf8'), 'review CSV is reproducible too');
console.log(fails ? '\n' + fails + ' failed' : '\nall passed'); process.exit(fails ? 1 : 0);

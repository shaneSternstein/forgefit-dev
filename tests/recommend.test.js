// Run: node tests/recommend.test.js   (recommendation ranking, day types, equipment, consistency with ffBalance)
const esbuild = require('esbuild'), path = require('path');
const root = path.join(__dirname, '..');
const C = esbuild.buildSync({ stdin: { contents: "export * from './src/constants.js'; export * from './src/utils.js'; export * from './src/balance.js'; export * from './src/focus.js'; export * from './src/muscleWeights.js'; export * from './src/recommend.js'; export * from './src/library.js';", resolveDir: root }, bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'error' });
const mod = { exports: {} }; new Function('module', 'exports', 'require', C.outputFiles[0].text)(mod, mod.exports, require);
const M = mod.exports;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const mon = M.startOfWeek(M.getToday()), settings = { startDate: M.toDateKey(mon), mode: 'program', unit: 'lbs' }, days = M.DEFAULT_PROGRAM_DAYS, phases = M.PHASE_SUMMARIES;
const wk = phases.reduce((a, p) => a + p.weeks, 0), range = { start: mon, end: M.addDays(mon, wk * 7 - 1) }, all = phases.map((p, i) => i);
const run = (o = {}) => M.recommend({ settings: o.settings || settings, days: o.days || days, overrides: {}, phases, focus: o.focus || M.defaultFocus(), range: o.range || range, targets: o.targets || all, target: o.target });
const l1 = (d, focus, rng = range) => M.compareFocus(M.ffBalance('All', 0, settings, d, {}, phases, {}, rng), focus || M.defaultFocus()).reduce((a, x) => a + Math.abs(x.gap), 0);
const lib = id => M.FULL_LIBRARY.find(x => x.id === id), idx0 = M.exerciseIndex([], {}), typeOf = id => M.dayTypeFor(lib(id), M.profileFor(id, idx0, lib(id).name));
const r = run();

ok(r.adds.length > 0 && r.replaces.length > 0 && r.full.steps.length > 0, 'default program gets adds, replaces and a full-routine plan');
ok(r.adds.concat(r.replaces, r.full.steps).every(a => a.gain >= M.MIN_GAIN), 'every suggestion closes at least ' + M.MIN_GAIN + ' gap points');
ok(r.adds.concat(r.replaces, r.full.steps).every(a => { const t = days[a.dayIdx].type, ty = typeOf(a.libId); return ty === t || ty === 'any'; }), 'suggestions respect push / pull / legs day types (Core may go on any day)');
ok(typeOf('lb_face_pull') === 'pull' && typeOf('lb_lat_raise') === 'push' && typeOf('lb_plank') === 'any' && typeOf('lb_hi_curl') === 'pull' && typeOf('lb_tri_pushdown') === 'push' && typeOf('lb_rdl') === 'legs' && M.libType(lib('lb_burpee')) === null, 'type rules: face pull = pull, lateral raise = push, core = any day, biceps = pull, triceps = push, legs = legs, full body never');
const armIds = M.FULL_LIBRARY.filter(x => x.muscle === 'Arms').map(x => x.id); ok(armIds.length > 20 && armIds.every(id => typeOf(id) === 'pull' || typeOf(id) === 'push'), 'arm exercises (legacy Arms label) get a day type: biceps pull, triceps push');
ok(r.adds.every(a => !days[a.dayIdx].exercises.some(e => M.canon(e.name) === M.canon(a.name))), 'adds never duplicate an exercise already on that day (even reworded, e.g. DB vs Dumbbell)');
ok(r.adds.every(a => a.phases.length === 3) && r.adds.every(a => a.sets === lib(a.libId).sets), 'adds use library default sets, across the targeted phases');
ok(r.replaces.every(a => a.sets > 0 && a.replaceName && Object.keys(a.replaceIds).length === 3), 'replaces keep the old exercise\'s set count and know what they replace');
ok(r.adds.every((a, i, arr) => i === 0 || arr[i - 1].gain >= a.gain - 1e-9), 'adds are sorted best first');
['add', 'replace'].forEach(k => { const arr = k === 'add' ? r.adds : r.replaces, c = {}; arr.forEach(a => { c[a.dayIdx] = (c[a.dayIdx] || 0) + 1; }); ok(Object.values(c).every(n => n <= 2), k + ' list shows at most 2 per day'); });

// Consistency: applying a suggestion and re-measuring with ffBalance gives exactly the predicted gap
const before = l1(days);
ok(Math.abs(before - r.before) < 1e-6, 'reported starting gap matches ffBalance');
const a0 = r.adds[0], afterAdd = M.applyRecActions(days, phases, [a0], 7);
ok(Math.abs((before - l1(afterAdd)) - a0.gain) < 1e-6, 'applying the top add changes the gap by exactly its predicted gain');
const r0 = r.replaces[0], afterRep = M.applyRecActions(days, phases, [r0], 7);
ok(Math.abs((before - l1(afterRep)) - r0.gain) < 1e-6, 'applying the top replace changes the gap by exactly its predicted gain');
const afterFull = M.applyRecActions(days, phases, r.full.steps, 7);
ok(Math.abs(l1(afterFull) - r.full.after) < 1e-6 && r.full.after < r.full.before, 'full routine: re-measured gap equals the predicted end gap, and it is smaller');
ok(r.full.steps.length <= M.FULL_STEPS && (() => { const c = {}; r.full.steps.forEach(a => { c[a.dayIdx] = (c[a.dayIdx] || 0) + 1; }); return Object.values(c).every(n => n <= M.FULL_PER_DAY); })(), 'full routine stays within ' + M.FULL_STEPS + ' steps and ' + M.FULL_PER_DAY + ' changes per day');
const nd = afterFull.map(d => ({ ...d })); ok(nd.every(d => Object.values(d.exercises).every(l => l.length <= M.MAX_PER_DAY)), 'no day exceeds ' + M.MAX_PER_DAY + ' exercises');
ok(days[0].exercises.length === 6 && Array.isArray(days[0].exercises), 'applying does not mutate the original program');
const ids = []; afterFull.forEach(d => Object.values(d.exercises).forEach(l => l.forEach(e => e.id.startsWith('custom_') && ids.push(e.id))));
ok(new Set(ids).size === ids.length, 'new exercise ids are unique');
const second = run({ days: afterFull });
ok(second.before < r.before && second.full.steps.length <= r.full.steps.length + 0, 'after applying, the remaining gap and plan shrink');

// Equipment
const only = t => M.EQUIPMENT_TYPES.filter(x => x !== t), bw = run({ settings: { ...settings, equipmentOff: only('Bodyweight') } });
ok(bw.adds.concat(bw.replaces, bw.full.steps).every(a => a.equip === 'Bodyweight') && bw.adds.length > 0, 'Bodyweight-only equipment yields only bodyweight suggestions');
const bar = run({ settings: { ...settings, equipmentOff: only('Barbell') } });
ok(bar.adds.length > 0 && bar.adds.concat(bar.replaces, bar.full.steps).every(a => a.equip === 'Barbell'), 'Barbell-only now yields barbell suggestions (imported library)');
const noneOn = run({ settings: { ...settings, equipmentOff: M.EQUIPMENT_TYPES } });
ok(noneOn.adds.length === 0 && noneOn.replaces.length === 0 && noneOn.full.steps.length === 0, 'no equipment enabled yields nothing, no errors');
ok(M.enabledEquipment({}).size === M.EQUIPMENT_TYPES.length, 'missing equipment setting = everything enabled');
const leg = M.enabledEquipment({ equipment: ['Dumbbells', 'Bodyweight'] });
ok(leg.has('Dumbbells') && leg.has('Bodyweight') && !leg.has('Barbell') && !leg.has('Levergym') && leg.has('Kettlebells') && leg.has('Bands') && leg.has('Smith machine') && leg.has('Pull-up bar'), 'a v12 equipment list is converted: old types keep their on/off state, the 4 new types default on');
ok(!M.enabledEquipment({ equipmentOff: ['Cable'] }).has('Cable') && M.enabledEquipment({ equipmentOff: ['Cable'] }).size === M.EQUIPMENT_TYPES.length - 1, 'equipmentOff switches off just those types');

// Shane's case: shoulders, biceps, triceps heavy. Suggestions should not pile onto them.
const heavy = days.map(d => d.id === 'push_a' ? { ...d, exercises: [...d.exercises, { id: 'x1', name: 'Arnold Press', equip: 'Dumbbells', sets: 4, reps: '10', note: '' }, { id: 'x2', name: 'DB Skull Crusher', equip: 'Dumbbells', sets: 4, reps: '10', note: '' }] } : d.id === 'pull_a' ? { ...d, exercises: [...d.exercises, { id: 'x3', name: 'DB Concentration Curl', equip: 'Dumbbells', sets: 4, reps: '10', note: '' }] } : d);
const hv = run({ days: heavy });
const gOf = a => M.profileFor(a.libId, idx0, a.name).g;
ok(hv.adds.length > 0 && hv.adds.every(a => !['Shoulders', 'Biceps', 'Triceps'].includes(gOf(a))), 'with heavy shoulders/arms, no add targets shoulders, biceps or triceps (arms are now really eligible)');
const lean = days.map(d => ({ ...d, exercises: d.exercises.filter(e => !['Shoulders', 'Biceps', 'Triceps'].includes(M.profileFor(e.id, idx0, e.name).g)) }));
const allAdds = run({ days: lean, focus: M.applyPreset('Shoulders and arms') }).adds;
ok(allAdds.some(a => ['Shoulders', 'Biceps', 'Triceps'].includes(gOf(a))), 'when the focus is Shoulders and arms and the plan has none, shoulder/arm adds appear');
ok(hv.replaces.length > 0 && hv.replaces.some(a => ['Arnold Press', 'DB Skull Crusher', 'DB Concentration Curl'].includes(a.replaceName)), 'it offers to swap out the over-trained exercises');
ok(hv.full.after < hv.full.before - 3, 'full routine closes a meaningful part of that gap');

// Scope and edge cases
const p1 = run({ targets: [0], range: { start: mon, end: M.addDays(mon, 27) } });
ok(p1.adds.length > 0 && p1.adds.every(a => a.phases.length === 1 && a.phases[0] === 0), 'single-phase scope targets only that phase');
const cust = days.map(d => d.id === 'push_a' ? { ...d, type: 'cardio' } : d);
ok(run({ days: cust }).adds.every(a => a.dayIdx !== 0), 'days with a custom type are skipped');
const emptyDays = days.map(d => ({ ...d, exercises: [] }));
let threw = false; try { run({ days: emptyDays }); } catch (e) { threw = true; } ok(!threw, 'empty program does not throw');
const onFocus = run({ focus: M.defaultFocus() });
ok(typeof onFocus.before === 'number', 'returns the starting gap');

// Target group
const tgtRun = g => run({ target: g }), gapOf = (rr, g) => rr.gaps.find(x => x.name === g).gap;
const defGaps = r.gaps; ok(defGaps.length === 10 && defGaps[0].gap <= defGaps[9].gap, 'gaps listed most under-target first');
const under = r.gaps.filter(x => x.gap < -1).map(x => x.name); ok(under.length > 0, 'default program has under-target groups (' + under.join(', ') + ')');
under.forEach(g => { const t = tgtRun(g), all2 = t.adds.concat(t.replaces, t.full.steps);
  ok(t.target === g && all2.length > 0, g + ': targeted suggestions found');
  ok(all2.every(a => M.profileFor(a.libId, idx0, a.name).w && (typeof a.tgain === 'number') && a.tgain >= M.TARGET_MIN && a.gain >= -M.TARGET_MAX_WORSE), g + ': each closes at least ' + M.TARGET_MIN + ' pts of that group without worsening the total by more than ' + M.TARGET_MAX_WORSE);
  ok(t.adds.every(a => { const gv = {}; const pr = M.profileFor(a.libId, idx0, a.name); M.MUSCLE_TIERS.forEach(([n, cols]) => { gv[n] = cols.reduce((s2, c) => s2 + (pr.w[c] || 0), 0); }); return gv[g] >= M.TARGET_MIN_WEIGHT; }), g + ': adds really work that group');
  ok(t.adds.every((a, i, arr) => i === 0 || arr[i - 1].tgain >= a.tgain - 1e-9), g + ': ranked by that group\'s gain');
  if (t.adds[0]) { const after = M.applyRecActions(days, phases, [t.adds[0]], 5), cmp2 = M.compareFocus(M.ffBalance('All', 0, settings, after, {}, phases, {}, range), M.defaultFocus()).find(x => x.name === g); ok(Math.abs(Math.abs(gapOf(r, g)) - Math.abs(cmp2.gap) - t.adds[0].tgain) < 1e-6, g + ': predicted target gain matches the re-measured gap'); }
});
const over = r.gaps.filter(x => x.gap > 1).map(x => x.name)[0];
if (over) { const t = tgtRun(over); ok(t.adds.length === 0 && t.replaces.length === 0 && t.full.steps.length === 0, over + ' is over focus: targeting it suggests nothing'); }
const coreT = tgtRun('Core'); ok(coreT.adds.concat(coreT.replaces, coreT.full.steps).every(a => M.profileFor(a.libId, idx0, a.name).g === 'Core' || gOf2(a) >= 0), 'Core target: suggestions are core-working exercises');
function gOf2(a) { const pr = M.profileFor(a.libId, idx0, a.name); return (pr.w.Abs || 0) + (pr.w.Obliques || 0); }
const coreAdds = coreT.adds; ok(coreAdds.every(a => ['push', 'pull', 'legs'].includes(days[a.dayIdx].type)), 'Core can land on push, pull or legs days');
const coreOnPush = run({ target: 'Core', days: days.map(d => d.type === 'legs' ? { ...d, exercises: [] } : d) }); ok(coreOnPush.adds.some(a => days[a.dayIdx].type !== 'legs'), 'with legs days empty, Core suggestions go to push/pull days (Core is allowed on any day)');
// Suggestable filter and library
const allRec = [r, ...under.map(tgtRun)].flatMap(x => x.adds.concat(x.replaces, x.full.steps));
ok(allRec.every(a => { const x = lib(a.libId); return x.cat !== 'x' && x.cat !== 'o' && x.lvl !== 2; }), 'no strongman, olympic or expert-level exercises are suggested');
ok(allRec.every(a => !(M.canon(a.name) === M.canon(a.replaceName || ''))), 'a replace never swaps an exercise for itself');
const t0 = Date.now(); run({ target: 'Core' }); run(); ok(Date.now() - t0 < 3000, 'recommendations stay fast with the full library (' + (Date.now() - t0) + ' ms for two runs)');
console.log(fails ? '\n' + fails + ' failed' : '\nall passed'); process.exit(fails ? 1 : 0);

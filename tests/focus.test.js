// Run: node tests/focus.test.js   (focus math, plan range, per-day muscle split)
const esbuild = require('esbuild'), path = require('path'), fs = require('fs'), os = require('os');
const root = path.join(__dirname, '..');
const C = esbuild.buildSync({ stdin: { contents: "export * from './src/constants.js'; export * from './src/utils.js'; export * from './src/muscleWeights.js'; export * from './src/balance.js'; export * from './src/focus.js';", resolveDir: root }, bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'error' });
const mod = { exports: {} }; new Function('module', 'exports', 'require', C.outputFiles[0].text)(mod, mod.exports, require);
const M = mod.exports;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const close = (a, b, eps = 1e-6) => Math.abs(a - b) < eps, sum = o => Object.values(o).reduce((a, v) => a + v, 0);

// Focus math
ok(sum(M.FOCUS_BASE) === 100, 'base split sums to 100');
ok(M.FOCUS_GROUPS.length === 10 && M.FOCUS_GROUPS.every(g => g in M.FOCUS_BASE), 'base split covers the 10 axes');
ok(close(sum(M.focusShares(M.defaultFocus())), 100) && close(M.focusShares(M.defaultFocus()).Back, 18), 'Balanced = base split');
M.FOCUS_PRESETS.filter(p => p.dials).forEach(p => ok(close(sum(M.focusShares(M.applyPreset(p.name))), 100), 'preset ' + p.name + ' sums to 100'));
ok(M.FOCUS_PRESETS.length === 12 && M.FOCUS_PRESETS.every(p => p.desc), '12 presets, each with a description');
ok(M.FOCUS_PRESETS.every(p => !p.dials || Object.keys(p.dials).every(g => M.FOCUS_GROUPS.includes(g))), 'preset dials only name real groups');
const hi = M.focusShares(M.setDial(M.defaultFocus(), 'Glutes', 2)), lo = M.focusShares(M.setDial(M.defaultFocus(), 'Glutes', 0));
ok(hi.Glutes > 8 && lo.Glutes < 8 && close(sum(hi), 100) && close(sum(lo), 100), 'High raises and Low lowers a group, still 100');
ok(close(M.focusShares(M.setDial(M.defaultFocus(), 'Glutes', 2)).Glutes, 8 * 1.6 / (92 + 8 * 1.6) * 100), 'High multiplier is 1.6 then normalized');
ok(M.setDial(M.defaultFocus(), 'Back', 0).preset === 'Custom', 'changing a dial switches to Custom');
ok(M.normalizeFocus(undefined).preset === 'Balanced' && M.normalizeFocus({ preset: 'Nope' }).preset === 'Balanced', 'missing or unknown saved focus falls back to Balanced');
const pp = M.focusShares(M.applyPreset('Push/pull even')); const push = pp.Chest + pp.Shoulders + pp.Triceps, pull = pp.Back + pp.Biceps;
ok(Math.abs(push - pull) < 4, 'Push/pull even keeps push and pull within 4 pts (' + push.toFixed(1) + ' vs ' + pull.toFixed(1) + ')');
ok(Object.entries(M.WITHIN_FOCUS).every(([g, a]) => a.length === M.MUSCLE_TIERS.find(t => t[0] === g)[1].length && close(sum(a), 100)), 'within-group focus rows match taxonomy and sum to 100');

// Plan over the whole program with draft data, and focus comparison
const mon = M.startOfWeek(M.getToday()), settings = { startDate: M.toDateKey(mon), mode: 'program', unit: 'lbs' }, days = M.DEFAULT_PROGRAM_DAYS, phases = M.PHASE_SUMMARIES;
const wk = phases.reduce((a, p) => a + p.weeks, 0);
const whole = M.ffBalance('All', 0, settings, days, {}, phases, {}, { start: mon, end: M.addDays(mon, wk * 7 - 1) });
const one = M.ffBalance('All', 0, settings, days, {}, phases, {}, { start: mon, end: M.addDays(mon, 6) });
ok(close(whole.planTot, one.planTot * wk), 'whole-program plan = one week x ' + wk + ' (default program has the same exercises every phase)');
ok(close(sum(Object.fromEntries(whole.groups.map(g => [g.name, g.planShare]))), 100), 'whole-program plan shares sum to 100');
const cmp = M.compareFocus(whole, M.defaultFocus());
ok(cmp.length === 10 && close(cmp.reduce((a, x) => a + x.gap, 0), 0, 1e-6), 'gaps (plan - focus) net to zero across groups');
// Draft edit shows up: clearing every Push A exercise lowers Chest's plan share.
const draft = days.map(d => d.id === 'push_a' ? { ...d, exercises: [] } : d);
const dd = M.ffBalance('All', 0, settings, draft, {}, phases, {}, { start: mon, end: M.addDays(mon, 6) });
ok(dd.groups.find(g => g.name === 'Chest').planShare < one.groups.find(g => g.name === 'Chest').planShare, 'unsaved draft edits change the plan');
// Plan range does not touch logged history
const sess = { [M.toDateKey(mon)]: { exercises: { flat_bench: [{ weight: '100', reps: '8', done: true }] } } };
ok(M.ffBalance('All', 0, settings, days, {}, phases, {}, { start: mon, end: M.addDays(mon, 6) }).actTot === 0 && M.ffBalance('All', 0, settings, days, {}, phases, sess, { start: mon, end: M.addDays(mon, 6) }).actTot > 0, 'plan-only call ignores sessions unless supplied');
// Within-group comparison
const chest = whole.groups.find(g => g.name === 'Chest'), w = M.compareWithin(chest);
ok(w.length === 3 && close(w.reduce((a, r) => a + r.gap, 0), 0, 1e-6), 'within-group gaps net to zero for Chest');

// Per-day muscles
const push_a = days.find(d => d.id === 'push_a').exercises;
const dm = M.ffDayMuscles(push_a, { flat_bench: 2 }, days, {});
const ch = dm.groups.find(g => g.name === 'Chest');
ok(close(dm.groups.reduce((a, g) => a + g.share, 0), 100), 'day shares sum to 100');
ok(close(ch.planned, 4 * 1 + 3 * 1) && close(ch.done, 2), 'Chest planned = (4 + 3) sets x 1.0, done = 2 flat bench sets');
ok(dm.groups[0].planned >= dm.groups[dm.groups.length - 1].planned && dm.unmapped === 0, 'groups sorted by planned, nothing unmapped');
const cu = M.ffDayMuscles([{ id: 'x1', name: 'Mystery Move', sets: 3 }], {}, days, {});
ok(cu.groups.length === 0 && cu.unmapped === 1, 'unmapped exercise is reported, not guessed');
console.log(fails ? '\n' + fails + ' failed' : '\nall passed'); process.exit(fails ? 1 : 0);

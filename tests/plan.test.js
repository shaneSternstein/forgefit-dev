// Run: node tests/plan.test.js   (setup wizard plan generator: every answer combination gives a sound program)
const esbuild = require('esbuild'), path = require('path');
const C = esbuild.buildSync({ stdin: { contents: "export * from './src/plan.js'; export * from './src/bands.js'; export * from './src/utils.js'; export * from './src/library.js'; export * from './src/recommend.js'; export * from './src/program.js'; export { EQUIPMENT_TYPES } from './src/constants.js'; export { dayPlan } from './src/log.js'; export { ffCardioStats, ffStatsForPeriod } from './src/stats.js'; export { cardioItems, cardioSummary } from './src/utils.js';", resolveDir: path.join(__dirname, '..') }, bundle: true, write: false, format: 'iife', globalName: 'M', platform: 'node', logLevel: 'error' });
const mod = {}; new Function('module', C.outputFiles[0].text + '; module.exports = M;')(mod);
const M = mod.exports;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const list = d => Array.isArray(d.exercises) ? d.exercises : (Object.values(d.exercises || {})[0] || []);
const rg = p => ({ start: M.startOfWeek(M.getToday()), end: M.addDays(M.startOfWeek(M.getToday()), p.phases[0].weeks * 7 - 1) });

ok(M.dayAccepts('full', 'push') && M.dayAccepts('upper', 'pull') && !M.dayAccepts('upper', 'legs') && M.dayAccepts('lower', 'legs') && !M.dayAccepts('lower', 'push') && M.dayAccepts('push', 'any') && !M.dayAccepts('push', 'pull'), 'day types accept the right exercise types');
ok(M.dayAt(1, [{ type: 'push', exercises: [{ id: 'a' }] }, { type: 'rest', exercises: [] }]) === null && M.dayAt(1, [0, { type: 'rest', exercises: [{ id: 'a' }] }]) !== null, 'a rest entry reads as rest unless exercises were added to it');
ok(M.equipmentOffFor('gym').length === 0 && M.equipmentOffFor('body').length === M.EQUIPMENT_TYPES.length - 1 && !M.equipmentOffFor('home').includes('Dumbbells') && M.equipmentOffFor('home').includes('Barbell'), 'equipment sets map to switched-off types');

const co = M.equipmentOffFor('custom', ['Barbell', 'Cable']);
ok(!co.includes('Barbell') && !co.includes('Cable') && !co.includes('Bodyweight') && co.includes('Machine') && co.includes('Dumbbells'), 'custom equipment: ticked types plus bodyweight stay on');
ok(M.limitedEquip('body') && M.limitedEquip('home') && !M.limitedEquip('gym') && !M.limitedEquip('custom', ['Cable']) && M.limitedEquip('custom', ['Dumbbells']), 'small pools are detected');
const cp = M.generatePlan({ days: 3, split: 'fb', equip: 'custom', custom: ['Dumbbells', 'Pull-up bar'], time: 60, goal: 'muscle', focus: 'Balanced', structure: 'phases' });
ok(cp.days.filter(d => d.type !== 'rest').every(d => list(d).length >= 3 && list(d).every(e => ['Dumbbells', 'Bodyweight', 'Pull-up bar'].includes(e.equip))), 'custom plan only uses ticked equipment');
let n = 0, bad = [];
const total = { 3: ['fb', 'ppl3'], 4: ['ul', 'fb4', 'ppla'], 5: ['ulppl', 'bro', 'pplul'], 6: ['ppl', 'ul3', 'arnold', 'bro6', 'hybrid'] };
for (const days of [3, 4, 5, 6]) for (const split of total[days]) for (const equip of ['gym', 'home', 'body']) for (const time of [45, 75]) for (const goal of ['muscle', 'strength']) {
  const a = { days, split, equip, time, goal, focus: 'Balanced', structure: 'phases' }, p = M.generatePlan(a); n++;
  const train = p.days.filter(d => d.type !== 'rest'), cnt = M.EQUIPMENT_TYPES.filter(t => !M.equipmentOffFor(equip).includes(t));
  const names = train.flatMap(d => list(d).map(e => M.canon(e.name)));
  const probs = [];
  if (p.days.length !== 6) probs.push('not six day entries');
  if (train.length !== days) probs.push('training days ' + train.length);
  if (!p.days.every(d => d.type !== 'rest' || list(d).length === 0)) probs.push('rest day has exercises');
  if (train.some(d => list(d).length < 3 || list(d).length > (time === 75 ? 8 : 6) + (equip === 'body' ? 0 : 0) + 1)) probs.push('exercise counts ' + train.map(d => list(d).length));
  if (equip !== 'body' && new Set(names).size !== names.length) probs.push('duplicate exercise');
  if (train.some(d => new Set(list(d).map(e => M.canon(e.name))).size !== list(d).length)) probs.push('duplicate within a day');
  if (train.some(d => list(d).some(e => !cnt.includes(e.equip)))) probs.push('equipment not allowed');
  if (train.some(d => list(d).some(e => !(Number(e.sets) >= 2 && Number(e.sets) <= 6)))) probs.push('sets out of range');
  if (p.phases.length !== 3 || p.settings.mode !== 'program') probs.push('phases');
  if (probs.length) bad.push(JSON.stringify(a) + ' -> ' + probs.join('; '));
}
ok(bad.length === 0, n + ' combinations produce sound programs' + (bad.length ? ': ' + bad.slice(0, 4).join(' | ') : ''));
const g = M.generatePlan({ days: 4, split: 'ul', equip: 'gym', time: 60, goal: 'muscle', focus: 'Balanced', structure: 'phases' });
const rows = M.weeklyRows(g.settings, g.days, {}, g.phases, g.settings.focus, rg(g));
ok(rows && rows.every(r => r.status !== 'Behind'), 'a 4-day full-gym plan leaves no muscle Behind: ' + rows.map(r => r.name.slice(0, 3) + ' ' + r.value).join(', '));
ok(list(g.days[0])[0].name.toLowerCase().includes('bench') && /squat/i.test(list(g.days[1])[0].name) && !/split|lunge|bulgarian/i.test(list(g.days[1])[0].name), 'main lifts come first (bench on upper, a squat on lower)');
const r = M.generatePlan({ days: 3, split: 'fb', equip: 'gym', time: 60, goal: 'strength', focus: 'Balanced', structure: 'routine' });
ok(r.phases.length === 1 && r.settings.mode === 'routine' && list(r.days[0])[0].reps === '4–6', 'routine structure gives one phase; strength goal gives 4–6 reps on main lifts');
const gl = M.generatePlan({ days: 4, split: 'ul', equip: 'gym', time: 60, goal: 'muscle', focus: 'Glute focus', structure: 'phases' });
const rg2 = M.weeklyRows(gl.settings, gl.days, {}, gl.phases, gl.settings.focus, rg(gl)), rg1 = M.weeklyRows(g.settings, g.days, {}, g.phases, g.settings.focus, rg(g));
ok(rg2.find(x => x.name === 'Glutes').aim[0] > rg1.find(x => x.name === 'Glutes').aim[0], 'the chosen focus is stored and raises that muscle’s aim');
const wk = f => { const p = M.generatePlan({ days: 4, split: 'ul', equip: 'gym', time: 60, goal: 'muscle', focus: f, structure: 'phases' }); return Object.fromEntries(M.weeklyRows(p.settings, p.days, {}, p.phases, p.settings.focus, rg(p)).map(r => [r.name, r])); };
const bal = wk('Balanced'), vt = wk('V-taper'), uf = wk('Upper focus'), lf = wk('Lower focus');
ok(vt.Back.value > bal.Back.value + 4 && vt.Shoulders.value > bal.Shoulders.value + 6 && vt.Calves.value < bal.Calves.value && vt.Biceps.value < bal.Biceps.value, 'V-taper: more back and shoulders, fewer biceps and calves than Balanced');
ok(vt.Biceps.status === 'On aim' && vt.Back.status === 'On aim' && vt.Shoulders.status === 'On aim', 'V-taper: back and shoulders reach their aim and biceps is not over');
ok(vt.Calves.status !== 'Above' && vt.Chest.status !== 'Above', 'V-taper: calves and chest are not above their aims');
ok(uf.Chest.value + uf.Back.value + uf.Shoulders.value > bal.Chest.value + bal.Back.value + bal.Shoulders.value && uf.Quads.value <= bal.Quads.value, 'Upper focus shifts sets to the upper body');
ok(lf.Quads.value + lf.Glutes.value > bal.Quads.value + bal.Glutes.value, 'Lower focus shifts sets to the legs');
ok(Object.values(vt).every(r => r.status !== 'Above' || r.gap <= 3) && Object.values(uf).every(r => r.status !== 'Above' || r.gap <= 3) && Object.values(lf).every(r => r.status !== 'Above' || r.gap <= 3), 'no focus leaves a muscle clearly above its aim');
ok(Date.now() && (() => { const t = Date.now(); for (let i = 0; i < 5; i++) M.generatePlan({ days: 6, split: 'ppl', equip: 'gym', time: 75, goal: 'muscle', focus: 'Balanced', structure: 'phases' }); return Date.now() - t < 2000; })(), 'five full plans generate in under 2 seconds');
const cz = M.generatePlan({ days: 4, split: 'ul', equip: 'gym', time: 60, goal: 'muscle', focus: 'Balanced', structure: 'phases', cardio: 2, cardioActs: ['run', 'swim'] });
const cds = cz.days.map((d, i) => [i, d.type, M.resolveCardio(d, 'ph1')]).filter(x => x[2]);
ok(cds.length === 2 && cds.every(x => x[1] === 'rest') && cds[0][2].activity === 'run' && cds[1][2].activity === 'swim' && cz.phases.every(p => M.resolveCardio(cz.days[cds[0][0]], M.phaseKey(p))), '2 cardio sessions land on rest days and rotate run, swim in every phase');
const c6 = M.generatePlan({ days: 6, split: 'ppl', equip: 'gym', time: 60, goal: 'muscle', focus: 'Balanced', structure: 'phases', cardio: 2, cardioActs: ['bike'] });
ok(c6.days.filter(d => M.resolveCardio(d, 'ph1')).length === 2 && c6.days.filter(d => M.resolveCardio(d, 'ph1') && d.type !== 'rest').length === 1 && c6.days.length === 7, 'a 6-day week has Sunday for cardio, then a lifting day');
const c7 = M.generatePlan({ days: 4, split: 'ul', equip: 'gym', time: 60, goal: 'muscle', focus: 'Balanced', structure: 'phases', cardio: 7, cardioActs: ['walk', 'swim'] });
ok(c7.days.length === 7 && c7.days.every(d => M.resolveCardio(d, 'ph1')), 'seven cardio sessions fill every day of the week, Sunday included');
{ const wed = M.addDays(M.startOfWeek(M.getToday()), cds[0][0]), ctx = { settings: cz.settings, days: cz.days, overrides: {}, phases: cz.phases, sessions: {} }, pl = M.dayPlan(wed, ctx);
  ok(pl.day === null && pl.cardio && pl.cardio.activity === cds[0][2].activity, 'the Log reads planned cardio from the rest day it was planned on'); }
ok(M.cardioSummary({ type: 'run', duration: '30', distance: '3', more: [{ type: 'swim', duration: '20' }] }) === 'Run 30 min · 3 + Swim 20 min' && M.cardioItems({ type: 'run', duration: '30' }).length === 1 && M.cardioItems(null).length === 0, 'cardio entries read as one or several activities (old entries still work)');
{ const k = M.toDateKey(M.getToday()), rides = { [k]: { type: 'run', duration: '30', distance: '3', more: [{ type: 'swim', duration: '20', distance: '' }] } }, st = { startDate: M.toDateKey(M.addDays(M.getToday(), -30)), unit: 'lbs' };
  ok(M.ffCardioStats('1M', 'run', rides, st, 0, 'min').total === 30 && M.ffCardioStats('1M', 'swim', rides, st, 0, 'min').total === 20 && M.ffCardioStats('1M', 'run', rides, st, 0, 'dist').total === 3 && M.ffStatsForPeriod('7D', {}, rides, st).mins === 50, 'Progress cardio totals count every activity in a day, in minutes or distance'); }
ok(M.generatePlan({ days: 4, split: 'ul', equip: 'gym', time: 60, goal: 'muscle', focus: 'Balanced', structure: 'phases' }).days.every(d => !M.resolveCardio(d, 'ph1')), 'no cardio unless asked');
{ const b = M.blankPlan({ days: 4, equip: 'home', focus: 'V-taper' }), t = b.days.filter(d => d.type !== 'rest');
  ok(b.days.length === 6 && t.length === 4 && t.every(d => d.exercises.length === 0 && d.type === 'full') && t[0].label === 'Day 1' && b.phases.length === 1 && b.settings.mode === 'routine' && b.settings.focus.preset === 'V-taper' && b.settings.equipmentOff.includes('Barbell'), 'build-my-own gives empty full-body days as a routine, keeping equipment and focus'); }
console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);

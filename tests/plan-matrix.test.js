// Run: node tests/plan-matrix.test.js
// Puts the plan generator through every focus preset × equipment × days × session length × goal (792 plans) and checks the balance.
const esbuild = require('esbuild'), path = require('path');
const C = esbuild.buildSync({ stdin: { contents: "export * from './src/plan.js'; export * from './src/bands.js'; export * from './src/utils.js'; export * from './src/focus.js';", resolveDir: path.join(__dirname, '..') }, bundle: true, write: false, format: 'iife', globalName: 'M', platform: 'node', logLevel: 'error' });
const mod = {}; new Function('module', C.outputFiles[0].text + '; module.exports = M;')(mod); const M = mod.exports;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const sp = { 3: 'fb', 4: 'ul', 5: 'ulppl', 6: 'ppl' }, foci = M.FOCUS_PRESETS.filter(p => p.dials).map(p => p.name);
const run = (focus, equip, days, time, goal) => { const p = M.generatePlan({ days, split: sp[days], equip, time, goal, focus, structure: 'phases' }); const s = M.startOfWeek(M.getToday());
  return Object.fromEntries(M.weeklyRows(p.settings, p.days, {}, p.phases, p.settings.focus, { start: s, end: M.addDays(s, 27) }).map(r => [r.name, r])); };
let n = 0, rich = 0, richBehind = [], worstAbove = { gym: 0, home: 0, body: 0 }, emph = 0, emphOk = 0, de = 0, deOk = 0, coreMissing = 0, behindRich34 = 0, rich34 = 0;
for (const equip of ['gym', 'home', 'body']) for (const days of [3, 4, 5, 6]) for (const time of [45, 60, 75]) for (const goal of ['muscle', 'general']) {
  const bal = run('Balanced', equip, days, time, goal);
  for (const f of foci) { const r = run(f, equip, days, time, goal), dials = M.FOCUS_PRESETS.find(p => p.name === f).dials || {}; n++;
    Object.values(r).forEach(x => { if (x.status === 'Above') worstAbove[equip] = Math.max(worstAbove[equip], x.gap); });
    if (process.env.DBG && equip !== 'body') Object.values(r).forEach(x => { if (x.status === 'Above' && x.gap > 4) console.log('ABOVE', equip, days, time, goal, f, x.name, x.value, x.aim); });
    if (equip !== 'body' && days >= 5 && time >= 60) { rich++; const b = Object.values(r).filter(x => x.status === 'Behind' && x.gap < -1); if (b.length) richBehind.push(equip + ' ' + days + 'd ' + time + ' ' + goal + ' ' + f + ': ' + b.map(x => x.name).join(',')); }
    if (equip !== 'body' && days <= 4) { rich34++; if (Object.values(r).some(x => x.status === 'Behind' && x.gap < -1)) behindRich34++; }
    if (r.Core.value === 0) coreMissing++;
    if (f !== 'Balanced') for (const [g, d] of Object.entries(dials)) { if (d === 2) { emph++; if (r[g].value >= bal[g].value + 1) emphOk++; } if (d === 0) { de++; if (r[g].value <= bal[g].value - 1) deOk++; } }
  } }
ok(n === 792, '792 plans generated');
ok(richBehind.length === 0, 'gym and home plans on 5–6 days of 60+ minutes leave no muscle clearly Behind' + (richBehind.length ? ': ' + richBehind.slice(0, 40).join(' | ') : ''));
ok(worstAbove.gym <= 4 && worstAbove.home <= 4, 'with gym or home equipment no muscle is more than 4 sets above its aim (worst: gym ' + worstAbove.gym + ', home ' + worstAbove.home + ')');
ok(coreMissing === 0, 'every plan trains core');
ok(emphOk / emph >= 0.9, 'emphasized muscles get at least one more set than Balanced in ≥ 90% of cases (' + emphOk + '/' + emph + ')');
ok(deOk / de >= 0.75, 'de-emphasized muscles get at least one fewer set in ≥ 75% of cases (' + deOk + '/' + de + ')');
ok(behindRich34 / rich34 <= 0.25, '3–4 day gym and home plans are Behind somewhere in ≤ 25% of presets (' + behindRich34 + '/' + rich34 + '; the heavy-emphasis presets cannot fit)');
// every split option at each day count, across a spread of focuses
const keys = { 3: ['fb', 'ppl3'], 4: ['ul', 'fb4', 'ppla'], 5: ['ulppl', 'bro', 'pplul'], 6: ['ppl', 'ul3', 'arnold', 'bro6', 'hybrid'] };
let sbad = [];
for (const [d, ks] of Object.entries(keys)) for (const k of ks) for (const f of ['Balanced', 'V-taper', 'Upper focus', 'Lower focus', 'Glute focus']) {
  const p = M.generatePlan({ days: Number(d), split: k, equip: 'gym', time: 60, goal: 'muscle', focus: f, structure: 'phases' }), s0 = M.startOfWeek(M.getToday()), tr = p.days.filter(x => x.type !== 'rest');
  const rr = M.weeklyRows(p.settings, p.days, {}, p.phases, p.settings.focus, { start: s0, end: M.addDays(s0, 27) });
  if (tr.length !== Number(d) || tr.some(x => x.exercises.length < 3)) sbad.push(k + ' ' + f + ' days');
  if (rr.some(x => x.status === 'Above' && x.gap > 6)) sbad.push(k + ' ' + f + ' above ' + rr.filter(x => x.status === 'Above' && x.gap > 6).map(x => x.name + ' ' + x.gap)); // a split with a day for a muscle you de-emphasized (arms day, Lower focus) cannot avoid some excess
  if (Number(d) >= 5 && f === 'Balanced' && rr.some(x => x.status === 'Behind' && x.gap < -1)) sbad.push(k + ' balanced behind ' + rr.filter(x => x.status === 'Behind').map(x => x.name));
}
ok(sbad.length === 0, 'all 13 split options build sound plans across five focuses' + (sbad.length ? ': ' + sbad.slice(0, 5).join(' | ') : ''));
{ const p = M.generatePlan({ days: 6, split: 'ppl', equip: 'gym', time: 75, goal: 'muscle', focus: 'V-taper', structure: 'phases' }), s0 = M.startOfWeek(M.getToday());
  const rr = Object.fromEntries(M.weeklyRows(p.settings, p.days, {}, p.phases, p.settings.focus, { start: s0, end: M.addDays(s0, 27) }).map(x => [x.name, x]));
  ok(rr.Back.value >= 37 && rr.Shoulders.value >= 37 && rr.Back.status !== 'Above' && rr.Shoulders.status !== 'Above', 'V-taper on 6 days of 75 minutes reaches the top of the back and shoulders aim (' + rr.Back.value + ' back, ' + rr.Shoulders.value + ' shoulders, aim ' + rr.Back.aim.join('–') + ')'); }
console.log('bodyweight worst Above gap: ' + worstAbove.body);
console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);

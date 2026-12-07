// Run: node tests/backup.test.js   (backup file: collect, parse, restore; CSV and text exports; weekly due rule)
const esbuild = require('esbuild'), path = require('path');
const mem = {}; globalThis.localStorage = { get length() { return Object.keys(mem).length; }, key: i => Object.keys(mem)[i] ?? null, getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
globalThis.location = { search: '', hash: '' };
const C = esbuild.buildSync({ stdin: { contents: "export * from './src/backup.js'; export { generatePlan } from './src/plan.js';", resolveDir: path.join(__dirname, '..') }, bundle: true, write: false, format: 'iife', globalName: 'M', platform: 'node', logLevel: 'error' });
const mod = {}; new Function('module', C.outputFiles[0].text + '; module.exports = M;')(mod); const M = mod.exports;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const P = 'forgefit:';
mem[P + 'settings:user'] = JSON.stringify({ name: 'Shane', unit: 'lbs', startDate: '2026-01-05' });
mem[P + 'data:sessions'] = JSON.stringify({ '2026-12-01': { label: 'Upper A', list: [{ id: 'bp', name: 'Bench, "flat"' }], exercises: { bp: [{ weight: '100', reps: '8', done: true }, { weight: '45', reps: '10', done: true, warm: true }] }, finished: true } });
mem[P + 'data:rides'] = JSON.stringify({ '2026-12-02': { type: 'run', duration: '30', distance: '3.1', more: [{ type: 'swim', duration: '20', distance: '' }] } });
mem[P + 'program:saved'] = JSON.stringify([{ id: 's1', name: 'Cut plan', starred: true, days: [], phases: [] }]);
mem[P + 'backup:meta'] = JSON.stringify({ lastFileBackup: '2026-12-01T00:00:00Z' });

const b = M.collect();
ok(b.app === 'forgefit' && b.format === 1 && Object.keys(b.data).length === 4 && !('backup:meta' in b.data), 'collect gathers every app key and leaves the backup bookkeeping out');
const info = M.describe(b);
ok(info.workouts === 1 && info.cardio === 1 && info.saved === 1 && info.name === 'Shane', 'describe counts workouts, cardio, saved programs');
const text = JSON.stringify(b), r = M.parseBackup(text);
ok(r.ok && r.info.workouts === 1 && Object.keys(r.backup.data).length === 4, 'a backup file reads back');
ok(!M.parseBackup('not json').ok && !M.parseBackup('{"app":"other","data":{}}').ok && !M.parseBackup(JSON.stringify({ ...b, format: 99 })).ok && !M.parseBackup(JSON.stringify({ ...b, data: { 'data:sessions': '{bad' } })).ok && !M.parseBackup(JSON.stringify({ ...b, data: {} })).ok, 'garbage, other apps, newer formats, damaged values and empty files are refused');
ok(M.parseBackup(JSON.stringify({ ...b, data: { ...b.data, 'backup:meta': '{}', 'bad key!': '1' } })).info.keys === 4, 'bookkeeping keys and odd key names in a file are ignored');
// restore: replaces everything, keeps the bookkeeping
mem[P + 'data:stale'] = '1'; mem[P + 'data:sessions'] = '{}';
(async()=>{await M.restore(r.backup, 'import');
ok(JSON.parse(mem[P + 'data:sessions'])['2026-12-01'].label === 'Upper A' && !(P + 'data:stale' in mem) && JSON.parse(mem[P + 'backup:meta']).lastRestore, 'restore replaces everything, drops stale keys, keeps the backup bookkeeping');
// CSV
const sc = M.sessionsCsv(JSON.parse(mem[P + 'data:sessions']), 'lbs').trim().split('\r\n');
ok(sc.length === 3 && sc[0].startsWith('Date,Workout,Exercise') && sc[1].includes('"Bench, ""flat"""') && sc[2].includes('Warm-up'), 'sessions CSV: one row per set, quoting, warm-ups marked');
const cc = M.cardioCsv(JSON.parse(mem[P + 'data:rides']), 'lbs').trim().split('\r\n');
ok(cc.length === 3 && cc[1].includes('Run,30,3.1') && cc[2].includes('Swim,20'), 'cardio CSV lists every activity of a day');
// program exports
const plan = M.generatePlan({ days: 4, split: 'ul', equip: 'gym', time: 60, goal: 'muscle', focus: 'V-taper', structure: 'phases', cardio: 2, cardioActs: ['run'] });
const pt = M.programText({ title: 'Current program', days: plan.days, phases: plan.phases, settings: plan.settings });
ok(pt.includes('Focus: V-taper') && pt.includes('== Foundation') && pt.includes('Monday: Upper A') && /1\. .+ — \d × /.test(pt) && pt.includes('Cardio: Run') && pt.includes('Wednesday: Rest'), 'program text: focus, phases, days, exercises with sets and reps, cardio, rest');
const pc = M.programCsv({ days: plan.days, phases: plan.phases }).trim().split('\r\n');
ok(pc[0].startsWith('Phase,Weekday') && pc.length > 40 && pc.some(l => l.includes('Cardio: Run')), 'program CSV: a row per exercise per phase, with cardio');
const rt = M.programText({ title: 'Routine', days: M.generatePlan({ days: 3, split: 'fb', equip: 'gym', time: 45, goal: 'muscle', focus: 'Balanced', structure: 'routine' }).days, phases: [{ id: 1, name: 'Routine' }], settings: { focus: { preset: 'Balanced' } } });
ok(rt.includes('weekly routine') && !rt.includes('=='), 'a routine exports without phase headings');
// due rule
const iso = d => new Date(Date.now() - d * 864e5).toISOString();
ok(M.backupDue({}) && !M.backupDue({ lastFileBackup: iso(3) }) && M.backupDue({ lastFileBackup: iso(8) }) && !M.backupDue({ lastFileBackup: iso(30), skipUntil: '2999-01-01' }), 'a backup is due when none exists or the last is 7+ days old, unless skipped');
ok(M.slug('Cut plan #2!') === 'cut-plan-2', 'file names from program names are safe');
console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);})();

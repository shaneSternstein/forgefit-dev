// Test runner that prints only failures and one summary line (cheap to read).
//   node tools/test.js            quick: all unit tests + browser tests for the files that differ from ../forgefit-dev
//   node tools/test.js --full     everything (use before syncing to dev and before any live push)
//   node tools/test.js body log   quick, for named areas (see AREAS)
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const root = path.join(__dirname, '..'), T = path.join(root, 'tests'), JOBS = 4;
// area -> browser tests; a changed file maps to an area by the first matching pattern. Unmapped changes run the full suite.
const AREAS = {
  body: ['body.e2e.py'], stretch: ['stretch.e2e.py'], log: ['log.e2e.py', 'bodytarget.e2e.py'], whatsnew: ['stretch.e2e.py'],
  muscles: ['muscles.e2e.py'].concat(require('fs').existsSync(path.join(T, 'balance.e2e.py')) ? ['balance.e2e.py'] : []), progress: ['progress.e2e.py', 'chart.e2e.py'], program: ['program.e2e.py', 'editor.e2e.py', 'program-focus.e2e.py'], settings: ['stretch.e2e.py', 'backup.e2e.py'],
};
const RULES = [[/ExerciseEditor|balance|muscleWeights|bands/i, 'muscles'], [/body/i, 'body'], [/stretch/i, 'stretch'], [/release|WhatsNew/i, 'whatsnew'], [/LogScreen|components\/log\/|\/log\.js$|ghost|SetRow/i, 'log'], [/Progress|Consistency|Balance|stats|chart/i, 'progress'], [/Program|Editor|plan|schedule/i, 'program'], [/Settings/i, 'settings']];
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
function changed() {
  const dev = path.join(root, '..', 'forgefit-dev'), out = [];
  for (const f of walk(path.join(root, 'src'))) { const rel = path.relative(root, f), o = path.join(dev, rel); if (!fs.existsSync(o) || !fs.readFileSync(o).equals(fs.readFileSync(f))) out.push(rel); }
  return out;
}
const args = process.argv.slice(2), full = args.includes('--full');
const all = fs.readdirSync(T), units = all.filter(f => f.endsWith('.test.js')), e2e = all.filter(f => f.endsWith('.e2e.py'));
let run = units.slice(), why = '';
if (full) { run = run.concat(e2e); why = 'full'; }
else {
  let areas = args.filter(a => AREAS[a]), files = [];
  if (!areas.length) {
    files = changed(); if (!files.length) { console.log('No src changes against forgefit-dev: units only.'); }
    const hit = new Set(); let unknown = false;
    files.forEach(f => { const r = RULES.find(([re]) => re.test(f)); if (r) hit.add(r[1]); else unknown = true; });
    if (unknown) { run = run.concat(e2e); why = 'unmapped change -> full (' + files.filter(f => !RULES.some(([re]) => re.test(f))).join(', ') + ')'; }
    else areas = [...hit];
  }
  if (!why) { const set = new Set(areas.flatMap(a => AREAS[a])); run = run.concat([...set]); why = 'quick: ' + (areas.join(', ') || 'units only'); }
}
const jobs = run.map(f => ({ f, cmd: f.endsWith('.js') ? ['node', [path.join(T, f)]] : ['python3', [path.join(T, f)]] }));
let i = 0, bad = 0; const t0 = Date.now();
const worker = async () => { while (i < jobs.length) { const j = jobs[i++]; await new Promise(res => {
  const p = spawn(j.cmd[0], j.cmd[1], { cwd: root }); let buf = ''; p.stdout.on('data', d => buf += d); p.stderr.on('data', d => buf += d);
  p.on('close', code => { const lines = buf.split('\n').filter(l => (/^FAIL/.test(l) && !/^FAILS 0/.test(l)) || /Traceback|Error:/.test(l)); if (code !== 0 || lines.length) { bad++; console.log('✗ ' + j.f + '\n  ' + (lines.slice(0, 6).join('\n  ') || buf.split('\n').slice(-6).join('\n  '))); } res(); }); }); } };
Promise.all(Array.from({ length: JOBS }, worker)).then(() => { console.log((bad ? bad + ' FAILED' : 'ALL PASSED') + ' · ' + jobs.length + ' files · ' + why + ' · ' + Math.round((Date.now() - t0) / 1000) + 's'); process.exit(bad ? 1 : 0); });

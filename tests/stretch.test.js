// Stretch picking and the player timeline. Run: node tests/stretch.test.js
const esbuild = require('esbuild'), path = require('path'), os = require('os');
const out = path.join(os.tmpdir(), 'stretch-bundle.cjs');
esbuild.buildSync({ entryPoints: [path.join(__dirname, '../src/stretches.js')], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'silent' });
const M = require(out), L = require(out).stretchById; let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
const cfg = M.stretchCfg({}), names = a => a.map(x => x.n);
ok(JSON.stringify(cfg) === JSON.stringify(M.STRETCH_DEFAULTS), 'defaults: on, 30 s, 4 stretches, no foam roller');
ok(M.stretchCfg({ stretch: { count: 6, holdSecs: 45 } }).count === 6 && M.stretchCfg({ stretch: { count: 6 } }).dynSecs === 30, 'settings override one field and keep the rest');
const w = M.pickStretches(['Triceps', 'Chest', 'Shoulders'], 'w', cfg);
ok(w.length === 4 && w.every(x => x.k === 'd'), 'warm-up: four dynamic stretches ' + names(w));
ok(w[0].g.includes('Triceps') && w[1].g.includes('Chest') && w[2].g.includes('Shoulders'), 'warm-up goes down the day\'s muscles in order: ' + names(w));
ok(new Set(w.map(x => x.id)).size === w.length, 'no stretch repeats');
const c = M.pickStretches(['Triceps', 'Chest', 'Shoulders'], 'c', cfg);
ok(c.length === 4 && c.every(x => x.k === 's'), 'cool-down: four static stretches ' + names(c));
ok(!c.some(x => x.k === 'f'), 'no foam roller unless it is on');
ok(c[0].n === 'Triceps Stretch' && c[1].n === 'Elbows Back', 'cool-down picks the easy ones first: ' + names(c));
ok(M.pickStretches(['Quads', 'Back'], 'c', { ...cfg, foam: true }, 12).some(x => x.k === 'f'), 'foam roller moves join the cool-down when it is on');
ok(M.pickStretches([], 'w', cfg).length === 4, 'no muscles: general moves fill in');
ok(M.pickStretches(['Chest'], 'w', cfg, 3).length === 3, 'a count is respected');
ok(M.pickStretches(['Calves', 'Quads', 'Glutes', 'Hamstrings', 'Back', 'Core'], 'c', cfg, 6).length === 6, 'six from a leg day');
ok(M.stretchList(['Chest'], 'w', cfg, { swap: { [w[1].id]: 'Torso_Rotation' } }).length === 4, 'list keeps its length with a swap');
const c3 = M.pickStretches(['Triceps', 'Chest', 'Shoulders'], 'c', cfg, 3), sw = M.swapFor(c3[0], 'c', c3.map(x => x.id), cfg);
ok(M.swapFor(c[0], 'c', c.map(x => x.id), cfg) === null, 'swap: none left when every option for that muscle is already used');
ok(sw && sw.id !== c3[0].id && sw.g.some(g => c3[0].g.includes(g)) && !c3.some(x => x.id === sw.id), 'swap: another stretch for the same muscle, not already in the list: ' + (sw && sw.n));
const sl = M.stretchList(['Triceps', 'Chest', 'Shoulders'], 'c', cfg, { swap: { [c[0].id]: sw.id }, add: [c[1].id, 'Cat_Stretch'] });
ok(sl[0].id === sw.id && sl.length === 5 && sl[4].id === 'Cat_Stretch', 'swaps replace in place; additions go on the end and never duplicate');
const tri = M.stretchById('Triceps_Stretch');
ok(tri && tri.side && M.doseText(tri, 'c', cfg) === '30 s each side', 'triceps stretch holds each side: ' + (tri && M.doseText(tri, 'c', cfg)));
const st = M.stepsOf([tri, M.stretchById('Elbows_Back')], 'c', cfg);
ok(st.length === 3 && st[0].side === 'Left' && st[1].side === 'Right' && st[1].idx === 0 && st[2].side === null && st[2].idx === 1, 'steps: left then right for one-sided, one step otherwise');
ok(M.stepsOf([M.stretchById('Windmills')], 'w', { ...cfg, dynSecs: 45 })[0].secs === 45, 'dynamic time follows the setting');
ok(M.stepsOf([tri], 'c', { ...cfg, holdSecs: 60 }).every(s => s.secs === 60), 'hold time is per side');
ok(M.minutesOf(c, 'c', cfg) >= 2, 'minutes estimate: ' + M.minutesOf(c, 'c', cfg));

// slots follow the day's load; a muscle's own stretches come before ones it only shares
const pull = [{ name: 'Back', w: 50 }, { name: 'Biceps', w: 25 }, { name: 'Shoulders', w: 25 }];
ok(JSON.stringify(M.slotsFor(pull, 4).map(g => [g.name, g.n])) === '[["Back",2],["Biceps",1],["Shoulders",1]]', 'pull day: back gets two of four slots');
ok(M.slotsFor([{ name: 'Back', w: 90 }, { name: 'Core', w: 10 }], 4).map(g => g.name).join() === 'Back', 'a tiny share gets no slot');
ok(M.slotsFor([{ name: 'A', w: 60 }, { name: 'B', w: 20 }, { name: 'C', w: 20 }], 3).every(g => g.n >= 1), 'every big muscle keeps at least one slot');
const pw = M.pickStretches(pull, 'w', cfg), pc = M.pickStretches(pull, 'c', cfg);
ok(pw.filter(x => x.g[0] === 'Back').length === 2 && pw[0].g[0] === 'Back', 'pull warm-up: two real back moves, not a shoulder move filling the back slot: ' + names(pw));
ok(pc.filter(x => x.g[0] === 'Back').length === 2, 'pull cool-down: two back stretches: ' + names(pc));
ok(M.pickStretches(pull, 'w', cfg).length === 4 && M.pickStretches([{ name: 'Back', w: 100 }], 'c', cfg, 6).length === 6, 'counts are kept with weights');
// forward and back
const ac = M.stretchById('Arm_Circles'), el = M.stretchById('Elbow_Circles');
ok(M.hasDir(ac) && M.hasDir(el) && !M.hasDir(M.stretchById('Windmills')), 'circles go both ways, other moves do not');
const ds = M.stepsOf([ac], 'w', cfg);
ok(ds.length === 2 && ds[0].side === 'Forward' && ds[1].side === 'Backward' && ds[0].secs === 15 && ds[0].dir, 'circles: 15 s forward then 15 s backward from a 30 s move');
ok(M.stepsOf([ac], 'w', { ...cfg, dynSecs: 20 })[0].secs === 10 && M.doseText(ac, 'w', cfg) === '15 s each way', 'dose text and the 10 s floor');
{ const byName = n => M.candidates('w', cfg).find(x => x.n === n);
  const kc = M.stepsOf([byName('Knee Circles')], 'w', cfg), lr = M.stepsOf([byName('Front Leg Raises')], 'w', cfg), ar = M.stepsOf([byName('Arm Circles')], 'w', cfg);
  ok(kc.length === 4 && kc.map(s => s.side).join() === 'Left · forward,Left · backward,Right · forward,Right · backward' && kc.every(s => s.dir && s.secs === 15), 'one-leg circles: left forward/backward, then right forward/backward');
  ok(lr.length === 2 && lr[0].side === 'Left' && lr[1].side === 'Right' && lr[0].secs === 30, 'one-leg raises: left then right');
  ok(ar.length === 2 && ar[0].side === 'Forward', 'arm circles stay forward/backward only');
  ok(M.doseText(byName('Knee Circles'), 'w', cfg) === '15 s each way, each side' && M.doseText(byName('Side Leg Raises'), 'w', cfg) === '30 s each side', 'dose text for one-leg moves');
  ok(['Ankle Circles', 'Knee Circles', 'Front Leg Raises', 'Rear Leg Raises', 'Side Leg Raises', 'Crossover Reverse Lunge', 'Split Squats'].every(n => byName(n) && M.isOneSided(byName(n))), 'the one-leg warm-ups are all flagged'); }
const lib = require(out); 
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);

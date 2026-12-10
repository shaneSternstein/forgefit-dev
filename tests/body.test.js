// Run: node tests/body.test.js   (bundles the body engine, data and training split with esbuild, then checks the math)
const esbuild = require('esbuild'), path = require('path'), fs = require('fs'), os = require('os');
const out = path.join(os.tmpdir(), 'body.bundle.cjs');
esbuild.buildSync({
  stdin: { contents: "export * from './src/body/engine.js'; export * from './src/body/guide.js'; export * from './src/body/data.js'; export * from './src/body/train.js'; export * from './src/body/path.js'; export { MUSCLE_TIERS } from './src/muscleWeights.js';", resolveDir: path.join(__dirname, '..') },
  bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'error', loader: { '.json': 'json' }
});
const G = require(out);
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
const finite = v => typeof v === 'number' && isFinite(v);

// ---- paths ----
const src = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/body-anatomy-source.json'), 'utf8'));
let paths = 0, roundOk = true, badSeg = 0;
for (const k in src) for (const p of src[k]) for (const arr of [p.l, p.r, p.c]) for (const d of arr) {
  paths++; const a = G.parsePath(d), b = G.parsePath(G.emit(a, (x, y) => [x, y]));
  if (a.length !== b.length) { roundOk = false; continue; }
  const pa = G.pointsOf(a), pb = G.pointsOf(b); if (pa.length !== pb.length || pa.some((q, i) => Math.abs(q[0] - pb[i][0]) > .06 || Math.abs(q[1] - pb[i][1]) > .06)) roundOk = false;
  if (a.some(s => s.slice(1).some(q => Array.isArray(q) && !(finite(q[0]) && finite(q[1]))))) badSeg++;
}
ok(paths > 100, 'checked ' + paths + ' anatomy paths');
ok(roundOk, 'every path survives parse, emit, parse (same segments, points within 0.06)');
ok(badSeg === 0, 'no path parses to a NaN point');
const bodies = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/body/bodies.json'), 'utf8'));
ok(Object.keys(src).every(k => bodies[k] && bodies[k].length === src[k].length), 'bodies.json holds every muscle of every drawing');
ok(['mf', 'mb', 'ff', 'fb'].every(k => bodies[k].some(p => p.s === 'chest' || p.s === 'upper-back')), 'front and back drawings for both figures');

// ---- levels ----
ok(near(G.levelOf('m', 'arm', 14, 70), .5) && near(G.levelOf('m', 'arm', 12, 70), 0) && near(G.levelOf('m', 'arm', 17, 70), 1), 'men arm: 12 lean, 14 medium, 17 muscular at 70 in');
ok(near(G.levelOf('f', 'chest', 29.5, 65), .5) && near(G.levelOf('f', 'chest', 27.5, 65), 0) && near(G.levelOf('f', 'chest', 32.5, 65), 1), 'women under-bust scale: 27.5 lean, 29.5 medium, 32.5 muscular at 65 in');
ok(G.levelOf('m', 'arm', 14, 77) < .5 && G.levelOf('m', 'arm', 14, 63) > .5, 'the same arm is leaner on a taller person and bigger on a shorter one');
ok(G.levelOf('m', 'arm', 99, 70) === 1.3 && G.levelOf('m', 'arm', 1, 70) === -.2, 'wild numbers are clamped');
ok(G.levelOf('m', 'arm', NaN, 70) === .5 && G.levelOf('m', 'bust', 30, 70) === .5 && G.levelOf('m', 'arm', 14, NaN) === .5, 'bad input gives medium, never NaN');

// ---- levels and shares never NaN, in any combination ----
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const sitesFor = sx => G.SITES[sx].map(r => r[0]);
let nanFound = 0, runs = 0;
for (let n = 0; n < 400; n++) {
  const sx = rnd() < .5 ? 'm' : 'f', h = 55 + rnd() * 30, m = {}, m0 = {};
  for (const s of sitesFor(sx)) { if (rnd() < .3) continue; const base = G.SCALE[sx][s] ? G.SCALE[sx][s][1] : 34, v = () => base * (.7 + rnd() * .6); const pair = G.PAIRED.has(s) && rnd() < .5; m0[s] = pair ? [v(), v()] : v(); m[s] = pair ? [v(), v()] : v(); if (rnd() < .2) delete m0[s]; }
  const split = rnd() < .5 ? null : { arm: { biceps: .5, triceps: .4, forearm: .1 }, thigh: { quadriceps: .5, hamstring: .35, adductors: .15 } };
  const lv = G.levels(sx, h, m, m0, split, 1 + Math.floor(rnd() * 4)); runs++;
  const vals = [...Object.values(lv.site), ...Object.values(lv.mus)].flat(); if (vals.some(v => !finite(v))) nanFound++;
  for (const view of ['front', 'back']) { const r = G.deform({ sex: sx, view, lv }); if (r.parts.some(p => /NaN|Infinity/.test(p.d)) || /NaN/.test(r.vb)) nanFound++; }
}
ok(runs === 400 && nanFound === 0, 'levels and deformed figures are finite across 400 random people (partial sites, pairs, shares, exaggerate)');
const ext = { neck: 10, shoulders: 80, chest: 70, waist: 18, hips: 80, arm: [5, 30], thigh: [10, 45], calf: [6, 28] };
const lvx = G.levels('m', 70, ext, ext, null, 4);
ok(['front', 'back'].every(v => !G.deform({ sex: 'm', view: v, lv: lvx }).parts.some(p => /NaN/.test(p.d))), 'extreme (limit) numbers still draw');

// ---- shares and growth ----
const mA = { arm: 12 }, mB = { arm: 15 };
const lvTyp = G.levels('m', 70, mB, mA, null), lvTr = G.levels('m', 70, mB, mA, { arm: { biceps: .3, triceps: .6, forearm: .1 } });
ok(lvTr.mus.triceps > lvTyp.mus.triceps && lvTr.mus.biceps < lvTyp.mus.biceps, 'a triceps-heavy split credits the triceps more and the biceps less');
ok(near(lvTyp.mus.biceps, lvTyp.mus.triceps), 'typical shares credit biceps and triceps equally');
const lvEx = G.levels('m', 70, mB, mA, null, 3);
ok(lvEx.site.arm > lvTyp.site.arm && near(G.levels('m', 70, mA, mA, null, 4).site.arm, G.levelOf('m', 'arm', 12, 70)), 'exaggerate pushes change further but never moves the start');
const lvW = G.levels('m', 70, { waist: 34, hips: 41 }, { waist: 30, hips: 36 }, null);
const gh = G.growthHeat(G.levels('m', 70, { waist: 34, arm: 14 }, { waist: 30, arm: 12 }, null), G.levels('m', 70, { waist: 30, arm: 12 }, { waist: 30, arm: 12 }, null));
ok(gh.abs === undefined && gh.obliques === undefined && gh['lower-back'] === undefined && gh.biceps > 0, 'waist changes the outline only: abs, obliques and lower back never get growth colour');
ok(G.levels('m', 70, {}, {}, null).unmeasured.has('chest') && !G.levels('m', 70, { chest: 40 }, { chest: 40 }, null).unmeasured.has('chest'), 'muscles with no tape site are marked not measured');
ok(G.levels('m', 70, { chest: 40 }, { chest: 40 }, null).unmeasured.has('biceps'), 'a muscle whose site was skipped is marked not measured');
const fl = G.levels('f', 65, { chest: 32, bust: 40 }, { chest: 29, bust: 34 }, null), fl2 = G.levels('f', 65, { chest: 32, bust: 34 }, { chest: 29, bust: 34 }, null);
ok(fl.site.bust === undefined && JSON.stringify(fl.mus) === JSON.stringify(fl2.mus), 'women: bust is recorded only and never drives the figure');
ok(fl.mus.chest > G.levels('f', 65, { chest: 29 }, { chest: 29 }, null).mus.chest, 'women: under-bust drives the chest muscles');
const big = G.levels('f', 65, { arm: 14, shoulders: 45 }, { arm: 9.5, shoulders: 37 }, null);
ok(G.levelOf('f', 'arm', 14, 65) === 1 && big.mus.biceps >= 1, 'a strong woman reaches the muscular end');
ok(G.levelIndex(.19, 1) === 1 && G.levelIndex(.23, 0) === 0 && G.levelIndex(.3, 0) === 1 && G.levelIndex(.5) === 2, 'level words hold steady near a boundary and change once clearly past it');
ok(G.WORDS.length === 5 && G.levelIndex(NaN) === 2, 'five level words; bad level reads Medium');
ok(Object.keys(G.NAMES).every(k => G.SCULPT[k] && G.MSZ !== 0), 'all muscle names have sculpts');
ok(Object.keys(G.SCULPT).length === 17 && Object.keys(G.NAMES).length === 17, '17 drawn muscles each have a name and a sculpt');
ok(bodies.mf.every(p => !G.TAPPABLE.includes(p.s) || G.SCULPT[p.s]), 'every tappable muscle in the drawing is sculpted');

// ---- entries ----
const ce = G.cleanEntries({ '2026-12-01': { neck: 15, arm: { l: 14, r: 14.25 }, thigh: [22, 22.5], calf: 14, bust: 36, chest: 'x', waist: 500, junk: 1 }, 'bad': { neck: 15 }, '2026-12-02': {}, '2026-12-03': { arm: { r: 13 } } });
ok(Object.keys(ce).join() === '2026-12-01,2026-12-03', 'bad dates and empty entries are dropped on load');
ok(ce['2026-12-01'].neck === 15 && ce['2026-12-01'].arm.l === 14 && ce['2026-12-01'].thigh.r === 22.5 && ce['2026-12-01'].calf.l === 14 && ce['2026-12-01'].calf.r === 14, 'pairs accept {l,r}, [l,r] and one number');
ok(ce['2026-12-01'].chest === undefined && ce['2026-12-01'].waist === undefined && ce['2026-12-01'].junk === undefined, 'text, out-of-range and unknown sites are dropped');
ok(ce['2026-12-03'].arm.l === undefined && ce['2026-12-03'].arm.r === 13, 'a single side is kept as that side only');
ok(Object.keys(G.cleanEntries(null)).length === 0 && Object.keys(G.cleanEntries([])).length === 0 && Object.keys(G.cleanEntries('x')).length === 0, 'missing or damaged data reads as no entries (old backups import cleanly)');

// ---- timeline ----
const ent = { '2026-09-01': { chest: 36, arm: { l: 12, r: 12.25 }, waist: 32 }, '2026-10-01': { chest: 37.5, arm: { l: 13, r: 13.75 } }, '2026-11-01': { arm: { l: 13.5 }, neck: 15 } };
const st = G.statesOf(ent);
ok(st.length === 3 && st[1].vals.waist === 32 && st[2].vals.chest === 37.5, 'each date carries forward the last reading of every site');
ok(st[2].vals.arm.l === 13.5 && st[2].vals.arm.r === 13.75, 'each side of a pair carries forward on its own');
const s0 = G.startVals(st);
ok(s0.chest === 36 && s0.neck === 15 && s0.arm.l === 12 && s0.arm.r === 12.25, 'start = the first reading of each site (neck starts when first measured)');
const mt = G.toMeas(st[1].vals);
ok(Array.isArray(mt.arm) && mt.arm[1] === 13.75 && !Array.isArray(G.toMeas(st[0].vals).arm), 'a pair is used only when the sides differ by half an inch or more');
ok(G.toMeas({ bust: 36, arm: { l: 13 } }).bust === undefined && G.toMeas({ arm: { l: 13 } }).arm === 13, 'bust never reaches the figure; one side is used for both');
ok(near(G.measAt(st, 0.5).chest, 36.75) && near(G.measAt(st, 0).chest, 36) && near(G.measAt(st, 99).chest, 37.5) && near(G.measAt(st, -5).chest, 36), 'the timeline blends between dates and clamps at both ends');
ok(Object.keys(G.measAt([], 0)).length === 0 && G.measAt([st[0]], 3).chest === 36, 'empty and single-entry timelines are safe');
const tc = G.topChanges('m', G.statesOf({ '2026-09-01': { chest: 36, neck: 15, arm: { l: 12, r: 12 }, waist: 32 }, '2026-10-01': { chest: 39, neck: 15.1, arm: { l: 13, r: 13 }, waist: 31, thigh: { l: 22, r: 22 } } }));
ok(tc.map(c => c.id).join() === 'chest,waist,arm' && tc[0].d === 3, 'top changes: biggest first, tiny ones skipped, a site measured once is not a change');
const tw = G.topChanges('f', G.statesOf({ '2026-09-01': { bust: 34, chest: 29 }, '2026-10-01': { bust: 40, chest: 29.5 } }));
ok(tw.every(c => c.id !== 'bust'), 'bust is never a top change');
ok(G.topChanges('m', G.statesOf({ '2026-09-01': { chest: 36 } })).length === 0, 'one entry has no changes yet');
ok(G.trendOf('arm', ent).length === 3 && G.trendOf('waist', ent).length === 1 && G.trendOf('neck', ent).length === 1, 'trend points count only the days a site was really measured');

// ---- units ----
ok(G.sysOf({ unit: 'kg' }) === 'cm' && G.sysOf({ unit: 'lbs' }) === 'in' && G.sysOf(null) === 'in', 'units follow the weight unit');
ok(G.fmtDelta(.5, 'in') === '+0.5″' && G.fmtDelta(-1.25, 'in') === '−1.25″' && G.fmtDelta(2, 'in') === '+2″' && G.fmtDelta(0.05, 'in') === '±0″', 'inch changes read +0.5″, −1.25″, +2″, ±0″');
ok(G.fmtDelta(1, 'cm') === '+2.5 cm' && G.fmtDelta(-.4, 'cm') === '−1 cm', 'centimetre changes read +2.5 cm');
ok(G.fromDisp('38', 'cm') === 14.96 && G.toDisp(14.96, 'cm') === 38 && G.fromDisp('14.5', 'in') === 14.5 && G.fromDisp('abc', 'in') === null, 'cm and inches convert both ways');
ok(G.fmtHeight(70, 'in') === '5′ 10″' && G.fmtHeight(70, 'cm') === '178 cm' && G.heightOk(70) && !G.heightOk(20) && !G.heightOk(NaN), 'height reads 5′ 10″ or 178 cm, and silly heights are refused');

// ---- reminder ----
const b = { on: true, remind: true };
ok(G.remindDue({ body: b }, { '2026-11-01': { chest: 40 } }, '2026-11-29') && !G.remindDue({ body: b }, { '2026-11-01': { chest: 40 } }, '2026-11-28'), 'reminder is due after 28 days, not before');
ok(!G.remindDue({ body: { on: false } }, { '2026-10-01': { chest: 40 } }, '2026-12-09') && !G.remindDue({ body: { on: true, remind: false } }, { '2026-10-01': { chest: 40 } }, '2026-12-09') && !G.remindDue({ body: b }, {}, '2026-12-09') && !G.remindDue({}, { '2026-10-01': { chest: 40 } }, '2026-12-09'), 'no reminder when Body is off, reminders are off, or nothing was measured yet');

// ---- training split ----
const col = G.MUSCLE_TIERS.flatMap(t => t[1]);
ok(col.every(c => G.COL_TO_SLUG[c]) && Object.values(G.COL_TO_SLUG).every(s => G.NAMES[s]), 'every muscle-table column maps to a drawn muscle');
const sp = G.splitFromSets({ biceps: 12, triceps: 4, forearm: 0 });
ok(sp.arm && near(sp.arm.biceps + sp.arm.triceps + sp.arm.forearm, 1) && sp.arm.biceps > .45 && sp.arm.triceps < .45, 'training split shifts credit toward the muscle trained more, and sums to 1');
ok(sp.arm.triceps > .2 && sp.arm.forearm > .03, 'blending keeps a floor so one lopsided month cannot zero a muscle');
ok(!G.splitFromSets({ biceps: 1, triceps: 1 }).arm && Object.keys(G.splitFromSets({})).length === 0, 'too few sets: no split, typical shares are used');
ok(!G.splitFromSets({ neck: 50 }).neck && !G.splitFromSets({ gluteal: 50 }).gluteal, 'single-muscle sites need no split');
const wh = G.weekHeat({ chest: 20, biceps: 5, triceps: 0 });
ok(wh.chest === 1 && wh.biceps === .5 && wh.triceps === 0, 'this week colour runs 0 to 1 (10 weighted sets is full)');

// head outline: a real head shape, inside the old egg box, women's narrower
const hm = G.headPath({ sex: 'm', view: 'front' }), hf = G.headPath({ sex: 'f', view: 'front' }), hb = G.headPath({ sex: 'm', view: 'back' }), hbox = G.headFor({ sex: 'm', view: 'front' });
const nums = d => (d.match(/-?\d+(\.\d+)?/g) || []).map(Number);
ok(/^M/.test(hm.d) && /Z$/.test(hm.d) && nums(hm.d).every(finite) && nums(hb.d).every(finite) && hm.d !== hb.d, 'head outline is a closed finite path, different front and back');
ok(hm.ears.length === 2 && hm.ears.every(e => finite(e.cx) && e.rx > 0 && e.ry > 0) && hm.ears[0].cx < hbox.cx && hm.ears[1].cx > hbox.cx, 'two small ears either side of the head');
const xs = d => { const n = nums(d).filter((_, i) => i % 2 === 0); return Math.max(...n) - Math.min(...n); };
ok(xs(hf.d) < xs(hm.d), "the women's head is narrower");
ok(G.heatCol(0) === '#3A3A42' && G.heatCol(1) === 'rgb(255,122,42)' && /^rgb\(/.test(G.heatCol(.5)), 'colour ramp runs graphite to brand orange');

// where-to-measure guide: every site has steps, and a tape line on the real figure for both sexes
for (const sx of ['m', 'f']) {
  const sites = G.SITES[sx].map(s => s[0]);
  const all = sites.map(id => ({ id, t: G.tapeFor(sx, id), txt: G.howText(id, sx) }));
  ok(all.every(a => a.t && a.t.lines.length >= 1 && a.t.lines.every(l => [l.x1, l.x2, l.y].every(finite) && l.x2 > l.x1) && a.t.crop.length === 4 && a.t.crop.every(finite) && a.txt.length >= 1 && a.txt.every(x => x.length > 20)), (sx === 'm' ? "men's" : "women's") + ' guide: every tape site has steps and a tape line');
  const pairs = all.filter(a => G.PAIRED.has(a.id));
  ok(pairs.every(a => a.t.lines.length === 2), 'arm, thigh and calf show a line on each side');
}
ok(G.tapeFor('f', 'chest').lines[0].y > G.tapeFor('f', 'bust').lines[0].y, 'under bust sits below the bust line');
ok(G.howText('chest', 'f')[0] !== G.howText('chest', 'm')[0] && /under the bust/i.test(G.howText('chest', 'f')[0]), "women's chest guide says under the bust");
ok(G.TIPS.length >= 4, 'measuring tips are there');

// arm muscles hang from the shoulder: a wide chest or a narrow waist must not push them sideways
const cx = (r, m) => { const ps = r.parts.filter(x => x.s === m && x.side === 0).flatMap(x => (x.d.match(/-?\d+(\.\d+)?/g) || []).map(Number).filter((_, i) => i % 2 === 0)); return ps.reduce((a, b) => a + b, 0) / ps.length; };
const lvA = (chest, waist) => ({ site: { shoulders: .4, chest, waist, arm: .1 }, mus: { biceps: .1, triceps: .1, forearm: .1, deltoids: .4 } });
const a1 = G.deform({ sex: 'm', view: 'front', lv: lvA(.5, .5) }), a2 = G.deform({ sex: 'm', view: 'front', lv: lvA(1, .0) });
ok(['biceps', 'triceps', 'forearm', 'deltoids'].every(m => Math.abs(cx(a1, m) - cx(a2, m)) < .5), 'chest and waist width do not move the arm muscles sideways');
const a3 = G.deform({ sex: 'm', view: 'front', lv: { site: { shoulders: .9, arm: .1 }, mus: { biceps: .1 } } });
ok(cx(a3, 'biceps') !== cx(a1, 'biceps'), 'shoulder width still moves the whole arm');

console.log(fails ? '\n' + fails + ' FAILED' : '\nall passed'); process.exit(fails ? 1 : 0);

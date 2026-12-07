// Run: node tests/progress.test.js   (v16 Progress logic: best sets, PRs, pace, weekly consistency, milestones, week projection, cardio)
const esbuild = require('esbuild'), path = require('path');
const C = esbuild.buildSync({ stdin: { contents: "export * from './src/progress.js'; export * from './src/utils.js'; export { generatePlan } from './src/plan.js'; export { dayPlan } from './src/log.js'; export { ffStreaks } from './src/stats.js';", resolveDir: path.join(__dirname, '..') }, bundle: true, write: false, format: 'iife', globalName: 'M', platform: 'node', logLevel: 'error' });
const mod = {}; new Function('module', C.outputFiles[0].text + '; module.exports = M;')(mod); const M = mod.exports;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const near = (a, b, t = 0.3) => Math.abs(a - b) <= t;
const K = M.toDateKey, today = M.getToday(), mon = M.startOfWeek(today), off = d => M.addDays(today, d), S = (w, r, x) => ({ weight: String(w), reps: String(r), done: true, ...(x || {}) });

// ---- estimated max and best set
ok(near(M.estMax(135, 8), 171, 0.1) && M.estMax(0, 8) === 0 && near(M.estMax(100, 20), 140, 0.1), 'estimated max: 135 x 8 = 171, bodyweight = 0, reps above 12 count as 12');
let b = M.sessionBest([S(100, 8), S(135, 8), S(200, 5, { warm: true }), S(150, 1, { done: false })]);
ok(b.kind === 'loaded' && b.text === '135 × 8' && near(b.est, 171, 0.1), 'best set ignores warm-ups and unchecked sets');
ok(M.sessionBest([S(145, 5), S(135, 8)]).text === '135 × 8', 'the best set is the one with the highest estimated max (135 x 8 = 171 beats 145 x 5 = 169)');
ok(M.sessionBest([S(45, '', { hold: true }), S(60, '', { hold: true })]).text === '60 s' && M.sessionBest([{ weight: '', reps: '15', done: true }, { weight: '', reps: '20', done: true }]).text === '20 reps' && M.sessionBest([S(100, 8, { warm: true })]) === null, 'holds give seconds, bodyweight gives reps, warm-ups only give nothing');

// ---- PRs (first time is a baseline)
const day = n => K(off(n)), ses = (n, sets) => [day(n), { exercises: { bp: sets } }];
const sessions = Object.fromEntries([ses(-20, [S(100, 8)]), ses(-14, [S(100, 10)]), ses(-10, [S(200, 5, { warm: true }), S(95, 8)]), ses(-6, [S(105, 6)])]);
let prs = M.prsFor(sessions, 'bp'); ok(prs.length === 1 && prs[0].date === day(-14), 'PRs: first session is the baseline, 100 x 10 beats it, a heavy warm-up and a lighter set do not');
const list = [{ id: 'bp', name: 'Bench' }];
let fp = M.findPRs(list, { bp: [S(110, 8)] }, sessions, day(0)); ok(fp.length === 1 && fp[0].text === '110 × 8' && near(fp[0].prev, 133.3, 0.1), 'the recap PR shows the actual set (110 × 8)');
ok(M.findPRs(list, { bp: [S(100, 8)] }, sessions, day(0)).length === 0 && M.findPRs([{ id: 'new', name: 'New' }], { new: [S(50, 10)] }, sessions, day(0)).length === 0, 'no PR when it does not beat the best; a first-ever exercise is not a PR');
ok(M.findPRs([{ id: 'pl', name: 'Plank' }], { pl: [S(60, '', { hold: true })] }, { [day(-3)]: { exercises: { pl: [S(45, '', { hold: true })] } } }, day(0))[0].timed === true, 'a longer hold is a PR');

// ---- pace
const wk = Object.fromEntries([-35, -28, -21, -14, -7, 0].map((d, i) => ses(d, [S(100 + 5 * i, 8)])));
let hist = M.exerciseHistory(wk, 'bp'), pace = M.paceOf(hist, day(0));
ok(pace.enough && near(pace.perMonth, 27.5, 0.6) && near(pace.current, 158.3, 0.2), 'pace: +5 lb a week is about +27.5 estimated lb a month');
ok(!M.paceOf(hist.slice(-3), day(0)).enough && M.paceOf(hist.slice(-3), day(0)).need === 1, 'under 4 sessions: no pace, says how many are missing');
ok(!M.paceOf(M.exerciseHistory(Object.fromEntries([-9, -6, -3, 0].map((d, i) => ses(d, [S(100 + i, 8)]))), 'bp'), day(0)).enough, '4 sessions inside 3 weeks: no pace yet');
let eta = M.targetEta(pace, pace.current, 200); ok(eta && near(eta.mid, (200 - pace.current) / pace.perMonth, 0.05) && M.targetEta(pace, 200, 150) === null, 'target ETA from the pace; none when already past it');
ok(M.targetEta({ enough: true, perMonth: 0, lo: 0, hi: 0 }, 150, 200).none === true, 'a flat pace gives no ETA');
const flat = Object.fromEntries([-70, -60, -30, -21, -14].map((d, i) => ses(d, [S(i < 2 ? 130 : 120, 8)])));
ok(M.stalled(M.exerciseHistory(flat, 'bp'), day(0)) === true && M.stalled(hist, day(0)) === false, 'stalled: 3+ recent sessions with no new best; a rising lift is not stalled');

// ---- weekly consistency on a generated program
const plan = M.generatePlan({ days: 4, split: 'ul', equip: 'gym', time: 60, goal: 'muscle', focus: 'Balanced', structure: 'routine' });
const start = M.addDays(mon, -119), settings = { ...plan.settings, startDate: K(start), unit: 'lbs' };
const ctxOf = (sess, st) => ({ settings: st || settings, days: plan.days, overrides: {}, phases: plan.phases, sessions: sess, rides: {} });
function weekSessions(weeksBack, n) { // log the first n planned days of that week
  const out = {}; let c = 0; for (let i = 0; i < 7 && c < n; i++) { const d = M.addDays(M.addDays(mon, -7 * weeksBack), i), p = M.dayPlan(d, ctxOf({})); if (p.day && p.exercises.length) { out[K(d)] = { label: p.day.label, type: p.day.type, exercises: Object.fromEntries(p.exercises.map(x => [x.id, [S(100, 8)]])) }; c++; } }
  return out;
}
const build = plan4 => { let s = {}; plan4.forEach(([w, n]) => { s = { ...s, ...weekSessions(w, n) }; }); return s; };
const weeksOf = (from, to, n) => { const a = []; for (let w = from; w >= to; w--) a.push([w, n]); return a; };
let sA = build([...weeksOf(17, 2, 4), [1, 2]]), cA = M.consistency(ctxOf(sA));
ok(cA.thisWeek.planned === 4 && M.requiredFor(4) === 3 && M.requiredFor(3) === 2 && M.requiredFor(5) === 4 && M.requiredFor(2) === 2 && M.requiredFor(1) === 1 && M.requiredFor(0) === 0, 'a week needs 75% of its planned sessions (3 of 4, 2 of 3, 4 of 5)');
ok(cA.best === 16 && cA.prevStreak === 0 && cA.weekStreak === (cA.thisWeek.counted ? 1 : 0), 'a week with 2 of 4 breaks the streak; best was 16 weeks; this week counts only once it reaches 3 of 4');
let sB = build([...weeksOf(17, 2, 4), [1, 3]]), cB = M.consistency(ctxOf(sB));
ok(cB.prevStreak === 17 && cB.weekStreak === 17 + (cB.thisWeek.counted ? 1 : 0) && cB.pills.length === 16 && cB.pills[14] === 'counted', 'a week with 3 of 4 counts (lighter square) and the streak continues');
ok(cB.pills[13] === 'full' && cB.ofLast === 15 && cB.countedLast === 15, 'full weeks show as full; counted of the last 15 weeks');
const monM1 = K(M.addDays(mon, -7)), sunM1 = K(M.addDays(mon, -1)), sC = build([...weeksOf(17, 2, 4)]);
let cC = M.consistency(ctxOf(sC, { ...settings, pause: { from: monM1, to: sunM1 } }));
ok(cC.prevStreak === 16 && cC.pills[14] === 'pause', 'a paused week with no workouts is skipped: the streak carries over and the week shows as paused');
let cD = M.consistency(ctxOf(sC)); ok(cD.prevStreak === 0 && cD.pills[14] === 'miss', 'the same week without a pause is a miss');
const sD = { ...sC, ...weekSessions(0, 4) }, ds = M.ffStreaks({ ...settings, pause: { from: monM1, to: sunM1 } }, plan.days, {}, sD, {}, plan.phases).dayStreak, ds0 = M.ffStreaks(settings, plan.days, {}, sD, {}, plan.phases).dayStreak;
ok(ds > ds0, 'a pause keeps the day streak alive too (' + ds0 + ' without, ' + ds + ' with)');
ok(['none', 'on', 'risk', 'counted', 'full', 'lost'].includes(cA.state), 'this week has a state: ' + cA.state);
// state logic with a synthetic week
const wi = M.weekInfo(mon, ctxOf({}));
ok(wi.days.length === 7 && wi.planned === 4 && wi.done === 0, 'week info: 7 days, 4 planned, 0 done with nothing logged');

// ---- last week card
const lw = M.lastWeek(ctxOf(sA)), v1 = M.weekVolume(sA, M.addDays(mon, -7)), v2 = M.weekVolume(sA, M.addDays(mon, -14));
ok(lw && lw.planned === 4 && lw.done === 2 && lw.missed === 2 && !lw.met && lw.monday === K(M.addDays(mon, -7)) && lw.sunday === K(M.addDays(mon, -1)), 'last week: 2 of 4 planned, 2 missed, Monday to Sunday');
ok(lw.volume === v1.volume && v1.volume > 0 && v2.volume > v1.volume && lw.volDelta === Math.round((v1.volume - v2.volume) / v2.volume * 100) && lw.volDelta < 0, 'last week volume is weight x reps of work sets, with the % change against the week before');
ok(lw.rows.length === 4 && lw.rows.filter(r => r.state === 'missed').length === 2 && lw.rows.filter(r => r.state === 'done').every(r => r.volume > 0 && r.exercises > 0), 'rows: done days carry volume and exercise count, missed days are listed');
ok(M.lastWeek(ctxOf({})) == null || M.lastWeek(ctxOf({})).done === 0, 'nothing logged and nothing done: no volume');
const sM = build(weeksOf(17, 1, 4)), lwM = M.lastWeek(ctxOf(sM));
ok(lwM.met && lwM.missed === 0 && lwM.volDelta === 0, 'a full week meets the plan, flat volume reads 0%');
ok(M.lastWeek({ ...ctxOf({}), settings: { ...settings, startDate: K(mon) } }) === null, 'before the first finished week there is no card');
const warm = { [K(M.addDays(mon, -7))]: { exercises: { x: [S(100, 10, { warm: true }), S(100, 5), S(50, 10, { done: false }), S(0, 10), S(45, '', { hold: true })] } } };
ok(M.weekVolume(warm, M.addDays(mon, -7)).volume === 500, 'volume ignores warm-ups, unchecked sets, bodyweight and holds');

// ---- milestones
const cm = M.milestones(ctxOf(sA), cA), nWork = Object.keys(sA).length;
ok(cm.workouts === nWork && cm.next.target === 50 || cm.next.target === 100 || nWork < 1, 'next workout milestone is on the ladder (' + cm.next.target + ' after ' + nWork + ')');
const perLift = Object.values(sA).reduce((t, ss) => t + Object.values(ss.exercises).reduce((a, arr) => a + arr.reduce((x) => x + 100 * 8, 0), 0), 0);
ok(cm.lifted === Math.round(perLift) && cm.rows.length === 4 && cm.reached.some(r => r.label === '10th workout') && cm.reached.some(r => r.label === 'First workout'), 'total lifted adds weight x reps over working sets; reached list has the ladder steps');
ok(cm.reached.some(r => r.label === '4-week streak') && cm.reached.some(r => r.label === '8-week streak') && cm.reached.some(r => r.label === '12-week streak'), 'streak milestones are found by replaying the weeks');
ok(cm.rows[0].eta === null || cm.rows[0].eta >= 1, 'eta in weeks to the next workout milestone');

// ---- projected week
const wp = M.weekProjection(ctxOf({}));
ok(wp.rows.length === 10 && wp.rows.every(r => Math.abs(r.total - (r.done + r.plan)) < 0.11 && r.status === (r.short ? 'short' : r.above ? 'above' : 'on')), 'projected week: ten groups, done + planned = total, status from the aim');
const full = M.weekProjection(ctxOf(weekSessions(0, 4)));
ok(full.rows.reduce((a, r) => a + r.done, 0) >= 0, 'projection runs with this week logged');

// ---- cardio
const rides = { [day(-1)]: { type: 'run', duration: '30', distance: '3', more: [{ type: 'swim', duration: '20', distance: '' }] }, [day(-8)]: { type: 'bike', duration: '45', distance: '12' }, [day(-15)]: { type: 'run', duration: '25', distance: '2.5' } };
const cw = M.cardioWeeks(rides, 'All', 8), cr = M.cardioWeeks(rides, 'Run', 8);
ok(cw.length === 8 && cw.reduce((a, w) => a + w.min, 0) === 120 && cr.reduce((a, w) => a + w.min, 0) === 55 && M.catOf('Peloton') === 'Bike' && M.catOf('Outdoor run') === 'Run', 'cardio weeks sum minutes per week and per activity');
ok(M.cardioCats(rides).join() === 'Run,Swim,Bike' || M.cardioCats(rides)[0] === 'Run', 'activity picker lists what you actually logged, most used first');
const ct = M.cardioTotals(rides, 'All', 90); ok(ct.workouts === 4 && ct.min === 120 && near(ct.dist, 17.5, 0.01) && ct.by.Run.n === 2, 'totals count every activity (4), by-activity breakdown');
const cp = M.cardioProjection({ ...ctxOf({}), rides }, 'All'); ok(cp.target === 150 && M.cardioProjection({ ...ctxOf({}, { ...settings, cardioTarget: 0 }), rides }, 'All').target === 0 && cp.projected >= cp.so, 'cardio target defaults to 150 minutes, 0 turns it off; projection is never below minutes so far');
console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);

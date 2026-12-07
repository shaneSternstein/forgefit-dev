// Run: node tests/saved.test.js   (saved programs: snapshots, favorites, keeping the latest 10, loading)
const esbuild = require('esbuild'), path = require('path'), os = require('os');
const out = path.join(os.tmpdir(), 'saved.bundle.cjs');
esbuild.buildSync({ entryPoints: [path.join(__dirname, '../src/saved.js')], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'error' });
const S = require(out);
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const days = n => [{ label: 'Push', exercises: [{ id: 'a', name: 'X' + n, sets: 3 }] }, { label: 'Pull', exercises: [] }];
const cur = (n, o) => ({ days: days(n), phases: [{ id: 1, name: 'P1', weeks: 4 }], overrides: o || {}, settings: { focus: { preset: 'Balanced', dials: {} } } });
const sn = (n, t, extra) => S.makeSnap(cur(n), { now: t, reason: 'r' + n, ...extra });

const a = sn(1, 1000);
ok(a.id && a.created === 1000 && a.days[0].exercises[0].name === 'X1' && a.focus.preset === 'Balanced' && a.starred === false, 'a snapshot holds days, phases, overrides, focus and aims');
const c = cur(1); const s2 = S.makeSnap(c, { now: 1 }); c.days[0].exercises[0].name = 'changed'; ok(s2.days[0].exercises[0].name === 'X1', 'a snapshot is a copy, not a reference');
ok(S.sameContent(sn(1, 1), sn(1, 2)) && !S.sameContent(sn(1, 1), sn(2, 2)), 'sameContent compares the program, not the id or time');
let l = S.addAuto([], a); ok(l.length === 1, 'first automatic copy is kept');
ok(S.addAuto(l, sn(1, 2000)).length === 1, 'an identical program is not copied again');
l = S.addAuto(l, sn(2, 3000)); ok(l.length === 2 && l[0].reason === 'r2', 'newest copy goes first');
let m = []; for (let i = 1; i <= 14; i++) m = S.addAuto(m, sn(i, i * 1000)); ok(m.length === 10 && m[0].reason === 'r14' && m[9].reason === 'r5', 'only the latest 10 automatic copies are kept');
let f = S.addFavorite(m, sn(99, 99000), '  Cut  '); ok(f[0].starred && f[0].name === 'Cut' && f.length === 11, 'a favorite is added with a trimmed name');
let g = f; for (let i = 20; i <= 40; i++) g = S.addAuto(g, sn(i, i * 1000)); ok(g.filter(x => x.starred).length === 1 && g.filter(x => !x.starred).length === 10, 'favorites never count toward the 10 and are never dropped');
ok(S.addFavorite([], sn(1, 1), '')[0].name === 'My program', 'an empty name gets a default');
const st = S.starExisting(m, m[3].id, 'Bulk'); ok(st[3].starred && st[3].name === 'Bulk' && st.length === m.length, 'an automatic copy can be saved as a favorite');
ok(S.renameSnap(f, f[0].id, 'Lean')[0].name === 'Lean' && S.renameSnap(f, f[0].id, '   ')[0].name === 'Cut', 'rename works; a blank name is ignored');
ok(S.removeSnap(f, f[0].id).length === f.length - 1, 'delete removes one');

// loading: past overrides stay, future ones come from the snapshot
const snap = S.makeSnap(cur(5, { '2026-12-01': { label: 'old snap' }, '2026-12-10': { label: 'snap future' } }), { now: 5 });
const r = S.loadResult(snap, { overrides: { '2026-11-20': { label: 'past mine' }, '2026-12-08': { label: 'future mine' } } }, '2026-12-05');
ok(r.overrides['2026-11-20'] && !r.overrides['2026-12-01'] && r.overrides['2026-12-10'] && !r.overrides['2026-12-08'], 'loading keeps past overrides and takes future ones from the snapshot');
ok(r.days[0].exercises[0].name === 'X5' && r.phases.length === 1 && r.focus.preset === 'Balanced', 'loading returns the snapshot days, phases and focus');
ok(/training day · 1 phase · Balanced/.test(S.summary(snap)), 'summary: ' + S.summary(snap));
console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);

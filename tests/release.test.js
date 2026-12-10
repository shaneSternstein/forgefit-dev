// Release notes: version compare, and which releases a person has not seen. Run: node tests/release.test.js
const esbuild = require('esbuild'), path = require('path'), os = require('os');
const out = path.join(os.tmpdir(), 'release-bundle.cjs');
esbuild.buildSync({ entryPoints: [path.join(__dirname, '../src/release.js')], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'silent' });
const R = require(out); let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
ok(R.newer('19.1', '19.0') && R.newer('20.0', '19.9') && R.newer('19.10', '19.9') && !R.newer('19.0', '19.0') && !R.newer('18.0', '19.0'), 'version compare is numeric');
ok(R.RELEASES.length > 0 && R.APP_VERSION === R.RELEASES[0].version, 'APP_VERSION is the newest release');
ok(R.RELEASES.every(r => r.version && r.date && r.title && r.items.length >= 1 && r.items.length <= 6 && r.items.every(i => i.h && i.t)), 'every release has a title and 1 to 6 items with a heading and text');
ok(R.RELEASES.every((r, i) => i === 0 || R.newer(R.RELEASES[i - 1].version, r.version)), 'releases are listed newest first');
ok(R.unseenReleases(undefined).length === 1 && R.unseenReleases(undefined)[0].version === R.APP_VERSION, 'nothing recorded yet: just the latest');
ok(R.unseenReleases(R.APP_VERSION).length === 0, 'already seen: nothing');
ok(R.unseenReleases('1.0').length >= 1, 'an old version sees the new notes');
{ const u = R.unseenReleases('1.0'), c = u.filter(r => r.cards).reduce((a, r) => a + r.cards.length, 0), L = u.filter(r => !r.cards);
  ok(u[0].version === R.APP_VERSION && u.every((r, i) => i === 0 || R.newer(u[i - 1].version, r.version)), 'unseen: newest first');
  ok(R.RELEASES[0].cards ? u[0].cards : true, 'unseen: the newest big release always keeps its cards');
  ok((c <= R.MAX_CARDS || u.filter(r => r.cards).length === 1) && L.length <= R.MAX_LIST, 'unseen: at most ' + R.MAX_CARDS + ' cards and ' + R.MAX_LIST + ' list releases');
  ok(R.unseenReleases('19.6').every(r => R.newer(r.version, '19.6')), 'unseen: only releases newer than the last seen'); }
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);

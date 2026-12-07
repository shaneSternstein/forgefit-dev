# Run: python3 tests/backup.e2e.py   (Playwright on the built index.html: welcome card, weekly backup, snapshots, import/undo, exports)
import json, datetime, pathlib, tempfile, os
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
today = datetime.date.today().isoformat()
seed = {
    'settings:user': {'startDate': (datetime.date.today() - datetime.timedelta(days=30)).isoformat(), 'unit': 'lbs', 'mode': 'program', 'name': 'Test'},
    'data:sessions': {today: {'label': 'Push A', 'type': 'push', 'finished': True, 'exercises': {'flat_bench': [{'weight': '135', 'reps': '10', 'done': True}]}}},
    'data:rides': {today: {'type': 'run', 'duration': '30', 'distance': '3', 'more': []}}}
fails = 0
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
def meta(pg): return pg.evaluate("JSON.parse(localStorage.getItem('forgefit:backup:meta')||'{}')")
def load(pg, url, s=seed):
    pg.goto(url); pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", s)
    pg.reload(); pg.wait_for_timeout(700)
tmp = pathlib.Path(tempfile.mkdtemp())
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}, accept_downloads=True); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    base = 'file://' + str(root / 'index.html')
    # automated browsers skip the welcome unless asked
    load(pg, base); check(pg.get_by_test_id('welcome').count() == 0, 'no welcome card in an automated browser by default')
    # welcome with #welcome: first backup is due; Start downloads the file
    load(pg, base + '#welcome')
    check(pg.get_by_test_id('welcome').count() == 1, 'welcome card shows with #welcome')
    check('push a' in pg.get_by_test_id('welcome-plan').inner_text().lower() or 'rest' in pg.get_by_test_id('welcome-plan').inner_text().lower(), 'welcome shows today\'s plan')
    check('Weekly backup' in pg.get_by_test_id('welcome-backup').inner_text(), 'welcome explains the weekly backup')
    with pg.expect_download() as d: pg.get_by_test_id('welcome-start').click()
    dl = d.value; path = tmp / dl.suggested_filename; dl.save_as(path)
    check(dl.suggested_filename == f'forgefit-backup-{today}.json', 'Start downloads forgefit-backup-<date>.json: ' + dl.suggested_filename)
    f = json.loads(path.read_text())
    check(f['app'] == 'forgefit' and f['format'] == 1 and 'data:sessions' in f['data'] and not any(k.startswith('backup:') for k in f['data']), 'the file holds app data and no bookkeeping')
    pg.wait_for_timeout(1500)
    check(pg.get_by_test_id('welcome').count() == 0, 'welcome closes after the backup')
    m = meta(pg); check(m.get('lastFileBackup') and m.get('lastWelcomeDate') == today, 'meta records last backup and welcome date')
    pg.reload(); pg.wait_for_timeout(600); check(pg.get_by_test_id('welcome').count() == 0, 'welcome shows only once per day')
    # fresh backup: not due, Start has no download and no skip button
    pg.evaluate("() => { const m = JSON.parse(localStorage.getItem('forgefit:backup:meta')); m.lastWelcomeDate = ''; localStorage.setItem('forgefit:backup:meta', JSON.stringify(m)) }"); pg.reload(); pg.wait_for_timeout(600)
    check(pg.get_by_test_id('welcome').count() == 1 and pg.get_by_test_id('welcome-skip').count() == 0, 'not due: welcome with Start only')
    pg.get_by_test_id('welcome-start').click(); pg.wait_for_timeout(300); check(pg.get_by_test_id('welcome').count() == 0, 'Start closes the card')
    # skip when due
    load(pg, base + '#welcome'); pg.get_by_test_id('welcome-skip').click(); pg.wait_for_timeout(300)
    m = meta(pg); check(m.get('skipUntil') and not m.get('lastFileBackup'), 'Start without backing up sets a 7-day reminder pause')
    # iPhone flow (spoofed UA)
    ios = b.new_context(viewport={'width': 390, 'height': 844}, user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1'); ip = ios.new_page()
    load(ip, base + '#welcome')
    check(ip.get_by_test_id('welcome-backup-now').count() == 1 and ip.get_by_test_id('welcome-skip').count() == 1 and ip.get_by_test_id('welcome-start').count() == 0, 'iPhone: Back up now and Skip, no Start')
    ip.get_by_test_id('welcome-skip').click(); ip.wait_for_timeout(300); check(meta(ip).get('skipUntil'), 'iPhone Skip pauses reminders'); ios.close()
    # daily snapshot + settings
    load(pg, base); pg.wait_for_timeout(500)
    snaps = pg.evaluate("() => new Promise(r => { const q = indexedDB.open('forgefit-backup'); q.onsuccess = () => { const g = q.result.transaction('snaps').objectStore('snaps').getAll(); g.onsuccess = () => r(g.result.map(x => x.date)) }; q.onerror = () => r(null) })")
    check(snaps and today in snaps, 'a daily snapshot is stored in the browser: ' + str(snaps))
    pg.get_by_label('Settings').click(); pg.get_by_test_id('open-backup').click(); pg.wait_for_timeout(400)
    check(pg.get_by_test_id('backup-status').count() == 1 and pg.get_by_test_id('snapshot-row').count() >= 1, 'Settings > Backup & export lists the status and the daily snapshots')
    # manual backup
    with pg.expect_download() as d: pg.get_by_test_id('backup-now').click()
    dl = d.value; path = tmp / 'manual.json'; dl.save_as(path); check('forgefit-backup-' in dl.suggested_filename, 'Back up now downloads a file')
    # CSV + program exports
    with pg.expect_download() as d: pg.get_by_test_id('export-sessions').click()
    d.value.save_as(tmp / 's.csv'); csv = (tmp / 's.csv').read_text()
    check(csv.startswith('Date,Workout,Exercise') and '135' in csv, 'workouts CSV downloads with the set')
    with pg.expect_download() as d: pg.get_by_test_id('export-cardio').click()
    d.value.save_as(tmp / 'c.csv'); check('Run' in (tmp / 'c.csv').read_text(), 'cardio CSV downloads')
    with pg.expect_download() as d: pg.get_by_test_id('export-program-text').click()
    d.value.save_as(tmp / 'p.txt'); check(len((tmp / 'p.txt').read_text()) > 50, 'program text downloads')
    with pg.expect_download() as d: pg.get_by_test_id('export-program-csv').click()
    d.value.save_as(tmp / 'p.csv'); check((tmp / 'p.csv').read_text().startswith('Phase,Weekday'), 'program CSV downloads')
    # import: bad file refused, good file replaces everything, undo brings it back
    bad = tmp / 'bad.json'; bad.write_text('{"nope":1}')
    pg.get_by_test_id('backup-file').set_input_files(str(bad)); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('import-confirm').count() == 0 and 'backup' in pg.get_by_test_id('backup-msg').inner_text().lower(), 'an invalid file is refused with a message')
    pg.get_by_test_id('backup-file').set_input_files(str(path)); pg.wait_for_timeout(300)
    check('1 workout,' in pg.get_by_test_id('import-summary').inner_text(), 'import shows a summary: ' + pg.get_by_test_id('import-summary').inner_text())
    pg.evaluate("() => { localStorage.setItem('forgefit:data:sessions', '{}') }")
    pg.get_by_test_id('import-go').click(); pg.wait_for_timeout(1200)
    sess = pg.evaluate("JSON.parse(localStorage.getItem('forgefit:data:sessions')||'{}')"); check(today in sess, 'import restored the workouts and reloaded')
    pg.get_by_label('Settings').click(); pg.get_by_test_id('open-backup').click(); pg.wait_for_timeout(500)
    check(pg.get_by_test_id('undo-import').count() == 1, 'Undo is offered after a restore')
    pg.get_by_test_id('undo-import').click(); pg.wait_for_timeout(1200)
    sess = pg.evaluate("JSON.parse(localStorage.getItem('forgefit:data:sessions')||'{}')"); check(sess == {}, 'undo returns the data from before the import')
    # share sheet that refuses JSON (Chrome on Android): the backup is shared as plain text instead of silently downloading
    sp = ctx.new_page(); sp.add_init_script("window.__shared = []; navigator.canShare = d => d.files.every(f => f.type === 'text/plain'); navigator.share = async d => { window.__shared.push(d.files[0].name + '|' + d.files[0].type) }")
    load(sp, base, {**seed, 'backup:meta': {'useShare': True}}); sp.get_by_label('Settings').click(); sp.get_by_test_id('open-backup').click(); sp.get_by_test_id('backup-now').click(); sp.wait_for_timeout(400)
    sh = sp.evaluate('window.__shared'); check(len(sh) == 1 and sh[0] == f'forgefit-backup-{today}.json.txt|text/plain' and 'share sheet' in sp.get_by_test_id('backup-msg').inner_text(), 'share sheet that refuses JSON still gets the backup (as plain text): ' + str(sh))
    sp.close()
    # a browser that throws NotAllowedError for .json names: the .txt version goes out
    sp = ctx.new_page(); sp.add_init_script("window.__shared = []; navigator.canShare = () => true; navigator.share = async d => { const f = d.files[0]; if (!f.name.endsWith('.txt')) throw new DOMException('Permission denied', 'NotAllowedError'); window.__shared.push(f.name + '|' + f.type) }")
    load(sp, base, {**seed, 'backup:meta': {'useShare': True}}); sp.get_by_label('Settings').click(); sp.get_by_test_id('open-backup').click(); sp.get_by_test_id('backup-now').click(); sp.wait_for_timeout(400)
    sh = sp.evaluate('window.__shared'); check(sh == [f'forgefit-backup-{today}.json.txt|text/plain'] and 'share sheet' in sp.get_by_test_id('backup-msg').inner_text(), 'after a NotAllowedError the next file version is offered: ' + str(sh))
    sp.close()
    # test-mode isolation
    real = lambda: pg.evaluate("JSON.stringify(Object.entries(localStorage).filter(([k]) => k.startsWith('forgefit:')).sort())")
    before = real()
    pg.goto(base + '?fresh=reset'); pg.reload(); pg.wait_for_timeout(600); pg.goto(base + '?fresh=1'); pg.reload(); pg.wait_for_timeout(800)
    keys = pg.evaluate("Object.keys(localStorage)"); check(real() == before and any(k.startswith('forgefit-test:') for k in keys), 'test mode leaves the real store untouched and writes under its own prefix: ' + str(keys))
    # onboarding folder row hidden when the browser cannot pick folders
    pg.goto(base); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    has_picker = pg.evaluate("typeof window.showDirectoryPicker === 'function'")
    check(pg.get_by_test_id('onboard-folder').count() == 0, 'onboarding has no folder button (the picker is off by default)')
    check(not errs, 'no page errors: ' + str(errs[:2]))
    b.close()
print('FAILED %d' % fails if fails else 'all passed'); raise SystemExit(1 if fails else 0)

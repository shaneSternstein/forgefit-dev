# Run: python3 tests/nudge.e2e.py   (Log-page backup reminder, Settings backup age, install tip)
import json, datetime, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
today = datetime.date.today().isoformat()
seed = {'settings:user': {'startDate': (datetime.date.today() - datetime.timedelta(days=30)).isoformat(), 'unit': 'lbs', 'mode': 'program', 'name': 'Test'}, 'data:sessions': {(datetime.date.today() - datetime.timedelta(days=3)).isoformat(): {'label': 'Push A', 'type': 'push', 'finished': True, 'exercises': {'flat_bench': [{'weight': '45', 'reps': '10', 'done': True}]}}}}  # the banner waits for a finished workout
fails = 0
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
def load(pg, url, extra=None):
    pg.goto(url); pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", {**seed, **(extra or {})})
    pg.reload(); pg.wait_for_timeout(700)
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}, accept_downloads=True); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    base = 'file://' + str(root / 'index.html')
    load(pg, base)
    n = pg.get_by_test_id('backup-nudge')
    check(n.count() == 1 and 'No backup yet' in n.inner_text(), 'nudge shows on Log when there has never been a backup')
    with pg.expect_download() as d: pg.get_by_test_id('nudge-backup').click()
    check(d.value.suggested_filename.startswith('forgefit-backup-'), 'Back up saves a backup file')
    pg.wait_for_timeout(300); check('Backup saved' in n.inner_text(), 'nudge confirms the backup')
    pg.wait_for_timeout(3800); check(pg.get_by_test_id('backup-nudge').count() == 0, 'nudge disappears after a fresh backup')
    old = (datetime.datetime.utcnow() - datetime.timedelta(days=9)).isoformat() + 'Z'
    load(pg, base, {'backup:meta': {'lastFileBackup': old}})
    check('9 days ago' in pg.get_by_test_id('backup-nudge').inner_text(), 'nudge reports the age of an old backup')
    pg.get_by_label('Remind me tomorrow').click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('backup-nudge').count() == 0, 'dismissing hides it')
    pg.reload(); pg.wait_for_timeout(600); check(pg.get_by_test_id('backup-nudge').count() == 0, 'it stays hidden after a reload (until tomorrow)')
    pg.get_by_label('Settings').first.click(); pg.wait_for_timeout(300)
    check('9 days ago' in pg.get_by_test_id('backup-age').inner_text(), 'Settings shows the last backup age')
    pg.get_by_test_id('open-backup').click(); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('install-tip').count() == 1, 'Backup sheet shows the install tip in a browser tab')
    load(pg, base, {'backup:meta': {'lastFileBackup': datetime.datetime.utcnow().isoformat() + 'Z'}})
    check(pg.get_by_test_id('backup-nudge').count() == 0, 'no nudge right after a backup')
    check(not errs, 'no page errors ' + str(errs))
    b.close()
print('all passed' if not fails else 'FAILS %d' % fails)

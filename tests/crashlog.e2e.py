# Run: python3 tests/crashlog.e2e.py   (the folder step log, and the crash screen instead of a black screen)
import pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; fails = 0
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
    pg.add_init_script("window.showDirectoryPicker = async () => { throw new DOMException('Not allowed on this device', 'SecurityError') }")
    u = 'file://' + str(root / 'index.html')
    pg.goto(u); pg.evaluate("localStorage.setItem('forgefit:settings:user', JSON.stringify({startDate:'2026-11-01',unit:'lbs',mode:'program',name:'T'}))"); pg.evaluate("localStorage.setItem('forgefit:backup:meta', JSON.stringify({folderBeta: true}))"); pg.reload(); pg.wait_for_timeout(700)
    pg.get_by_label('Settings').click(); pg.get_by_test_id('open-backup').click(); pg.get_by_test_id('backup-folder').click(); pg.wait_for_timeout(400)
    check('Could not use that folder' in pg.get_by_test_id('backup-msg').inner_text(), 'a failing picker shows a message, not a crash')
    pg.get_by_test_id('diag-toggle').click(); t = pg.get_by_test_id('diag-log').inner_text()
    check('tap: choose folder' in t and 'opening picker' in t and 'SecurityError' in t, 'the step log records the tap, the picker and the error')
    pg.evaluate("localStorage.setItem('forgefit:backup:meta', '{}')"); pg.reload(); pg.wait_for_timeout(600); pg.get_by_label('Settings').click(); pg.get_by_test_id('open-backup').click(); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('backup-folder').count() == 0, 'no folder button by default')
    # a render crash shows the error screen with the log
    pg.evaluate("localStorage.setItem('forgefit:program:phases', '5'); localStorage.setItem('forgefit:data:sessions', '7')"); pg.reload(); pg.wait_for_timeout(900)
    check(pg.get_by_test_id('crash').count() == 1 and 'Something went wrong' in pg.locator('body').inner_text(), 'a render crash shows the error screen instead of black')
    b.close()
print('FAILED %d' % fails if fails else 'all passed'); raise SystemExit(1 if fails else 0)

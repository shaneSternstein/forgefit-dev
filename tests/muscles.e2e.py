# Run: python3 tests/muscles.e2e.py   (custom exercise: muscles picker, note, and the balance map)
import json, datetime, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
seed = {'settings:user': {'startDate': (datetime.date.today() - datetime.timedelta(days=30)).isoformat(), 'unit': 'lbs', 'mode': 'program', 'name': 'Test', 'autoStartTimer': False},
        'backup:meta': {'lastFileBackup': datetime.datetime.now(datetime.timezone.utc).isoformat()}}
fails = 0
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_context(viewport={'width': 390, 'height': 844}).new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + str(root / 'index.html')); pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", seed); pg.reload(); pg.wait_for_timeout(700)
    pg.get_by_label('Add exercise').click(); pg.wait_for_timeout(400)
    pg.get_by_text('Create custom exercise').first.click(); pg.wait_for_timeout(400)
    pg.get_by_placeholder('e.g.', exact=False).first.fill('Sandbag Carry'); pg.wait_for_timeout(200)
    mp = pg.get_by_test_id('muscle-pick')
    check(mp.count() == 1 and "isn't counted" in pg.get_by_test_id('muscle-note').inner_text().lower() and 'how this works' in pg.get_by_test_id('muscle-note').inner_text().lower(), 'the picker explains how it works')
    check('pick one' in mp.inner_text().lower() and pg.locator('[aria-label^="Main muscle"][aria-pressed="true"]').count() == 0, 'a name the app cannot place starts with nothing picked')
    pg.get_by_placeholder('e.g.', exact=False).first.fill('Barbell Curl Thing'); pg.wait_for_timeout(200)
    check('guessed from the name' in mp.inner_text().lower() and pg.get_by_label('Main muscle Biceps').get_attribute('aria-pressed') == 'true', 'a name with a keyword is guessed (curl: Biceps) and says so')
    pg.get_by_placeholder('e.g.', exact=False).first.fill("I'm flat press"); pg.wait_for_timeout(200)
    check(pg.get_by_label('Main muscle Chest').get_attribute('aria-pressed') == 'true' and pg.get_by_label('Main muscle Back').get_attribute('aria-pressed') == 'false', "a flat press is guessed as Chest, not Back")
    pg.get_by_placeholder('e.g.', exact=False).first.fill('Barbell Bench Press - Medium Grip'); pg.wait_for_timeout(200)
    check('built in' in mp.inner_text().lower() and pg.get_by_label('Main muscle Chest').get_attribute('aria-pressed') == 'true' and pg.get_by_label('Also works Triceps').get_attribute('aria-pressed') == 'true' and pg.get_by_label('Also works Shoulders').get_attribute('aria-pressed') == 'true', 'a library exercise shows its built-in muscles selected (Chest, also Shoulders and Triceps)')
    pg.get_by_placeholder('e.g.', exact=False).first.fill('Sandbag Carry'); pg.wait_for_timeout(200)
    pg.get_by_label('Main muscle Back').click(); pg.get_by_label('Also works Core').click(); pg.wait_for_timeout(150)
    check(pg.get_by_label('Main muscle Back').get_attribute('aria-pressed') == 'true' and pg.get_by_label('Also works Core').get_attribute('aria-pressed') == 'true' and pg.get_by_label('Also works Back').count() == 0, 'main and also-works chips toggle; the main muscle is not offered as also-works')
    pg.get_by_role('button', name='Add Exercise').last.click(); pg.wait_for_timeout(600)
    blob = pg.evaluate("() => Object.keys(localStorage).map(k => localStorage.getItem(k)).filter(v => v && v.includes('Sandbag Carry')).join('|')")
    check('"muscles":{"g":"Back","also":["Core"]}' in blob, 'the chosen muscles are saved with the exercise')
    check(not errs, 'no console errors ' + str(errs[:3]))
    b.close()
print('all passed' if not fails else str(fails) + ' failed'); import sys; sys.exit(1 if fails else 0)

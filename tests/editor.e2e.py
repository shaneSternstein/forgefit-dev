# Run: python3 tests/editor.e2e.py   (exercise editor: "Log by" weight, bodyweight, time or distance)
import datetime, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
seed = {'settings:user': {'startDate': (datetime.date.today() - datetime.timedelta(days=30)).isoformat(), 'unit': 'lbs', 'mode': 'program', 'name': 'Test', 'autoStartTimer': False},
        'backup:meta': {'lastFileBackup': datetime.datetime.now(datetime.timezone.utc).isoformat()}}
fails = 0
def scope_today(pg):
    try: pg.get_by_test_id('scope-today').click(timeout=2000); pg.get_by_test_id('scope-apply').click(); pg.wait_for_timeout(300)
    except Exception: pass
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
def load(pg, url):
    pg.goto(url); pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", seed); pg.reload(); pg.wait_for_timeout(700)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_context(viewport={'width': 390, 'height': 844}).new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    load(pg, 'file://' + str(root / 'index.html'))
    def custom(name, kind, target=None, equip=None):
        pg.get_by_label('Add exercise').click(); pg.wait_for_timeout(300); pg.get_by_role('button', name='Custom', exact=True).first.click(); pg.wait_for_timeout(300)
        pg.get_by_placeholder('e.g. Flat Lever Bench Press').fill(name)
        if equip: pg.get_by_role('button', name=equip, exact=True).click()
        pg.get_by_test_id('log-by').get_by_role('button', name=kind, exact=True).click(); pg.wait_for_timeout(150)
        if target: pg.get_by_label(__import__('re').compile('^Target')).fill(target)
    custom('Wall Sit', 'Time'); check(pg.get_by_label('Target time').input_value() == '30–45 sec', 'Time shows a Target time field with a time default'); pg.get_by_label('Target time').fill('45 sec')
    pg.get_by_role('button', name='Add Exercise').last.click(); pg.wait_for_timeout(500); scope_today(pg)
    check('45 sec' in pg.locator('[data-testid^="ex-custom_"]').first.inner_text(), 'a timed exercise shows its target in seconds on the Log card')
    custom('Sled Push', 'Distance'); check(pg.get_by_label('Target distance').input_value() == '40 ft', 'Distance shows a Target distance field with a feet default'); pg.get_by_label('Target distance').fill('50 ft')
    pg.get_by_role('button', name='Add Exercise').last.click(); pg.wait_for_timeout(500); scope_today(pg)
    check(pg.get_by_text('50 ft').count() >= 1, 'a distance exercise shows feet on the Log card')
    custom('Burpee Pull-Up', 'Bodyweight reps'); check(pg.get_by_role('button', name='Bodyweight', exact=True).count() >= 1, 'Bodyweight reps selects the Bodyweight equipment')
    check(pg.get_by_label('Target reps').input_value() == '8–12', 'it keeps a reps target')
    pg.get_by_test_id('log-by').get_by_role('button', name='Weight × reps').click(); pg.wait_for_timeout(150)
    check(pg.get_by_role('button', name='Dumbbells', exact=True).count() >= 1, 'switching back to Weight × reps leaves Bodyweight equipment')
    # library tap opens the editor with the defaults; edits are kept; the guide link is inside
    load(pg, 'file://' + str(root / 'index.html'))
    pg.get_by_label('Add exercise').click(); pg.wait_for_timeout(300); pg.get_by_placeholder('Search exercises...').fill('Barbell Deadlift'); pg.wait_for_timeout(300)
    pg.get_by_text('Barbell Deadlift', exact=True).first.click(); pg.wait_for_timeout(300)
    check(pg.get_by_placeholder('e.g. Flat Lever Bench Press').input_value() == 'Barbell Deadlift', 'the editor opens prefilled with the library exercise')
    check(pg.get_by_test_id('editor-guide').count() == 1, 'the editor has a How to link')
    sets = pg.locator('input[type=number]').first; sets.fill('5')
    pg.get_by_role('button', name='Add Exercise').last.click(); pg.wait_for_timeout(500); scope_today(pg)
    check('5 ×' in pg.locator('[data-testid^="ex-"]').filter(has_text='Barbell Deadlift').first.inner_text(), 'the edited set count is what gets added')
    # Edit exercise from the card menu changes today's card
    pg.locator('[data-testid^="ex-"]').filter(has_text='Barbell Deadlift').first.get_by_label('Exercise menu').click(); pg.wait_for_timeout(300)
    pg.get_by_text('Edit exercise').click(); pg.wait_for_timeout(300)
    pg.locator('input[type=number]').first.fill('2'); pg.get_by_role('button', name='Save Changes').click(); pg.wait_for_timeout(500); scope_today(pg)
    check('2 ×' in pg.locator('[data-testid^="ex-"]').filter(has_text='Barbell Deadlift').first.inner_text(), 'Edit exercise in the card menu changes the set target')
    check(not errs, 'no page errors ' + str(errs))
    b.close()
print('all passed' if not fails else 'FAILS %d' % fails)

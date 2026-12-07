# Run: python3 tests/library.e2e.py   (Playwright: imported library in the picker, target-group suggestions, equipment migration)
import datetime, sys, pathlib, re
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
today = datetime.date.today(); mon = today - datetime.timedelta(days=today.weekday())
fails = 0
def scope_today(pg):
    try: pg.get_by_test_id('scope-today').click(timeout=2000); pg.get_by_test_id('scope-apply').click(); pg.wait_for_timeout(300)
    except Exception: pass
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
def load(b, settings=None):
    pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto('file://' + str(root / 'index.html'))
    s = {'startDate': (mon - datetime.timedelta(days=14)).isoformat(), 'unit': 'lbs', 'mode': 'program', 'aims': {'Hamstrings': [10, 16], 'Calves': [10, 16], 'Chest': [8, 12]}}; s.update(settings or {})
    pg.evaluate("s => { localStorage.clear(); localStorage.setItem('forgefit:settings:user', JSON.stringify(s)) }", s); pg.reload(); pg.wait_for_timeout(600)
    return pg, errs
def edit(pg):
    pg.get_by_text('Program', exact=True).last.click(); pg.wait_for_timeout(300)
    pg.get_by_role('button', name='Program menu').click(); pg.wait_for_timeout(150); pg.get_by_role('dialog').get_by_text('Phases & structure', exact=True).click(); pg.wait_for_timeout(300)
def open_balance(pg):
    pg.get_by_text('Program', exact=True).last.click(); pg.wait_for_timeout(300)
    pg.get_by_role('button', name='Balance details').click(); pg.wait_for_timeout(500)
def card(pg): return pg.get_by_role('dialog').last.inner_text()
def card_old(pg): return pg.locator("xpath=//div[text()='Recommendations']/parent::div").inner_text()
def lib_count(pg): return int(re.search(r'Library \u00B7 (\d+) exercise', pg.locator('body').inner_text(), re.I).group(1))
with sync_playwright() as p:
    b = p.chromium.launch()
    # ---- picker with the imported library
    pg, errs = load(b)
    edit(pg)
    pg.get_by_role('button', name='Add Exercise').first.click(); pg.wait_for_timeout(400)
    n_all = lib_count(pg)
    check(n_all > 600, 'picker lists the full library (%d exercises)' % n_all)
    chips = [c for c in ['All', 'Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Core', 'Quads', 'Hamstrings', 'Glutes', 'Calves']]
    check(all(pg.get_by_role('button', name=c, exact=True).count() >= 1 for c in chips) and pg.get_by_role('button', name='Arms', exact=True).count() == 0 and pg.get_by_role('button', name='Legs', exact=True).count() == 0, 'picker filters use the same ten muscle groups as Balance')
    pg.get_by_role('button', name='Hamstrings', exact=True).click(); pg.wait_for_timeout(300)
    n_h = lib_count(pg)
    check(0 < n_h < n_all and 'Romanian' in pg.locator('body').inner_text(), 'the Hamstrings chip narrows to hamstring exercises (%d)' % n_h)
    pg.get_by_role('button', name='All', exact=True).click(); pg.wait_for_timeout(300)
    check(pg.get_by_text('Show more').count() == 1, 'long lists show 60 at first with a Show more button')
    pg.get_by_placeholder('Search exercises...').fill('Barbell Deadlift'); pg.wait_for_timeout(300)
    check(pg.get_by_text('Barbell Deadlift', exact=True).count() >= 1, 'search finds an imported exercise')
    pg.get_by_text('Barbell Deadlift', exact=True).first.click(); pg.wait_for_timeout(400)
    check(pg.get_by_placeholder('e.g. Flat Lever Bench Press').input_value() == 'Barbell Deadlift', 'choosing it prefills the exercise editor with its name')
    pg.get_by_role('button', name='Add Exercise', exact=True).last.click(); pg.wait_for_timeout(400)
    check(pg.get_by_text('Barbell Deadlift', exact=True).count() >= 1, 'it is added to the day')
    pg.get_by_role('button', name='Save changes').click(); pg.wait_for_timeout(400)
    days = pg.evaluate("() => JSON.parse(localStorage.getItem('forgefit:program:days'))")
    added = [e for d in days for ex in (d['exercises'].values() if isinstance(d['exercises'], dict) else [d['exercises']]) for e in ex if e['name'] == 'Barbell Deadlift']
    check(len(added) >= 1 and all(set(e.keys()) <= {'id', 'name', 'equip', 'sets', 'reps', 'note', 'muscle'} for e in added), 'the saved exercise keeps only plain fields (no imported weights or flags copied in)')
    pg.get_by_role('button', name='Close').click(); pg.wait_for_timeout(300)
    open_balance(pg)
    check(pg.get_by_text('use approximate weights').count() == 0 and pg.get_by_text('not counted').count() == 0, 'the added imported exercise is counted exactly (no approximate or unmapped warning)')
    # My equipment chip
    pg.keyboard.press('Escape'); pg.reload(); pg.wait_for_timeout(600); edit(pg)
    pg.get_by_role('button', name='Template', exact=True).click(); pg.wait_for_timeout(300)
    pg.get_by_role('button', name='Add Exercise').first.click(); pg.wait_for_timeout(300)
    pg.get_by_role('button', name='My equipment').click(); pg.wait_for_timeout(200)
    check(lib_count(pg) > 600, 'with every equipment type on, My equipment hides nothing')
    check(not errs, 'no console or page errors (picker)' + (' -> ' + '; '.join(errs[:3]) if errs else ''))
    pg.close()

    pg, errs = load(b, {'equipmentOff': ['Levergym', 'Barbell', 'Cable', 'Machine', 'Kettlebells', 'Bands', 'Smith machine', 'Pull-up bar', 'Other']})
    edit(pg); pg.get_by_role('button', name='Add Exercise').first.click(); pg.wait_for_timeout(300)
    full = lib_count(pg); pg.get_by_role('button', name='My equipment').click(); pg.wait_for_timeout(300)
    mine = lib_count(pg)
    check(mine < full and mine > 50, 'My equipment narrows the list to enabled types (%d of %d)' % (mine, full))
    pg.close()

    # ---- per-muscle suggestions (Balance tab, Fix view)
    pg, errs = load(b)
    open_balance(pg)
    rowb = pg.get_by_test_id('balance-view').get_by_role('button', name=re.compile(' Behind$')).first
    g = rowb.get_attribute('aria-label').replace(' Behind', ''); rowb.click(); pg.wait_for_timeout(400)
    cards = pg.get_by_test_id('fix-card')
    check(cards.count() >= 2 and all('→' in cards.nth(i).inner_text() and g in cards.nth(i).inner_text() for i in range(cards.count())), 'a Behind muscle lists suggestions, each showing its sets (%s: %d)' % (g, cards.count()))
    check(not errs, 'no console or page errors (target)' + (' -> ' + '; '.join(errs[:3]) if errs else ''))
    pg.close()

    # ---- equipment migration from v12 settings
    pg, errs = load(b, {'equipment': ['Bodyweight', 'Dumbbells']})
    pg.locator('button').first.click(); pg.wait_for_timeout(300)
    on = lambda n: pg.get_by_role('button', name='\u2713 ' + n, exact=True).count() == 1
    check(on('Bodyweight') and on('Dumbbells') and not on('Barbell') and not on('Levergym'), 'v12 equipment list keeps the old on/off choices')
    check(on('Kettlebells') and on('Bands') and on('Smith machine') and on('Pull-up bar'), 'the 4 new equipment types default to on')
    pg.get_by_role('button', name='Save Changes').click(); pg.wait_for_timeout(300); scope_today(pg)
    st = pg.evaluate("() => JSON.parse(localStorage.getItem('forgefit:settings:user'))")
    check('equipment' not in st and set(st['equipmentOff']) == {'Levergym', 'Barbell', 'Cable', 'Machine', 'Other'}, 'saving converts to equipmentOff')
    b.close()
sys.exit(1 if fails else 0)

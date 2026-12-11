# Run: python3 tests/saved.e2e.py   (Playwright: Saved programs - favorites, automatic copies, preview, load, rename, delete)
import datetime, sys, pathlib, re, json
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
today = datetime.date.today(); mon = today - datetime.timedelta(days=today.weekday())
fails = 0
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
sessions = {(mon - datetime.timedelta(days=7)).isoformat(): {'label': 'Push A', 'type': 'push', 'exercises': {'flat_bench': [{'weight': '100', 'reps': '8', 'done': True}]}}}
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto('file://' + str(root / 'index.html'))
    s = {'startDate': (mon - datetime.timedelta(days=14)).isoformat(), 'unit': 'lbs', 'mode': 'program', 'aims': {'Hamstrings': [10, 16], 'Chest': [8, 12]}}
    pg.evaluate("a => { localStorage.clear(); localStorage.setItem('forgefit:settings:user', JSON.stringify(a[0])); localStorage.setItem('forgefit:data:sessions', JSON.stringify(a[1])) }", [s, sessions]); pg.reload(); pg.wait_for_timeout(600)
    ls = lambda k: pg.evaluate("k => JSON.parse(localStorage.getItem('forgefit:' + k))", k)
    def open_saved():
        pg.get_by_test_id('saved-star').click(); pg.wait_for_timeout(300)
        if pg.get_by_test_id('autos-toggle').count() and pg.get_by_test_id('autos-toggle').get_attribute('aria-expanded') == 'false': pg.get_by_test_id('autos-toggle').click(); pg.wait_for_timeout(150)
    pg.get_by_text('Program', exact=True).last.click(); pg.wait_for_timeout(300)
    open_saved()
    d = pg.get_by_role('dialog').last
    check('None yet' in d.inner_text() and pg.get_by_test_id('saved-row').count() == 0, 'starts empty')
    pg.get_by_label('Favorite name').fill('Cut plan'); pg.get_by_role('button', name='Save current as favorite').click(); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('saved-row').count() == 1 and 'Favorite · Cut plan' in pg.get_by_test_id('saved-row').first.inner_text(), 'Save current stores a named favorite')
    check(len(ls('program:saved')) == 1 and ls('program:saved')[0]['starred'] is True, 'and writes it to storage')
    pg.get_by_role('button', name='Close').click(); pg.wait_for_timeout(200)
    # change the program and save: an automatic copy appears
    pg.get_by_role('button', name='Program menu').click(); pg.wait_for_timeout(150); pg.get_by_role('dialog').get_by_text('Shape program', exact=True).click(); pg.wait_for_timeout(300)
    pg.get_by_role('button', name='Add Exercise').first.click(); pg.wait_for_timeout(300)
    pg.get_by_placeholder('Search exercises...').fill('Barbell Deadlift'); pg.wait_for_timeout(300)
    pg.get_by_text('Barbell Deadlift', exact=True).first.click(); pg.wait_for_timeout(300)
    pg.get_by_role('button', name='Add Exercise', exact=True).last.click(); pg.wait_for_timeout(300)
    pg.get_by_role('button', name='Save changes').click(); pg.wait_for_timeout(500)
    check(len(ls('program:saved')) == 1, 'no extra copy when the program already matches a saved one')
    pg.get_by_role('button', name='Add Exercise').first.click(); pg.wait_for_timeout(300)
    pg.get_by_placeholder('Search exercises...').fill('Cable Crunch'); pg.wait_for_timeout(300)
    pg.get_by_text('Cable Crunch', exact=True).first.click(); pg.wait_for_timeout(300)
    pg.get_by_role('button', name='Add Exercise', exact=True).last.click(); pg.wait_for_timeout(300)
    pg.get_by_role('button', name='Save changes').click(); pg.wait_for_timeout(500)
    sv = ls('program:saved')
    check(len(sv) == 2 and sv[0]['starred'] is False and sv[0]['reason'] == 'Before saving changes', 'saving a further change stores an automatic copy')
    check(any(e['name'] == 'Barbell Deadlift' for dd in sv[0]['days'] for ex in (dd['exercises'].values() if isinstance(dd['exercises'], dict) else [dd['exercises']]) for e in ex) and not any(e['name'] == 'Cable Crunch' for dd in sv[0]['days'] for ex in (dd['exercises'].values() if isinstance(dd['exercises'], dict) else [dd['exercises']]) for e in ex), 'that copy is the program from before the change')
    pg.get_by_role('button', name='Close').click(); pg.wait_for_timeout(300)
    open_saved()
    check(pg.get_by_test_id('saved-row').count() == 2 and 'Before saving changes' in pg.get_by_role('dialog').last.inner_text(), 'the list shows the favorite and the automatic copy')
    # preview the favorite
    pg.get_by_test_id('saved-row').first.click(); pg.wait_for_timeout(300)
    check('training days' in pg.get_by_test_id('saved-summary').inner_text() and pg.get_by_test_id('saved-ribbon').count() == 1 and pg.get_by_test_id('saved-days').count() == 1, 'the preview shows a summary, the balance ribbon and the days')
    check('Barbell Deadlift' not in pg.get_by_test_id('saved-days').inner_text(), 'and the program as it was when saved')
    pg.get_by_role('button', name='Rename').click(); pg.get_by_label('Program name').fill('Cut v2'); pg.get_by_role('button', name='Save name').click(); pg.wait_for_timeout(300)
    check('cut v2' in pg.get_by_role('dialog').last.inner_text().lower() and ls('program:saved')[1]['name'] == 'Cut v2', 'Rename works')
    # load it
    sess_before = json.dumps(ls('data:sessions'), sort_keys=True)
    pg.get_by_role('button', name='Load', exact=True).click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('load-confirm').count() == 1 and 'logged' in pg.get_by_test_id('load-confirm').inner_text(), 'Load asks first and says logged workouts stay')
    pg.get_by_role('button', name='Confirm load').click(); pg.wait_for_timeout(600)
    days = ls('program:days')
    check(not any(e['name'] == 'Barbell Deadlift' for dd in days for ex in (dd['exercises'].values() if isinstance(dd['exercises'], dict) else [dd['exercises']]) for e in ex), 'loading puts the saved program back')
    check(json.dumps(ls('data:sessions'), sort_keys=True) == sess_before, 'logged sessions are untouched')
    sv = ls('program:saved')
    check(sv[0]['reason'].startswith('Before loading') and 'Cut v2' in sv[0]['reason'], 'loading saves the current program first: ' + sv[0]['reason'])
    check(pg.get_by_role('dialog').count() == 0, 'the sheets close after loading')
    # restore an automatic copy, then delete
    open_saved(); autos = [r for r in pg.get_by_test_id('saved-row').all() if 'Before saving changes' in r.inner_text()]
    autos[0].click(); pg.wait_for_timeout(300)
    check(pg.get_by_role('button', name='Restore').count() == 1 and pg.get_by_role('button', name=re.compile('Save as favorite')).count() == 1, 'automatic copies offer Restore and Save as favorite')
    n0 = len(ls('program:saved'))
    pg.get_by_role('button', name='Delete', exact=True).click(); pg.get_by_role('button', name='Confirm delete').click(); pg.wait_for_timeout(300)
    check(len(ls('program:saved')) == n0 - 1 and pg.get_by_test_id('saved-row').count() == n0 - 1, 'Delete removes it after confirming')
    check(not errs, 'no console or page errors' + (' -> ' + '; '.join(errs[:3]) if errs else ''))
    b.close()
sys.exit(1 if fails else 0)

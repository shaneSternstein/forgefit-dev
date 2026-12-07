# Run: python3 tests/program.e2e.py   (Playwright on the built index.html: the v15 Program board and day sheet)
import re, json, datetime, sys, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
today = datetime.date.today(); mon = today - datetime.timedelta(days=today.weekday())
D = lambda off: (mon + datetime.timedelta(days=off)).isoformat()
seed = {'settings:user': {'startDate': (mon - datetime.timedelta(days=14)).isoformat(), 'unit': 'lbs', 'mode': 'program', 'name': 'Test', 'aims': {'Hamstrings': [10, 16], 'Calves': [10, 16], 'Chest': [8, 12]}},
        'data:sessions': {D(-14): {'label': 'Push A', 'type': 'push', 'finished': True, 'exercises': {'flat_bench': [{'weight': '135', 'reps': '10', 'done': True}]}}}}
fails = 0
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
def store(pg, k): return pg.evaluate("k => JSON.parse(localStorage.getItem('forgefit:'+k))", k)
def card(pg, name): return pg.get_by_role('button', name='Open ' + name, exact=True)
def swipe(pg, loc):
    bb = loc.bounding_box(); y = bb['y'] + bb['height'] / 2
    pg.mouse.move(bb['x'] + 200, y); pg.mouse.down(); pg.mouse.move(bb['x'] + 60, y, steps=8); pg.mouse.up(); pg.wait_for_timeout(350)
def mon_ids(pg):
    d = store(pg, 'program:days'); ex = d[0]['exercises']
    return {k: [e['id'] for e in v] for k, v in ex.items()} if isinstance(ex, dict) else None

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.clock.install()
    pg.goto('file://' + str(root / 'index.html'))
    pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", seed); pg.reload(); pg.wait_for_timeout(700)
    pg.get_by_text('Program', exact=True).last.click(); pg.wait_for_timeout(300)

    # ---- board
    check(pg.get_by_test_id('week-title').text_content().startswith('Week 3'), 'the board opens on the current week: ' + pg.get_by_test_id('week-title').text_content().split('\n')[0])
    check(all(card(pg, n).count() == 1 for n in ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']), 'seven day cards')
    check('Flat Lever Bench Press' in card(pg, 'Mon').inner_text(), 'a day card lists its exercises')
    check(pg.get_by_test_id('coach-line').count() == 1 and len(pg.get_by_test_id('coach-line').inner_text()) > 20, 'the weekly coaching line lives on the board')
    check('aim' in pg.get_by_test_id('balance-strip').inner_text(), 'the balance strip states how the plan sits against your aim: ' + pg.get_by_test_id('balance-strip').inner_text().replace('\n', ' '))
    pg.get_by_role('button', name='Previous week').click(); pg.wait_for_timeout(150)
    check(pg.get_by_test_id('week-title').text_content().startswith('Week 2') and pg.get_by_role('button', name='Back to this week').count() == 1, 'the arrows change week and a shortcut returns')
    pg.get_by_role('button', name='Back to this week').click(); pg.wait_for_timeout(150)
    check(pg.get_by_test_id('week-title').text_content().startswith('Week 3'), 'back to this week')

    # ---- edit a day: sets, reorder, delete, add; Done saves as this phase
    card(pg, 'Mon').click(); pg.wait_for_timeout(250)
    dlg = pg.get_by_role('dialog')
    pg.get_by_role('button', name='Edit Flat Lever Bench Press').click(); pg.wait_for_timeout(100)
    pg.get_by_label('Sets for Flat Lever Bench Press').fill('5'); pg.get_by_label('Note for Flat Lever Bench Press').fill('Pause on chest')
    pg.get_by_role('button', name='Reorder').click(); pg.get_by_role('button', name='Move down Flat Lever Bench Press').click(); pg.wait_for_timeout(100)
    pg.get_by_role('button', name='Done reordering').click()
    swipe(pg, dlg.get_by_role('button', name='Edit DB Lateral Raise'))
    check(dlg.get_by_role('button', name='Delete DB Lateral Raise').is_visible(), 'swipe left reveals Delete')
    dlg.get_by_role('button', name='Delete DB Lateral Raise').click(); pg.wait_for_timeout(150)
    check(dlg.get_by_role('button', name='Edit DB Lateral Raise').count() == 0, 'delete removes the row')
    dlg.get_by_role('button', name='Add exercise').click(); pg.wait_for_timeout(300)
    pg.get_by_placeholder('Search exercises...').fill('Barbell Deadlift'); pg.wait_for_timeout(300)
    pg.get_by_text('Barbell Deadlift', exact=True).first.click(); pg.wait_for_timeout(250)
    pg.get_by_role('button', name='Add Exercise').last.click(); pg.wait_for_timeout(250)
    check(dlg.get_by_role('button', name='Edit Barbell Deadlift').count() == 1, 'Add exercise picks from the library')
    dlg.get_by_role('button', name='Edit cardio').click(); pg.get_by_label('Cardio description').fill('5K easy')
    check(store(pg, 'program:days') is None, 'nothing is saved until Done')
    dlg.get_by_role('button', name='Done', exact=True).click(); pg.wait_for_timeout(300)
    ids = mon_ids(pg)
    check(ids is not None and ids['ph1'] != ids['ph2'] and ids['ph2'] == ids['ph3'], 'Done saves the template per phase (only this phase differs)')
    names3 = [e['name'] for e in store(pg, 'program:days')[0]['exercises']['ph1']]
    check('Barbell Deadlift' in names3 and 'DB Lateral Raise' not in names3 and names3.index('Flat Lever Bench Press') > 0, 'this phase got the edits (added, deleted, reordered)')
    other = [e['name'] for e in store(pg, 'program:days')[0]['exercises']['ph2']]
    check('Barbell Deadlift' not in other and 'DB Lateral Raise' in other, 'other phases are untouched')
    check(store(pg, 'program:days')[0]['cardio']['ph1']['label'] == '5K easy', 'a cardio plan added inside the day is saved with it')
    fb = [e for e in store(pg, 'program:days')[0]['exercises']['ph1'] if e['name'] == 'Flat Lever Bench Press'][0]
    check(str(fb['sets']) == '5' and fb['note'] == 'Pause on chest', 'sets and note edits saved in place')
    t = pg.get_by_test_id('scope-toast'); check(t.count() == 1 and 'this phase' in t.inner_text().lower(), 'the toast says Saved for this phase')
    check('Barbell Deadlift' in card(pg, 'Mon').inner_text(), 'the board shows the change')

    # ---- toast: move to this week only, then all phases, then undo
    t.get_by_role('button', name='This week only').click(); pg.wait_for_timeout(250)
    ov = store(pg, 'program:overrides') or {}
    check(D(0) in ov and 'Barbell Deadlift' in [e['name'] for e in ov[D(0)]['exercises']], 'This week only writes an override for that date')
    check('Barbell Deadlift' not in [e['name'] for e in store(pg, 'program:days')[0]['exercises']['ph1']] if isinstance(store(pg, 'program:days')[0]['exercises'], dict) else True, 'and puts the template back')
    pg.get_by_test_id('scope-toast').get_by_role('button', name='All phases').click(); pg.wait_for_timeout(250)
    d3 = store(pg, 'program:days')[0]['exercises']
    check(all('Barbell Deadlift' in [e['name'] for e in d3[k]] for k in ('ph1', 'ph2', 'ph3')) and not (store(pg, 'program:overrides') or {}).get(D(0)), 'All phases writes every phase and clears the override')
    pg.get_by_test_id('scope-toast').get_by_role('button', name='Undo').click(); pg.wait_for_timeout(250)
    check(pg.get_by_test_id('scope-toast').count() == 0 and 'Barbell Deadlift' not in card(pg, 'Mon').inner_text() and 'DB Lateral Raise' in card(pg, 'Mon').inner_text(), 'Undo restores the plan exactly')
    # toast auto-hides
    card(pg, 'Tue').click(); pg.wait_for_timeout(200); dlg = pg.get_by_role('dialog')
    first = dlg.get_by_role('button', name='Edit', exact=False).first
    pg.get_by_role('button', name='Reorder').click(); pg.get_by_role('button', name='Move down', exact=False).first.click(); pg.get_by_role('button', name='Done reordering').click()
    dlg.get_by_role('button', name='Done', exact=True).click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('scope-toast').count() == 1, 'toast appears after a reorder')
    pg.clock.fast_forward(9000); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('scope-toast').count() == 0, 'toast hides itself after 8 seconds')

    # ---- a logged day is read-only; Done without changes saves nothing
    card(pg, 'Wed').click(); pg.wait_for_timeout(200)
    before = json.dumps(store(pg, 'program:days')); pg.get_by_role('dialog').get_by_role('button', name='Done', exact=True).click(); pg.wait_for_timeout(200)
    check(json.dumps(store(pg, 'program:days')) == before and pg.get_by_test_id('scope-toast').count() == 0, 'Done with no change saves nothing and shows no toast')
    pg.get_by_role('button', name='Previous week').click(); pg.get_by_role('button', name='Previous week').click(); pg.wait_for_timeout(150)
    card(pg, 'Mon').click(); pg.wait_for_timeout(200)
    check('Logged' in pg.get_by_role('dialog').inner_text() and pg.get_by_role('dialog').get_by_role('button', name='Add exercise').count() == 0, 'a logged day is read-only')
    pg.get_by_role('dialog').get_by_role('button', name='Close', exact=True).click(); pg.wait_for_timeout(150)
    pg.get_by_role('button', name='Back to this week').click(); pg.wait_for_timeout(150)

    # ---- all weeks
    pg.get_by_test_id('week-title').click(); pg.wait_for_timeout(250)
    check(pg.get_by_role('button', name='Go to week 12').count() == 1, 'All weeks lists every week')
    pg.get_by_role('button', name='Add week').click(); pg.wait_for_timeout(250)
    check(pg.get_by_role('button', name='Go to week 13').count() == 1 and store(pg, 'program:phases')[2]['weeks'] == 5, 'Add week extends the last phase')
    pg.get_by_role('button', name='Remove last week').click(); pg.wait_for_timeout(250)
    check(pg.get_by_role('button', name='Go to week 13').count() == 0, 'Remove last week takes it away')
    pg.get_by_role('button', name='Go to week 6').click(); pg.wait_for_timeout(250)
    check(pg.get_by_test_id('week-title').text_content().startswith('Week 6'), 'tapping a week jumps there')
    pg.get_by_role('button', name='Back to this week').click(); pg.wait_for_timeout(150)

    # ---- menu and the editors behind it
    pg.get_by_role('button', name='Program menu').click(); pg.wait_for_timeout(150)
    mt = pg.get_by_role('dialog').inner_text()
    check(all(s in mt for s in ['Phases & structure', 'Focus', 'Equipment', 'Routine mode', 'New program']), 'menu holds structure, focus, equipment, routine mode and new program')
    pg.get_by_role('dialog').get_by_text('Equipment', exact=True).click(); pg.wait_for_timeout(250)
    check(pg.get_by_text('Weight jump (progression hint)').count() == 1, 'Equipment opens Settings')
    pg.get_by_role('button', name='Cancel').first.click() if pg.get_by_role('button', name='Cancel').count() else pg.keyboard.press('Escape')
    pg.wait_for_timeout(200)
    check(not errs, 'no console or page errors' + (' -> ' + '; '.join(errs[:3]) if errs else ''))
    b.close()

# ---- Fix opens the Focus view; routine mode board
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    s2 = dict(seed); s2['settings:user'] = {**seed['settings:user'], 'focus': {'preset': 'Lower focus', 'dials': {}}}
    pg.goto('file://' + str(root / 'index.html'))
    pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", s2); pg.reload(); pg.wait_for_timeout(700)
    pg.get_by_text('Program', exact=True).last.click(); pg.wait_for_timeout(300)
    check('behind your aim' in pg.get_by_test_id('balance-strip').inner_text() and pg.get_by_role('button', name='Fix balance').count() == 1, 'a plan with gaps says so in plain words with a Fix button: ' + pg.get_by_test_id('balance-strip').inner_text().replace('\n', ' '))
    rb = pg.get_by_test_id('balance-strip').get_by_test_id('balance-ribbon')
    check(rb.get_by_role('button').count() == 10, 'the board strip shows a ten-segment balance ribbon')
    check(rb.get_by_role('button', name=re.compile('Behind$')).count() >= 1 and '\u25bc' in rb.inner_text(), 'behind groups carry a down arrow')
    check('\u25b2' in rb.inner_text() or rb.get_by_role('button', name=re.compile('On aim$')).count() >= 1, 'above groups carry an up arrow; on aim is plain')
    seg = rb.get_by_role('button', name=re.compile('Behind$')).first; nm = seg.get_attribute('aria-label').replace(' Behind', '')
    seg.click(); pg.wait_for_timeout(150)
    check(nm + ':' in rb.get_by_test_id('ribbon-caption').inner_text() and 'aim' in rb.get_by_test_id('ribbon-caption').inner_text(), 'tapping a segment explains it: ' + rb.get_by_test_id('ribbon-caption').inner_text())
    pg.get_by_role('button', name='Open Push A').click() if pg.get_by_role('button', name='Open Push A').count() else pg.get_by_role('button', name=re.compile('^Open ')).first.click(); pg.wait_for_timeout(300)
    dr = pg.get_by_role('dialog').get_by_test_id('balance-ribbon')
    check(dr.count() == 1 and dr.get_by_role('button').count() >= 10, 'the day sheet shows the ribbon too')
    dr.get_by_role('button', name='Open Balance').click(); pg.wait_for_timeout(350)
    check(pg.get_by_role('tab', name='Balance').get_attribute('aria-selected') == 'true' and pg.get_by_test_id('balance-view').count() == 1, 'Balance \u203a in the day sheet opens the Balance tab')
    pg.get_by_role('button', name='Close').click(); pg.wait_for_timeout(250)
    pg.get_by_role('button', name='Fix balance').click(); pg.wait_for_timeout(350)
    fx = pg.get_by_test_id('fix-view')
    check(fx.count() == 0 and pg.get_by_test_id('balance-view').count() == 1, 'Fix on the board opens the full Balance list')
    pg.get_by_role('button', name=re.compile('^Change aims')).click(); pg.wait_for_timeout(250)
    check(pg.get_by_test_id('focus-desc').count() == 1 and pg.get_by_test_id('focus-shape').count() == 1, 'Change aims in Focus opens Focus with the radar')
    b.close()
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    s3 = dict(seed); s3['settings:user'] = {**seed['settings:user'], 'mode': 'routine'}
    pg.goto('file://' + str(root / 'index.html'))
    pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", s3); pg.reload(); pg.wait_for_timeout(700)
    pg.get_by_text('Program', exact=True).last.click(); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('week-title').text_content().startswith('Routine') and pg.get_by_test_id('coach-line').count() == 0, 'routine mode: titled Routine, no coaching line')
    card(pg, 'Mon').click(); pg.wait_for_timeout(200)
    pg.get_by_role('button', name='Edit Flat Lever Bench Press').click(); pg.get_by_label('Sets for Flat Lever Bench Press').fill('3')
    pg.get_by_role('dialog').get_by_role('button', name='Done', exact=True).click(); pg.wait_for_timeout(250)
    tt = pg.get_by_test_id('scope-toast').inner_text()
    check('every week' in tt.lower() and 'This phase' not in tt and 'All phases' not in tt, 'routine toast offers Every week / This week only: ' + tt.replace('\n', ' '))
    check(not errs, 'no page errors in routine')
    b.close()
print('all passed' if not fails else f'{fails} failed'); sys.exit(1 if fails else 0)

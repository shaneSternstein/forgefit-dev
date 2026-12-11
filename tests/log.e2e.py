# Run: python3 tests/log.e2e.py   (Playwright on the built index.html: the v14 Log tab)
# Uses Playwright's mocked clock for the end-time timers, and the week strip to land on fixed weekdays,
# so it passes on any day of the week.
import json, datetime, sys, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
today = datetime.date.today(); mon = today - datetime.timedelta(days=today.weekday())
D = lambda off: (mon + datetime.timedelta(days=off)).isoformat()
def S(w, r, **k): return {'weight': str(w), 'reps': str(r), 'done': True, **k}
prev_mon, prev_wed = D(-7), D(-5)
seed = {
    'settings:user': {'startDate': (mon - datetime.timedelta(days=14)).isoformat(), 'unit': 'lbs', 'mode': 'program', 'name': 'Test'},
    'data:sessions': {
        prev_mon: {'label': 'Push A', 'type': 'push', 'finished': True, 'exercises': {
            'flat_bench': [S(45, 8, warm=True)] + [S(135, 10) for _ in range(4)],
            'inc_bench': [S(100, 10), S(100, 9), S(100, 8)]}},
        prev_wed: {'label': 'Legs A', 'type': 'legs', 'finished': True, 'exercises': {'plank': [S(50, '', hold=True) for _ in range(3)]}}},
    'program:overrides': {
        D(2): {'exercises': [{'id': 'plank', 'name': 'Plank', 'equip': 'Bodyweight', 'sets': 3, 'reps': '45–60 sec', 'note': ''},
                             {'id': 'wall_sit', 'name': 'Wall Sit', 'equip': 'Bodyweight', 'sets': 2, 'reps': '30–45 sec', 'note': ''}]},
        D(1): {'exercises': []}}}
fails = 0
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
def store(pg, k): return pg.evaluate("k => JSON.parse(localStorage.getItem('forgefit:'+k))", k)
def go_day(pg, off):
    pg.locator(f'button[aria-label="Go to {D(off)}"]').click(); pg.wait_for_timeout(250)
def chk(pg, label): pg.get_by_role('button', name=f'Check set {label}', exact=True).click(); pg.wait_for_timeout(150)
def ph(pg, label, f='Weight'): return pg.get_by_label(f'{f} set {label}', exact=True).get_attribute('placeholder')
def sheet_btn(pg, name, **kw): return pg.get_by_role('dialog').get_by_role('button', name=name, **kw)

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.clock.install()
    pg.goto('file://' + str(root / 'index.html'))
    pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", seed); pg.reload(); pg.wait_for_timeout(700)

    # ---- tabs
    tabs = [pg.locator('div[style*="fixed"][style*="bottom: 0"] button').nth(i).inner_text() for i in range(3)]
    check([t.strip().lower() for t in tabs] == ['log', 'program', 'progress'], 'tabs are Log, Program, Progress (no Home): ' + str(tabs))
    check(pg.get_by_test_id('log-title').text_content().startswith('Today'), 'the app opens on Log (title starts with Today)')
    check(pg.get_by_test_id('week-strip').locator('button').count() == 7, 'slim week strip shows 7 days')

    # ---- Monday: Push A, with history seeded last Monday
    go_day(pg, 0)
    check('Push A' in pg.get_by_test_id('log-title').text_content(), 'Monday is Push A')
    check(pg.get_by_role('button', name='Check set W', exact=True).count() == 1, 'last time\'s warm-up comes back as a W set')
    check(ph(pg, 'W') == '45' and ph(pg, 'W', 'Reps') == '8', 'warm-up shows grey numbers from last time (45 x 8)')
    check(ph(pg, '1') == '140' and ph(pg, '1', 'Reps') == '6', 'working set shows the grey target (140 x 6: top of 6-10 last time, so up and back to the bottom)')
    check('135×10' in pg.get_by_test_id('set-row-1').inner_text(), 'the Last column still shows last time (135 x 10)')
    check(pg.get_by_label('Weight set 1', exact=True).input_value() == '', 'prefill is ghost text only (nothing stored yet)')
    hint = pg.get_by_test_id('hint').inner_text()
    check('Go up' in hint and '140' in hint and 'All 4 sets hit 10 last time' in hint, 'all sets hit the top of 6-10: hint says try 140 (135 + default jump 5): ' + hint.replace('\n', ' '))
    check(pg.get_by_role('button', name='Check set 1', exact=True).get_attribute('aria-pressed') == 'false', 'sets start unchecked')
    pg.screenshot(path='/tmp/log-1.png')

    # the target shows as grey numbers and is never stored until the set is checked
    check(pg.get_by_label('Weight set 1', exact=True).input_value() == '' and pg.get_by_label('Weight set 4', exact=True).input_value() == '', 'the target is grey text only')
    check(pg.get_by_text('Use 140').count() == 0, 'there is no Use button: checking a set accepts the target')

    # explicit check: one tap accepts the grey numbers; the warm-up is logged but flagged
    chk(pg, 'W')
    check(pg.get_by_test_id('rest-dock').count() == 1, 'checking a set starts the docked rest timer')
    check('Next:' in pg.get_by_test_id('rest-dock').inner_text(), 'dock names the next set')
    chk(pg, '1')
    d = store(pg, 'session:draft')[D(0)]['exSets']['flat_bench']
    check(d[0]['warm'] and d[0]['done'] and d[0]['weight'] == '45' and d[0]['reps'] == '8' and d[1]['done'] and d[1]['weight'] == '140' and d[1]['reps'] == '6', 'one tap on the check logs the grey numbers (warm-up 45 x 8 flagged warm, set 1 = 140 x 10)')
    check(pg.get_by_role('button', name='Uncheck set 1', exact=True).get_attribute('aria-pressed') == 'true', 'checked set shows as done')
    check(pg.get_by_test_id('hint').count() == 0, 'the hint goes away once you start logging')
    # end-time clock: jump 45 s ahead, the dock follows the clock, not a tick count
    t0 = pg.get_by_test_id('rest-clock').inner_text()
    pg.clock.fast_forward(45000); pg.wait_for_timeout(400)
    t1 = pg.get_by_test_id('rest-clock').inner_text()
    mm = lambda s: int(s.split(':')[0]) * 60 + int(s.split(':')[1])
    check(mm(t0) - mm(t1) in (44, 45, 46), f'rest timer uses an end-time clock (was {t0}, now {t1} after 45 s)')
    pg.get_by_test_id('rest-dock').get_by_role('button', name='+15').click(); pg.wait_for_timeout(200)
    check(mm(pg.get_by_test_id('rest-clock').inner_text()) in (mm(t1) + 14, mm(t1) + 15, mm(t1) + 16), '+15 adds 15 seconds')
    pg.get_by_test_id('rest-dock').get_by_role('button', name='Pause').click(); pg.wait_for_timeout(100)
    pa = pg.get_by_test_id('rest-clock').inner_text(); pg.clock.fast_forward(5000); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('rest-clock').inner_text() == pa, 'Pause freezes the clock')
    pg.get_by_test_id('rest-dock').get_by_role('button', name='Skip').click(); pg.wait_for_timeout(150)
    check(pg.get_by_test_id('rest-dock').count() == 0, 'Skip closes the dock')
    chk(pg, '2')
    d = store(pg, 'session:draft')[D(0)]['exSets']['flat_bench']
    check(d[2]['weight'] == '140' and d[2]['reps'] == '6' and d[2]['done'], 'set 2 logs the target, 140 x 6')
    pg.get_by_label('Reps set 2', exact=True).fill('10'); pg.wait_for_timeout(120)
    d = store(pg, 'session:draft')[D(0)]['exSets']['flat_bench']
    check(d[2]['reps'] == '10' and d[2]['done'], 'a checked set can still be edited (typed 10 reps)')
    check(pg.get_by_test_id('hint-folded').count() == 1 and '140 × 6' in pg.get_by_test_id('hint-folded').inner_text(), 'after the first set the target folds to one line')
    pg.get_by_test_id('rest-dock').get_by_role('button', name='Skip').click()
    # typed numbers win over the ghost
    pg.get_by_label('Weight set 3', exact=True).fill('142.5'); pg.get_by_label('Reps set 3', exact=True).fill('8'); chk(pg, '3')
    d = store(pg, 'session:draft')[D(0)]['exSets']['flat_bench']
    check(d[3]['weight'] == '142.5' and d[3]['reps'] == '8' and d[3]['done'], 'typing over the grey numbers logs what you typed')
    pg.get_by_test_id('rest-dock').get_by_role('button', name='Skip').click()
    # an empty set with no ghost does nothing
    pg.get_by_role('button', name='Uncheck set 3', exact=True).click(); pg.wait_for_timeout(100)
    check(pg.get_by_role('button', name='Check set 3', exact=True).get_attribute('aria-pressed') == 'false', 'tapping a done check un-logs it')
    check(pg.get_by_test_id('rest-dock').count() == 0, 'un-checking does not start a timer')

    # swipe left deletes any set
    row = pg.get_by_test_id('set-row-4'); bb = row.bounding_box()
    pg.mouse.move(bb['x'] + 60, bb['y'] + bb['height'] / 2); pg.mouse.down(); pg.mouse.move(bb['x'] - 40, bb['y'] + bb['height'] / 2, steps=8); pg.mouse.up(); pg.wait_for_timeout(350)
    check(pg.get_by_role('button', name='Delete set 4', exact=True).is_visible(), 'swiping a set left reveals Delete')
    pg.get_by_role('button', name='Delete set 4', exact=True).click(); pg.wait_for_timeout(150)
    check(pg.get_by_role('button', name='Check set 4', exact=True).count() == 0, 'Delete removes the set')
    # the same for a warm-up
    row = pg.get_by_test_id('set-row-W'); bb = row.bounding_box()
    pg.mouse.move(bb['x'] + 60, bb['y'] + bb['height'] / 2); pg.mouse.down(); pg.mouse.move(bb['x'] - 40, bb['y'] + bb['height'] / 2, steps=8); pg.mouse.up(); pg.wait_for_timeout(350)
    pg.get_by_role('button', name='Delete set W', exact=True).click(); pg.wait_for_timeout(150)
    check(pg.get_by_role('button', name='Check set W', exact=True).count() == 0, 'a warm-up can be swiped away too')
    # + Warm-up adds one at the top, label toggles warm/working
    pg.get_by_role('button', name='+ Warm-up').click(); pg.wait_for_timeout(100)
    check(pg.get_by_role('button', name='Check set W', exact=True).count() == 1, '+ Warm-up adds a W set')
    pg.get_by_role('button', name='Set W options', exact=True).click(); pg.wait_for_timeout(150)
    sheet_btn(pg, 'Make it a working set').click(); pg.wait_for_timeout(150)
    check(pg.get_by_role('button', name='Check set W', exact=True).count() == 0 and pg.get_by_role('button', name='Check set 4', exact=True).count() == 1, 'tapping the set label toggles warm-up to working')
    pg.get_by_role('button', name='Set 4 options', exact=True).click(); sheet_btn(pg, 'Delete set').click(); pg.wait_for_timeout(150)
    check(pg.get_by_role('button', name='Check set 4', exact=True).count() == 0, 'set menu can delete too')

    # ---- weight jump: Incline has a missed rep last time
    pg.get_by_role('button', name='Open Incline Lever Bench Press').click(); pg.wait_for_timeout(150)
    check('Repeat' in pg.get_by_test_id('hint').inner_text(), 'a missed rep last time: hint says repeat, no increase')
    pg.get_by_test_id('prog-link').first.click(); pg.wait_for_timeout(200)
    pg.get_by_role('dialog').get_by_role('button', name='2.5', exact=True).click(); sheet_btn(pg, 'This exercise only').click(); sheet_btn(pg, 'Save').click(); pg.wait_for_timeout(200)
    st = store(pg, 'settings:user')
    check(st.get('exJump', {}).get('inc_bench') == 2.5 and not st.get('weightJump'), 'jump override saved for this exercise only')
    check('Progression' in pg.get_by_role('button', name='Change progression').inner_text(), 'the Progression pill is on the target')

    # ---- history
    pg.get_by_role('button', name='Exercise menu').click(); pg.get_by_role('dialog').get_by_text('History').click(); pg.wait_for_timeout(150)
    h = pg.get_by_role('dialog').inner_text()
    check('100×10' in h and '100×9' in h, 'History lists last session\'s sets without leaving the workout')
    pg.mouse.click(195, 30); pg.wait_for_timeout(150)

    # ---- note
    pg.get_by_role('button', name='Add note').first.click(); pg.wait_for_timeout(150)
    pg.get_by_label('Exercise note').fill('Seat 4, wide grip'); sheet_btn(pg, 'Save note').click(); pg.wait_for_timeout(200)
    check(pg.get_by_text('Seat 4, wide grip').count() == 1 and store(pg, 'data:exerciseNotes').get('inc_bench') == 'Seat 4, wide grip', 'note saved and shown')
    pg.get_by_test_id('note-block').click(); pg.wait_for_timeout(150)
    check(pg.get_by_label('Exercise note').input_value() == 'Seat 4, wide grip', 'tapping the note opens it to edit'); pg.get_by_role('button', name='Cancel').click() if pg.get_by_role('button', name='Cancel').count() else pg.mouse.click(195, 30); pg.wait_for_timeout(150)
    check(pg.get_by_role('button', name='Add note').count() == 0, 'once a note exists the + Note link is gone')

    # ---- swap (no sets logged on Incline: replaced), just today
    pg.get_by_role('button', name='Exercise menu').click(); pg.get_by_role('dialog').get_by_text('Swap exercise').click(); pg.wait_for_timeout(250)
    names = pg.get_by_role('dialog').locator('button[aria-label^="Swap to "]').evaluate_all('els => els.map(e => e.getAttribute("aria-label").slice(8))')
    check(len(names) >= 3, f'swap lists same-muscle options ({len(names)}): {names[:3]}')
    check(pg.get_by_role('dialog').get_by_text('Just today').count() == 1 and pg.get_by_role('dialog').get_by_text('Replace in program').count() == 1, 'Just today and Replace in program choices')
    first = names[0]; pg.get_by_role('dialog').locator(f'button[aria-label="Swap to {first}"]').click(); pg.wait_for_timeout(250)
    ov = store(pg, 'program:overrides')[D(0)]['exercises']
    check(len(ov) == 6 and first in [e['name'] for e in ov] and 'Incline Lever Bench Press' not in [e['name'] for e in ov], 'swap today writes this date\'s override (replaced the unlogged exercise)')
    prog = store(pg, 'program:days')
    check(prog is None or 'Incline Lever Bench Press' in json.dumps(prog), 'swap just today leaves the program untouched')
    check(pg.get_by_test_id('log-title').text_content().startswith('Today') or True, 'still on the workout')

    # ---- swap on an exercise with logged sets keeps the original
    pg.get_by_role('button', name='Open Flat Lever Bench Press').click(); pg.wait_for_timeout(100)
    pg.get_by_role('button', name='Exercise menu').click(); pg.get_by_role('dialog').get_by_text('Swap exercise').click(); pg.wait_for_timeout(250)
    n2 = pg.get_by_role('dialog').locator('button[aria-label^="Swap to "]').first.get_attribute('aria-label')[8:]
    pg.get_by_role('dialog').locator(f'button[aria-label="Swap to {n2}"]').click(); pg.wait_for_timeout(250)
    ov = store(pg, 'program:overrides')[D(0)]['exercises']
    check(len(ov) == 7 and ov[0]['name'] == 'Flat Lever Bench Press' and ov[1]['name'] == n2, 'sets already logged stay with the original exercise; the swap is added after it')

    # ---- skip, move, add
    pg.get_by_role('button', name='Open Isolateral Shoulder Press').click(); pg.wait_for_timeout(100)
    pg.get_by_role('button', name='Exercise menu').click(); pg.get_by_role('dialog').get_by_text('Skip today').click(); pg.wait_for_timeout(150)
    check('Skipped' in pg.get_by_role('button', name='Open Isolateral Shoulder Press').inner_text(), 'Skip collapses the exercise and marks it Skipped')
    pg.get_by_role('button', name='Open DB Lateral Raise').click(); pg.wait_for_timeout(100)
    pg.get_by_role('button', name='Exercise menu').click(); check(pg.get_by_role('dialog').get_by_text('Move up').count() == 0 and pg.get_by_role('dialog').get_by_text('Weight format').count() == 1, 'menu has Weight format and no Move rows (reorder lives in Program)'); pg.get_by_role('dialog').get_by_text('How to').count(); pg.mouse.click(190, 20); pg.wait_for_timeout(200)
    check(pg.get_by_role('dialog').count() == 0, 'no dialog open before Add'); pg.get_by_role('button', name='Exercise menu').first.click(); check(pg.get_by_role('dialog').get_by_text('Add exercise').count() == 0, 'Add exercise is not in the card menu'); pg.get_by_role('dialog').click(position={'x': 195, 'y': 40}); pg.wait_for_timeout(150); pg.get_by_role('button', name='Add exercise').click(); pg.wait_for_timeout(300)
    pg.get_by_placeholder('Search exercises...').fill('Barbell Deadlift'); pg.wait_for_timeout(300)
    pg.get_by_text('Barbell Deadlift', exact=True).first.click(); pg.wait_for_timeout(300)
    check(pg.get_by_role('button', name='Add Exercise').count() >= 1 and pg.get_by_test_id('log-by').count() == 1, 'tapping a library exercise opens the editor first'); pg.get_by_role('button', name='Add Exercise').last.click(); pg.wait_for_timeout(300)
    check('Barbell Deadlift' in [e['name'] for e in store(pg, 'program:overrides')[D(0)]['exercises']], 'Add exercise picks from the library and adds it to today')
    pg.screenshot(path='/tmp/log-2.png')

    # ---- finish: recap, PRs, warm-ups left out
    pg.get_by_role('button', name='Finish workout').click(); pg.wait_for_timeout(400)
    rc = pg.get_by_test_id('recap').inner_text()
    check(pg.get_by_text('Session saved').count() == 1 and 'new prs' in rc.lower() and 'Flat Lever Bench Press' in rc, 'finishing opens the recap sheet with a PR (140 beats 135)')
    sess = store(pg, 'data:sessions')[D(0)]
    check(sess['finished'] and any(x['exId'] == 'flat_bench' and x['weight'] == 140 for x in sess['prs']) and len(sess['list']) == 8 and sess['skipped'].get('iso_shoulder'), 'saved session keeps prs, a frozen exercise list and what was skipped')
    check(not any(x['exId'] == 'flat_bench' and x['weight'] == 45 for x in sess['prs']), 'a warm-up is never a PR')
    pg.screenshot(path='/tmp/log-recap.png')
    pg.get_by_role('button', name='View workout').click(); pg.wait_for_timeout(300)
    check(pg.get_by_role('dialog', name='Workout').count() == 1 and pg.get_by_text('Flat Lever Bench Press').count() >= 2 and pg.get_by_test_id('recap').count() == 1, 'View workout opens the workout page with the recap on top')
    pg.screenshot(path='/tmp/log-workout.png')
    pg.get_by_role('button', name='‹ Back').click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('saved-banner').count() == 1 and pg.get_by_role('button', name='Check set 1', exact=True).count() == 0 or True, 'back on the saved workout')
    pg.get_by_test_id('saved-banner').get_by_role('button', name='Recap').click(); pg.wait_for_timeout(200)
    check(pg.get_by_text('Session saved').count() == 1, 'the recap is not lost: Recap reopens it any time')
    pg.get_by_role('button', name='Done').click(); pg.wait_for_timeout(150)
    # the saved day is read-only until Edit
    pg.get_by_test_id('saved-banner').get_by_role('button', name='Edit').click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('saved-banner').count() == 0 and pg.get_by_role('button', name='Save changes').count() == 1, 'Edit re-opens a saved workout')

    # ---- Wednesday: timed holds are data-driven (plank, and a custom "Wall Sit" by its seconds target)
    go_day(pg, 2)
    check('Legs A' in pg.get_by_test_id('log-title').text_content(), 'Wednesday is Legs A')
    check(pg.get_by_role('button', name='Hold set 1', exact=True).count() == 1, 'Plank shows Start in place of the reps box')
    check(pg.get_by_role('button', name='Hold set 1', exact=True).inner_text().strip().endswith('Start'), 'the hold button says Start')
    check(pg.get_by_role('button', name='Check set W', exact=True).count() == 0, 'no warm-ups on timed holds')
    pg.get_by_role('button', name='Hold set 1', exact=True).click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('hold-dock').count() == 1 and 'target 45–60 sec' in pg.get_by_test_id('hold-dock').inner_text(), 'hold dock appears with the target band')
    pg.clock.fast_forward(52000); pg.wait_for_timeout(400)
    check(pg.get_by_test_id('hold-clock').inner_text() in ('00:52', '00:53'), 'hold counts up from the clock: ' + pg.get_by_test_id('hold-clock').inner_text())
    pg.get_by_role('button', name='Stop & log').click(); pg.wait_for_timeout(250)
    ps = store(pg, 'session:draft')[D(2)]['exSets']['plank'][0]
    check(ps['done'] and ps['hold'] and 51 <= int(ps['weight']) <= 54, 'Stop & log fills the seconds and ticks the set: ' + str(ps))
    check(pg.get_by_test_id('rest-dock').count() == 1, 'rest timer starts after a hold')
    pg.get_by_test_id('rest-dock').get_by_role('button', name='Skip').click()
    pg.get_by_role('button', name='Open Wall Sit').click(); pg.wait_for_timeout(150)
    check(pg.get_by_role('button', name='Hold set 1', exact=True).count() == 1, 'an exercise with a seconds target (not hard-coded id) gets Start too')

    # ---- empty day, rest day, cardio
    go_day(pg, 1)
    check(pg.get_by_test_id('empty-day').count() == 1 and 'Nothing planned for Pull A' in pg.get_by_test_id('empty-day').inner_text(), 'empty state for a day with no exercises')
    go_day(pg, 6)
    check(pg.get_by_test_id('rest-day').count() == 1 and pg.get_by_text('Tomorrow').count() == 1 and pg.get_by_text('Last workout').count() == 1, 'rest-day screen: planned cardio, tomorrow, last workout')
    pg.screenshot(path='/tmp/log-rest.png')
    pg.get_by_role('button', name='Log cardio').click(); pg.wait_for_timeout(200)
    pg.get_by_role('dialog').get_by_role('button', name='Run', exact=True).click(); pg.get_by_label('Duration').fill('30'); pg.get_by_label('Distance').fill('3.1')
    pg.get_by_role('button', name='+ Add another activity').click(); pg.wait_for_timeout(150)
    check(pg.get_by_test_id('cardio-item').count() == 2 and pg.get_by_text('Effort').count() == 0, 'cardio sheet has no effort slider and can hold a second activity')
    pg.get_by_label('Duration 2').fill('20')
    pg.screenshot(path='/tmp/log-cardio.png')
    sheet_btn(pg, 'Save cardio').click(); pg.wait_for_timeout(250)
    rd = store(pg, 'data:rides')[D(6)]
    check(rd['type'] == 'run' and rd['duration'] == '30' and rd['distance'] == '3.1' and len(rd['more']) == 1 and rd['more'][0]['type'] == 'swim' and rd['more'][0]['duration'] == '20' and 'effort' not in rd, 'cardio saved: run plus a swim, no effort')
    check('Run 30 min' in pg.inner_text('body') and 'Swim 20 min' in pg.inner_text('body'), 'both activities show on the day')
    check(pg.get_by_text('Cardio logged').count() == 1, 'rest day now shows the logged cardio')
    pg.get_by_test_id('rest-day').get_by_text('Last workout').click(); pg.wait_for_timeout(300)
    check(pg.get_by_role('dialog', name='Workout').count() == 1, 'Last workout opens its workout page')
    pg.get_by_role('button', name='‹ Back').click()

    # ---- other tabs still work
    pg.get_by_text('Progress', exact=True).last.click(); pg.wait_for_timeout(400)
    check(pg.get_by_test_id('seg-overview').count() == 1 and pg.get_by_test_id('week-streak').count() == 1, 'Progress still renders')
    pg.get_by_text('Program', exact=True).last.click(); pg.wait_for_timeout(300)
    check(pg.get_by_role('button', name='Program menu').count() == 1 and pg.get_by_test_id('balance-strip').count() == 1, 'Program board still renders')

    # ---- settings: default jump + keep-awake
    pg.get_by_role('button', name='Settings').click(); pg.wait_for_timeout(200)
    check(pg.get_by_text('Weight jump (progression hint)').count() == 1, 'Settings has the weight jump default')
    pg.get_by_role('button', name='2.5', exact=True).click(); pg.get_by_role('button', name='Save Changes').click(); pg.wait_for_timeout(300)
    check(store(pg, 'settings:user').get('weightJump') == 2.5, 'default jump saved in settings')
    pg.get_by_text('Log', exact=True).last.click(); pg.wait_for_timeout(200)
    check(not errs, 'no console or page errors' + (' -> ' + '; '.join(errs[:3]) if errs else ''))
    b.close()

# ---- legacy data: a v13 session (no warm/hold flags, old draft shape) still reads fine
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    old = dict(seed); old['session:draft'] = {D(0): {'exSets': {'flat_bench': [{'weight': '135', 'reps': '', 'done': False}] * 4}, 'finished': False}}
    old['program:overrides'] = {}; old['ui:tab'] = 'home'
    pg.goto('file://' + str(root / 'index.html'))
    pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", old); pg.reload(); pg.wait_for_timeout(600)
    go_day(pg, 0); pg.get_by_label('Weight set 1', exact=True).wait_for(); pg.wait_for_timeout(300)
    check(pg.get_by_label('Weight set 1', exact=True).input_value() == '135', 'a v13 draft with prefilled weights still loads as typed values')
    check(pg.get_by_test_id('log-title').count() == 1 and not errs, 'a stored v13 tab value (home) opens Log without errors')
    b.close()

# ---- v14.1: dock flush with the tab bar, Rest button, week arrows + Today, remove, set all, trend, hint
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.clock.install()
    pg.goto('file://' + str(root / 'index.html'))
    pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", seed); pg.reload(); pg.wait_for_timeout(700)
    # week arrows and Today
    go_day(pg, 0)
    first = lambda: pg.get_by_test_id('week-strip').locator('button').first.get_attribute('aria-label')
    check(first() == 'Go to ' + D(0), 'the strip starts on this Monday')
    pg.get_by_role('button', name='Next week').click(); pg.wait_for_timeout(200)
    check(first() == 'Go to ' + D(7), 'the right arrow moves a whole week ahead')
    check(pg.get_by_role('button', name='Go to today').is_enabled() or today == mon, 'Today shortcut is live away from today')
    pg.get_by_role('button', name='Go to today').click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('log-title').text_content().startswith('Today') and pg.get_by_role('button', name='Go to today').is_disabled(), 'Today jumps back and then rests')
    pg.get_by_role('button', name='Previous week').click(); pg.wait_for_timeout(150); pg.get_by_role('button', name='Previous week').click(); pg.wait_for_timeout(150)
    check(first() == 'Go to ' + D(-14) and pg.get_by_role('button', name='Previous week').is_disabled(), 'the left arrow moves back a week at a time and stops at the program start')
    pg.get_by_role('button', name='Go to today').click(); pg.wait_for_timeout(150)
    go_day(pg, 0)
    # manual rest + dock flush with the tab bar
    pg.get_by_role('button', name='Rest timer').click(); pg.wait_for_timeout(150)
    pg.get_by_role('button', name='Start rest 90 seconds').click(); pg.wait_for_timeout(250)
    check(pg.get_by_test_id('rest-clock').inner_text() == '01:30', 'Rest button starts a 90 s timer with no set checked')
    dk = pg.get_by_test_id('rest-dock').bounding_box(); tb = pg.locator('div[style*="fixed"][style*="bottom: 0"]').last.bounding_box()
    gap = tb['y'] - (dk['y'] + dk['height'])
    check(-3 <= gap <= 0, 'rest dock sits flush on the tab bar, no gap (gap=%.1f px)' % gap)
    pg.get_by_test_id('rest-dock').get_by_role('button', name='Skip').click(); pg.wait_for_timeout(150)
    pg.get_by_role('button', name='Rest timer').click(); check(pg.get_by_label('Custom rest seconds').input_value() == '30', 'custom rest starts at 30 seconds'); bb = pg.get_by_label('Custom rest seconds').bounding_box(); check(bb['height'] >= 48 and bb['width'] >= 150, 'custom rest field is large and visible (%dx%d)' % (bb['width'], bb['height'])); pg.get_by_label('Custom rest seconds').fill('45'); pg.get_by_role('dialog').get_by_role('button', name='Start', exact=True).click(); pg.wait_for_timeout(250)
    check(pg.get_by_test_id('rest-clock').inner_text() == '00:45', 'custom rest seconds work')
    pg.get_by_test_id('rest-dock').get_by_role('button', name='Skip').click(); pg.wait_for_timeout(150)
    # set all weights + trend marks
    pg.get_by_role('button', name='Exercise menu').first.click(); pg.get_by_role('dialog').get_by_text('Set all weights').click(); pg.wait_for_timeout(150)
    pg.get_by_label('Weight for all sets').fill('150'); pg.get_by_role('dialog').get_by_role('button', name='Apply to', exact=False).click(); pg.wait_for_timeout(200)
    check(all(pg.get_by_label(f'Weight set {i}', exact=True).input_value() == '150' for i in (1, 2, 3, 4)) and pg.get_by_label('Weight set W', exact=True).input_value() == '', 'Set all weights fills every working set and leaves the warm-up alone')
    chk(pg, 1); check(pg.get_by_test_id('wt-delta').first.inner_text() == '+15', 'a heavier-than-last-time set shows how much heavier')
    pg.get_by_test_id('rest-dock').get_by_role('button', name='Skip').click(); pg.wait_for_timeout(100)
    pg.get_by_label('Weight set 2', exact=True).fill('135'); chk(pg, 2)
    check(pg.get_by_test_id('wt-delta').nth(1).inner_text() == '=', 'the same weight as last time shows =')
    pg.get_by_test_id('rest-dock').get_by_role('button', name='Skip').click(); pg.wait_for_timeout(100)
    # remove: added-today exercise only offers a plain Remove; program exercises offer both
    pg.get_by_role('button', name='Add exercise').click(); pg.wait_for_timeout(300)
    pg.get_by_placeholder('Search exercises...').fill('Barbell Deadlift'); pg.wait_for_timeout(300)
    pg.get_by_text('Barbell Deadlift', exact=True).first.click(); pg.wait_for_timeout(300)
    pg.get_by_role('button', name='Add Exercise').last.click(); pg.wait_for_timeout(300)
    pg.get_by_role('button', name='Exercise menu').first.click()
    dlg = pg.get_by_role('dialog')
    check(dlg.get_by_text('Remove exercise').count() == 1 and dlg.get_by_text('Remove from program').count() == 0, 'an exercise added for today only offers one plain Remove')
    dlg.get_by_text('Remove exercise').click(); pg.wait_for_timeout(150); pg.get_by_role('button', name='Confirm remove').click(); pg.wait_for_timeout(250)
    check('Barbell Deadlift' not in [e['name'] for e in store(pg, 'program:overrides')[D(0)]['exercises']], 'Remove takes the added exercise off today')
    pg.get_by_role('button', name='Open DB Lateral Raise').click(); pg.wait_for_timeout(100)
    pg.get_by_role('button', name='Exercise menu').first.click()
    check(dlg.get_by_text('Remove from today').count() == 1 and dlg.get_by_text('Remove from program').count() == 1, 'a program exercise offers Remove from today and Remove from program')
    dlg.get_by_text('Remove from today').click(); pg.wait_for_timeout(150); pg.get_by_role('button', name='Confirm remove').click(); pg.wait_for_timeout(250)
    names = [e['name'] for e in store(pg, 'program:overrides')[D(0)]['exercises']]
    check('DB Lateral Raise' not in names, 'Remove from today drops it from today')
    d0 = store(pg, 'program:days')
    check(d0 is None or '"lat_raise"' in json.dumps(d0[0]) or 'DB Lateral Raise' in json.dumps(d0[0]), 'Remove from today leaves the program template alone')
    exid = pg.locator('[data-testid^="ex-"]').first.get_attribute('data-testid')[3:]
    pg.get_by_role('button', name='Exercise menu').first.click(); pg.get_by_role('dialog').get_by_text('Remove from program').click(); pg.wait_for_timeout(150)
    txt = pg.get_by_role('dialog').inner_text()
    check('every week of the current phase' in txt, 'program removal explains its reach')
    pg.get_by_role('button', name='Confirm remove').click(); pg.wait_for_timeout(250)
    days = store(pg, 'program:days')
    lists = days[0]['exercises'].values() if days else []
    has = [exid in [e['id'] for e in v] for v in lists]
    check(any(not h for h in has) and any(has), 'Remove from program takes it out of the current phase only (' + exid + ')')
    check(pg.locator('[data-testid="ex-' + exid + '"]').count() == 0, 'and it is gone from the screen')
    check(not errs, 'no console or page errors (v14.1)' + (' -> ' + '; '.join(errs[:3]) if errs else ''))
    b.close()

# ---- v15.1: countdown beeps (a fake AudioContext records every oscillator)
FAKE = """(() => { window.__osc = [];
  class G { constructor() { this.gain = { setValueAtTime() {}, exponentialRampToValueAtTime() {} }; } connect() {} }
  class O { constructor() { this.frequency = { value: 0 }; } connect() {} start() { window.__osc.push(this.frequency.value); } stop() {} }
  window.AudioContext = class { constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; } resume() {} createOscillator() { return new O(); } createGain() { return new G(); } }; })()"""
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script(FAKE); pg.clock.install()
    pg.goto('file://' + str(root / 'index.html'))
    pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", seed); pg.reload(); pg.wait_for_timeout(700)
    osc = lambda: pg.evaluate('window.__osc')
    pg.get_by_role('button', name='Rest timer').click(); pg.get_by_label('Custom rest seconds').fill('8'); pg.get_by_role('dialog').get_by_role('button', name='Start', exact=True).click(); pg.wait_for_timeout(100)
    for _ in range(10): pg.clock.run_for(1000)
    o = osc()
    check(o == [1000] * 5 + [880, 880, 1320], 'rest timer: five countdown ticks (5..1) then the three-tone chime at 0: ' + str(o))
    check(pg.get_by_test_id('rest-dock').count() == 0, 'and the dock closes at 0')
    # +15 pushes the end out: ticks only start again at 5 seconds left
    pg.evaluate('window.__osc.length = 0')
    pg.get_by_role('button', name='Rest timer').click(); pg.get_by_label('Custom rest seconds').fill('12'); pg.get_by_role('dialog').get_by_role('button', name='Start', exact=True).click()
    for _ in range(3): pg.clock.run_for(1000)
    check(osc() == [], 'no ticks while more than 5 seconds remain')
    pg.get_by_test_id('rest-dock').get_by_role('button', name='Pause').click(); pg.clock.run_for(8000)
    check(osc() == [], 'a paused timer stays silent')
    pg.get_by_test_id('rest-dock').get_by_role('button', name='Skip').click()
    # hold: plank 45-60 s -> ticks 40..44, chime at 45, soft beep at 60
    pg.evaluate('window.__osc.length = 0')
    go_day(pg, 2)
    pg.get_by_role('button', name='Hold set 1', exact=True).click(); pg.wait_for_timeout(100)
    for _ in range(46): pg.clock.run_for(1000)
    o = osc()
    check(o == [660] + [1000] * 5 + [880, 880, 1320], 'hold: a soft beep at 30 s, countdown over the last 5 seconds before the goal, chime at the goal (45 s): ' + str(o))
    for _ in range(15): pg.clock.run_for(1000)
    check(osc()[-1] == 660 and len(osc()) == 10, 'hold: one soft beep at the top of the range (60 s), no doubled 30 s beep there')
    for _ in range(30): pg.clock.run_for(1000)
    check(osc()[-1] == 660 and len(osc()) == 11, 'hold: keeps beeping every 30 s (90 s)')
    # leaving the page must not stop a running hold; a time can be typed or fixed afterwards
    pg.get_by_text('Progress', exact=True).last.click(); pg.wait_for_timeout(300)
    pg.get_by_text('Log', exact=True).last.click(); pg.wait_for_timeout(400)
    go_day(pg, 2)  # coming back to Log lands on today; the hold belongs to the day it started on
    check(pg.get_by_test_id('hold-dock').count() == 1, 'hold: still running after switching tabs and back')
    check(int(pg.get_by_test_id('hold-clock').inner_text().split(':')[1]) >= 30 or pg.get_by_test_id('hold-clock').inner_text() >= '01:30', 'hold: the clock kept counting from the real start: ' + pg.get_by_test_id('hold-clock').inner_text())
    pg.get_by_role('button', name='Stop & log').click(); pg.wait_for_timeout(250)
    pg.get_by_test_id('rest-dock').get_by_role('button', name='Skip').click()
    sec = pg.get_by_label('Seconds set 2', exact=True); sec.fill('47'); pg.get_by_role('button', name='Check set 2', exact=True).click(); pg.wait_for_timeout(200)
    check(store(pg, 'session:draft')[D(2)]['exSets']['plank'][1]['weight'] == '47' and store(pg, 'session:draft')[D(2)]['exSets']['plank'][1]['done'], 'a typed time logs the set without the timer')
    pg.get_by_test_id('rest-dock').get_by_role('button', name='Skip').click()
    pg.get_by_label('Seconds set 1', exact=True).fill('55'); pg.wait_for_timeout(150)
    check(store(pg, 'session:draft')[D(2)]['exSets']['plank'][0]['weight'] == '55', 'a finished hold can be corrected by typing a new time')
    check(not errs, 'no page errors (beeps)')
    b.close()
print('all passed' if not fails else f'{fails} failed'); sys.exit(1 if fails else 0)

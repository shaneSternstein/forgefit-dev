# Run: python3 tests/move.e2e.py   (Move session and Train today on Log, undo, persistence, every-week scope, Program entry)
import json, pathlib
from playwright.sync_api import sync_playwright
from datetime import datetime
root = pathlib.Path(__file__).resolve().parent.parent
fails = 0
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
ex = lambda i, n: {'id': i, 'name': n, 'equip': 'Barbell', 'sets': 3, 'reps': '8-10', 'note': ''}
def D(i, label, t, dow, exs): return {'id': i, 'label': label, 'type': t, 'dayOfWeek': dow, 'exercises': exs}
rest = lambda i, dow: {'id': 'rest_%d' % i, 'label': 'Rest', 'type': 'rest', 'dayOfWeek': dow, 'exercises': []}
# Mon Push A, Tue rest, Wed Legs A, Thu Push B, Fri rest, Sat Legs B, Sun rest
prog = [D('pa', 'Push A', 'push', 1, [ex('bench', 'Bench Press')]), rest(1, 2), D('la', 'Legs A', 'legs', 3, [ex('squat', 'Back Squat'), ex('rdl', 'Romanian Deadlift')]),
        D('pb', 'Push B', 'push', 4, [ex('ohp', 'Overhead Press')]), rest(4, 5), D('lb', 'Legs B', 'legs', 6, [ex('lp', 'Leg Press')]), rest(6, 7)]
seed = {'settings:user': {'startDate': '2026-11-02', 'unit': 'lbs', 'mode': 'program', 'name': 'T'}, 'program:days': prog,
        'data:sessions': {'2026-11-30': {'label': 'Push A', 'type': 'push', 'finished': True, 'exercises': {}}}}
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.clock.install(time=datetime(2026, 12, 2, 9, 0, 0))
    base = 'file://' + str(root / 'index.html')
    def load():
        pg.goto(base); pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", seed)
        pg.reload(); pg.wait_for_timeout(600)
    title = lambda: pg.get_by_test_id('log-title').inner_text().lower()
    go = lambda iso: (pg.get_by_label('Go to ' + iso).click(), pg.wait_for_timeout(250))
    load()
    check('legs a' in title(), 'today (Wednesday) is Legs A')
    check(pg.get_by_test_id('move-btn').count() == 1, 'Move button shows on an unstarted training day, next to Today')
    pg.get_by_test_id('move-btn').click(); pg.wait_for_timeout(250)
    sh = pg.get_by_test_id('move-sheet')
    check(sh.count() == 1 and pg.get_by_test_id('move-apply').is_disabled(), 'sheet opens with the action disabled until a day is picked')
    check(pg.get_by_test_id('move-day-mon').is_disabled() and pg.get_by_test_id('move-day-tue').is_disabled(), 'past days (logged Monday, Tuesday) cannot be picked')
    check(pg.get_by_test_id('move-day-wed').is_disabled(), 'the session\'s own day cannot be picked')
    pg.get_by_test_id('move-day-fri').click()
    check('move to friday' in pg.get_by_test_id('move-apply').inner_text().lower(), 'picking a rest day names the result on the button')
    pg.get_by_test_id('move-apply').click(); pg.wait_for_timeout(500)
    check('rest' in title() and pg.get_by_test_id('rest-day').count() == 1, 'after the move today is a rest day')
    check('moved to friday' in pg.get_by_test_id('move-toast').inner_text().lower(), 'toast confirms with Undo')
    go('2026-12-04'); check('legs a' in title(), 'Friday now holds Legs A')
    check(pg.get_by_text('Back Squat').count() >= 1, 'its exercises came with it')
    go('2026-12-02'); pg.get_by_test_id('move-undo').click() if pg.get_by_test_id('move-undo').count() else None; pg.wait_for_timeout(400)
    check('legs a' in title() and pg.get_by_test_id('rest-day').count() == 0, 'Undo puts Legs A back on Wednesday')
    # move again, reload: it persists
    pg.get_by_test_id('move-btn').click(); pg.get_by_test_id('move-day-fri').click(); pg.get_by_test_id('move-apply').click(); pg.wait_for_timeout(400)
    pg.reload(); pg.wait_for_timeout(600)
    check('rest' in title(), 'the move is still there after a reload')
    # Train today from the rest day: pull Thursday's Push B to today (this week only)
    check(pg.get_by_test_id('train-today').count() == 1, 'a rest day offers Train today')
    pg.get_by_test_id('train-today').click(); pg.wait_for_timeout(250)
    check(pg.get_by_test_id('move-day-sat').count() == 1 and pg.get_by_test_id('move-day-fri').count() == 1 and pg.get_by_test_id('move-day-mon').count() == 0, 'Train today lists this week\'s unstarted sessions only')
    pg.get_by_test_id('move-day-thu').click()
    check('move push b to today' in pg.get_by_test_id('move-apply').inner_text().lower(), 'button names the session')
    pg.get_by_test_id('move-apply').click(); pg.wait_for_timeout(400)
    check('push b' in title(), 'today is now Push B')
    go('2026-12-03'); check('rest' in title(), 'Thursday became a rest day')
    # every week: swap Saturday (Legs B) with Thursday (rest) from this week on
    go('2026-12-05'); pg.get_by_test_id('move-btn').click(); pg.wait_for_timeout(250)
    pg.get_by_test_id('scope-every').click(); pg.get_by_test_id('move-day-thu').click()
    check(pg.get_by_test_id('move-compare').count() == 1, 'every week shows the before and after strip')
    check('move every week' in pg.get_by_test_id('move-apply').inner_text().lower(), 'button says every week')
    check(not pg.get_by_test_id('move-day-sun').is_disabled(), 'Sunday can be picked for every week')
    pg.get_by_test_id('move-apply').click(); pg.wait_for_timeout(500)
    go('2026-12-03'); check('legs b' in title(), 'Thursday is Legs B')
    go('2026-12-05'); check('rest' in title(), 'Saturday is rest')
    pg.get_by_label('Next week').click(); pg.wait_for_timeout(300); go('2026-12-10'); check('legs b' in title(), 'next week Thursday is Legs B too')
    pg.get_by_label('Previous week').click(); pg.get_by_label('Previous week').click(); pg.wait_for_timeout(300); go('2026-11-26')
    check('push b' in title(), 'a past week keeps its old layout (Thursday was Push B)')
    go('2026-11-28'); check('legs b' in title(), 'a past week keeps Legs B on Saturday')
    # Program tab entry
    pg.get_by_role('button', name='Program').last.click(); pg.wait_for_timeout(500)
    check(not errs, 'no page errors ' + str(errs))
    b.close()
print('all passed' if not fails else 'FAILS %d' % fails)

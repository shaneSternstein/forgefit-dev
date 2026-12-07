# Run: python3 tests/schedule.e2e.py   (Program > Schedule: week <-> rolling cycle, edits, confirm, undo)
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
prog = [D('pa', 'Push A', 'push', 1, [ex('bench', 'Bench Press')]), D('la', 'Legs A', 'legs', 2, [ex('squat', 'Back Squat')]), rest(2, 3),
        D('pb', 'Push B', 'push', 4, [ex('ohp', 'Overhead Press')]), D('lb', 'Legs B', 'legs', 5, [ex('lp', 'Leg Press')]), rest(5, 6), rest(6, 7)]
seed = {'settings:user': {'startDate': '2026-11-02', 'unit': 'lbs', 'mode': 'program', 'name': 'T'}, 'program:days': prog}
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.clock.install(time=datetime(2026, 12, 2, 9, 0, 0))  # Wednesday, a rest day
    pg.goto('file://' + str(root / 'index.html'))
    pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", seed)
    pg.reload(); pg.wait_for_timeout(600)
    T = lambda i: pg.get_by_test_id(i)
    st = lambda: json.loads(pg.evaluate("localStorage.getItem('forgefit:settings:user')"))
    ds = lambda: json.loads(pg.evaluate("localStorage.getItem('forgefit:program:days')"))
    def open_sched():
        pg.get_by_role('button', name='Program').last.click(); pg.wait_for_timeout(300)
        pg.get_by_label('Program menu').click(); pg.wait_for_timeout(200)
        pg.get_by_text('Schedule', exact=True).first.click(); pg.wait_for_timeout(300)
    pg.get_by_role('button', name='Program').last.click(); pg.wait_for_timeout(300)
    pg.get_by_label('Program menu').click(); pg.wait_for_timeout(200)
    check('Fixed week: 4 sessions' in pg.inner_text('body'), 'menu row shows the current schedule')
    pg.get_by_text('Schedule', exact=True).first.click(); pg.wait_for_timeout(300)
    check(T('schedule-sheet').count() == 1 and T('sched-apply').is_disabled(), 'sheet opens, apply is disabled until something changes')
    T('sched-type-cycle').click(); pg.wait_for_timeout(200)
    check(T('sched-row-7').count() == 1 and T('sched-row-8').count() == 0, 'switching to a rolling cycle shows the 8-day layout')
    check('day 1 is' in pg.inner_text('body').lower() and 'Today' in T('sched-start').inner_text(), 'Day 1 defaults to today')
    T('sched-n-3').click(); pg.wait_for_timeout(200)
    check(T('sched-row-5').count() == 1 and T('sched-row-6').count() == 0 and 'Not scheduled: Legs B' in T('sched-spare').inner_text(), '3 sessions: 6-day cycle, the fourth waits in Not scheduled')
    T('sched-n-4').click(); T('sched-rhythm-2').click(); pg.wait_for_timeout(200)
    check(T('sched-row-5').count() == 1 and T('sched-row-6').count() == 0, '4 sessions 2 on 1 off: 6-day cycle')
    T('sched-n-6').click(); pg.wait_for_timeout(200)
    check(T('sched-row-8').count() == 1 and T('sched-row-9').count() == 0 and T('sched-row-7').count() == 1, '6 sessions 2 on 1 off: 9-day cycle')
    T('sched-n-4').click(); pg.wait_for_timeout(200)
    T('sched-down-0').click(); pg.wait_for_timeout(150)
    check('Legs A' in T('sched-row-0').inner_text(), 'down arrow swaps the first two sessions')
    T('sched-up-1').click(); pg.wait_for_timeout(150)
    T('sched-apply').click(); pg.wait_for_timeout(250)
    check(T('sched-confirm').count() == 1 and 'copy of your current plan' in T('sched-confirm').inner_text(), 'confirm explains history and the saved copy')
    T('sched-back').click(); pg.wait_for_timeout(200); check(T('sched-apply').count() == 1, 'Back returns to the sheet')
    T('sched-apply').click(); pg.wait_for_timeout(200); T('sched-confirm-apply').click(); pg.wait_for_timeout(600)
    s = st(); d = ds()
    check(s.get('cycle') == 6 and len(d) == 6 and d[0]['dayName'] == 'Day 1', 'saved as a 6-day cycle')
    check('changed to a 6-day cycle' in pg.get_by_test_id('scope-toast').inner_text().lower(), 'toast confirms')
    pg.get_by_role('button', name='Log').last.click(); pg.wait_for_timeout(500)
    title = lambda: pg.get_by_test_id('log-title').inner_text().lower()
    check('push a' in title(), 'today (Wednesday) is now Day 1, Push A: ' + title())
    pg.get_by_label('Go to 2026-12-01').click(); pg.wait_for_timeout(300)
    check('legs a' in title(), 'yesterday (Tuesday) keeps the old plan, Legs A: ' + title())
    pg.get_by_label('Go to 2026-11-30').click(); pg.wait_for_timeout(300)
    check('push a' in title(), 'Monday keeps the old plan, Push A: ' + title())
    # edit the cycle: remove a rest day keeps today on Push A
    open_sched()
    check(T('sched-type-cycle').get_attribute('aria-pressed') == 'true' and T('sched-rhythm-2').get_attribute('aria-pressed') == 'true', 'the sheet opens on the current cycle and rhythm')
    T('sched-add-rest').click(); pg.wait_for_timeout(150)
    check(T('sched-row-6').count() == 1 and 'takes effect' in pg.inner_text('body').lower(), 'add a rest day makes a 7-day cycle')
    T('sched-apply').click(); pg.wait_for_timeout(200); T('sched-confirm-apply').click(); pg.wait_for_timeout(500)
    check(st().get('cycle') == 7, 'saved as a 7-day cycle')
    pg.get_by_role('button', name='Log').last.click(); pg.wait_for_timeout(500)
    check('push a' in title(), 'today keeps its place after the edit: ' + title())
    # back to a fixed week
    open_sched(); T('sched-type-week').click(); pg.wait_for_timeout(200)
    check(T('sched-wd-0').get_attribute('aria-pressed') == 'true' and T('sched-wd-3').get_attribute('aria-pressed') == 'true' and T('sched-wd-2').get_attribute('aria-pressed') == 'false', 'weekday chips start on Mon Tue Thu Fri')
    T('sched-wd-2').click(); pg.wait_for_timeout(150)
    check(T('sched-row-6').count() == 1 and 'WED' in T('sched-row-2').inner_text(), 'rows list Monday to Sunday')
    T('sched-wd-2').click(); pg.wait_for_timeout(150)
    T('sched-apply').click(); pg.wait_for_timeout(200); T('sched-confirm-apply').click(); pg.wait_for_timeout(500)
    s = st(); check('cycle' not in s and 'shifts' not in s and len(ds()) == 7, 'back to a fixed week: no cycle, no shifts')
    pg.get_by_role('button', name='Program').last.click(); pg.wait_for_timeout(300)
    pg.get_by_role('button', name='Undo').click(); pg.wait_for_timeout(400)
    check(st().get('cycle') == 7, 'undo restores the cycle')
    check(not errs, 'no page errors ' + str(errs))
    b.close()
print('all passed' if not fails else 'FAILS %d' % fails)

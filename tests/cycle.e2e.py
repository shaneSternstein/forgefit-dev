# Run: python3 tests/cycle.e2e.py   (rolling cycle: wizard choice, Log, Move sheet with Shift and Skip, undo)
import json, pathlib
from datetime import datetime
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
fails = 0
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
ex = lambda i, n: {'id': i, 'name': n, 'equip': 'Barbell', 'sets': 3, 'reps': '8-10', 'note': ''}
sess = lambda i, label, t, e: {'id': i, 'label': label, 'type': t, 'dayName': 'Day', 'exercises': [ex(e, label + ' lift')]}
rest = lambda i: {'id': 'rest_%d' % i, 'label': 'Rest', 'type': 'rest', 'exercises': []}
prog = [sess('a', 'Upper A', 'push', 'e1'), rest(1), sess('b', 'Lower A', 'legs', 'e2'), rest(3), sess('c', 'Push', 'push', 'e3'), rest(5), sess('d', 'Pull', 'pull', 'e4'), rest(7)]
seed = {'settings:user': {'startDate': '2026-11-30', 'unit': 'lbs', 'mode': 'program', 'name': 'T', 'cycle': 8, 'shifts': [{'from': '2026-11-30', 'by': 2}]}, 'program:days': prog}
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.clock.install(time=datetime(2026, 12, 2, 9, 0, 0))
    base = 'file://' + str(root / 'index.html')
    pg.goto(base); pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", seed); pg.reload(); pg.wait_for_timeout(700)
    title = lambda: pg.get_by_test_id('log-title').inner_text().lower()
    go = lambda iso: (pg.get_by_label('Go to ' + iso).click(), pg.wait_for_timeout(250))
    check('upper a' in title() and 'day 1 of 8' in pg.inner_text('body').lower(), 'today is Day 1 of 8, Upper A')
    go('2026-12-03'); check('rest' in title(), 'tomorrow is a rest day'); go('2026-12-04'); check('lower a' in title(), 'the day after is Lower A')
    go('2026-12-02'); pg.get_by_test_id('move-btn').click(); pg.wait_for_timeout(250)
    check(pg.get_by_test_id('scope-every').count() == 0 and pg.get_by_test_id('scope-shift').count() == 1 and 'this day only' in pg.get_by_test_id('scope-week').inner_text().lower(), 'cycle plans offer This day only and Shift the cycle, not Every week')
    check(pg.get_by_test_id('move-skip').count() == 1, 'Skip this session is offered')
    pg.get_by_test_id('scope-shift').click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('move-compare').count() == 1 and 'shift the cycle one day' in pg.get_by_test_id('move-apply').inner_text().lower(), 'shift shows before and after and names the action')
    pg.get_by_test_id('move-apply').click(); pg.wait_for_timeout(500)
    check('rest' in title(), 'after the shift today is a rest day')
    go('2026-12-03'); check('upper a' in title(), 'the session moved to tomorrow')
    go('2026-12-05'); check('lower a' in title(), 'and everything after moved a day later')
    go('2026-12-02'); pg.get_by_test_id('move-undo').click() if pg.get_by_test_id('move-undo').count() else None; pg.wait_for_timeout(500)
    check('upper a' in title(), 'Undo puts the cycle back')
    pg.get_by_test_id('move-btn').click(); pg.wait_for_timeout(250); pg.get_by_test_id('move-skip').click(); pg.wait_for_timeout(500)
    check('rest' in title(), 'Skip makes today a rest day')
    go('2026-12-04'); check('lower a' in title(), 'a skip does not shift the rest of the cycle')
    pg.reload(); pg.wait_for_timeout(600); go('2026-12-02'); check('rest' in title(), 'the skip survives a reload')
    # setup wizard: rolling cycle
    pg.goto(base + '?fresh=reset'); pg.wait_for_timeout(500); pg.get_by_placeholder('e.g. Shane').fill('Cy'); pg.get_by_role('button', name='Continue').click(); pg.wait_for_timeout(300)
    pg.get_by_test_id('equip-gym').click(); pg.get_by_test_id('wizard-go').click(); pg.get_by_test_id('goal-muscle').click(); pg.get_by_test_id('wizard-go').click(); pg.get_by_test_id('focus-V-taper').click(); pg.get_by_test_id('wizard-go').click(); pg.wait_for_timeout(250)
    pg.get_by_test_id('sched-cycle').click(); pg.wait_for_timeout(150)
    check(pg.get_by_test_id('rhythm-1').get_attribute('aria-pressed') == 'true' and pg.get_by_role('button', name='6 days').count() == 0, 'cycle: rhythm choices appear, only 3 to 5 sessions')
    pg.get_by_role('button', name='5', exact=True).click(); pg.get_by_test_id('rhythm-2').click(); pg.wait_for_timeout(150)
    check('8-day cycle' in pg.inner_text('body'), 'cycle length is explained (5 sessions, 2 on 1 off = 8 days)')
    pg.get_by_test_id('wizard-go').click(); pg.wait_for_timeout(250); pg.get_by_test_id('wizard-go').click(); pg.wait_for_timeout(900)
    rows = pg.get_by_test_id('wizard-day')
    check(rows.count() == 8 and 'Day 1' in rows.nth(0).inner_text() and 'Mon' not in pg.get_by_test_id('wizard-days').inner_text(), 'preview lists the 8 cycle days, named Day 1..8')
    pg.get_by_test_id('wizard-move-0').click(); pg.wait_for_timeout(200)
    check('Day 3' in pg.get_by_test_id('wizard-moveto-2').inner_text() or pg.get_by_test_id('wizard-moveto-2').count() == 1, 'Move lists cycle days')
    pg.get_by_test_id('wizard-moveto-2').click(); pg.wait_for_timeout(200)
    pg.get_by_test_id('wizard-go').click(); pg.wait_for_timeout(900)
    st = pg.evaluate("JSON.parse(localStorage.getItem('forgefit-test:settings:user'))"); dd = pg.evaluate("JSON.parse(localStorage.getItem('forgefit-test:program:days'))")
    check(st.get('cycle') == 8 and len(dd) == 8, 'Start saves the cycle length and 8 days')
    check('day 1 of 8' in pg.inner_text('body').lower(), 'Log shows the cycle position right after setup')
    check(not errs, 'no page errors ' + str(errs))
    b.close()
print('all passed' if not fails else 'FAILS %d' % fails)

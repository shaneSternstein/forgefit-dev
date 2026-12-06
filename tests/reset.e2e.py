# Run: python3 tests/reset.e2e.py   (Reset this week to the plan clears per-date overrides)
import pathlib
from playwright.sync_api import sync_playwright
from datetime import datetime
root = pathlib.Path(__file__).resolve().parent.parent
fails = 0
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
ex = lambda i, n: {'id': i, 'name': n, 'equip': 'Barbell', 'sets': 3, 'reps': '8-10', 'note': ''}
prog = [{'id': 'pa', 'label': 'Push A', 'type': 'push', 'dayOfWeek': 1, 'exercises': [ex('bench', 'Bench Press'), ex('fly', 'Decline Flyes')]}] + \
       [{'id': 'rest_%d' % i, 'label': 'Rest', 'type': 'rest', 'dayOfWeek': i + 1, 'exercises': []} for i in range(1, 7)]
seed = {'settings:user': {'startDate': '2026-11-30', 'unit': 'lbs', 'mode': 'program', 'name': 'T'}, 'program:days': prog,
        'program:overrides': {'2026-12-07': {'exercises': [ex('bench', 'Bench Press')]}}}
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.clock.install(time=datetime(2026, 12, 7, 9, 0, 0))
    pg.goto('file://' + str(root / 'index.html'))
    pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", seed)
    pg.reload(); pg.wait_for_timeout(600)
    pg.get_by_role('button', name='Program').last.click(); pg.wait_for_timeout(400)
    pg.get_by_label('Program menu').click(); pg.wait_for_timeout(250)
    pg.get_by_text('Reset this week to the plan').click(); pg.wait_for_timeout(400)
    check('follows the plan' in pg.get_by_test_id('scope-toast').inner_text().lower(), 'toast confirms the reset')
    ov = pg.evaluate("localStorage.getItem('forgefit:program:overrides')")
    check(ov in (None, '{}'), 'override removed: ' + str(ov))
    pg.get_by_role('button', name='Undo').click(); pg.wait_for_timeout(300)
    ov = pg.evaluate("localStorage.getItem('forgefit:program:overrides')")
    check('2026-12-07' in (ov or ''), 'undo restores it')
    check(not errs, 'no page errors ' + str(errs))
    b.close()
print('all passed' if not fails else 'FAILS %d' % fails)

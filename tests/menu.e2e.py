# Run: python3 tests/menu.e2e.py   (Program menu: groups, Shape program tabs, saved-programs star, Start a new program x3)
import json, pathlib
from playwright.sync_api import sync_playwright
from datetime import datetime
root = pathlib.Path(__file__).resolve().parent.parent
fails = 0
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
ex = lambda i, n: {'id': i, 'name': n, 'equip': 'Barbell', 'sets': 3, 'reps': '8-10', 'note': ''}
prog = [{'id': 'pa', 'label': 'Push A', 'type': 'push', 'dayOfWeek': 1, 'exercises': [ex('bench', 'Bench Press')]}] + [{'id': 'rest_%d' % i, 'label': 'Rest', 'type': 'rest', 'dayOfWeek': i + 1, 'exercises': []} for i in range(1, 7)]
seed = {'settings:user': {'startDate': '2026-11-02', 'unit': 'lbs', 'mode': 'program', 'name': 'T'}, 'program:days': prog}
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_context(viewport={'width': 390, 'height': 844}).new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.clock.install(time=datetime(2026, 12, 2, 9, 0, 0))
    pg.goto('file://' + str(root / 'index.html'))
    pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", seed); pg.reload(); pg.wait_for_timeout(600)
    T = pg.get_by_test_id
    st = lambda k: json.loads(pg.evaluate("k => localStorage.getItem('forgefit:'+k)", k) or 'null')
    pg.get_by_role('button', name='Program').last.click(); pg.wait_for_timeout(300)
    pg.get_by_label('Program menu').click(); pg.wait_for_timeout(250)
    mt = pg.get_by_role('dialog').inner_text().lower()
    check('plan' in mt and 'start over' in mt and all(s in mt for s in ['shape program', 'schedule', 'reset this week', 'start a new program', 'routine mode']), 'menu has the Plan and Start over groups')
    check(not any(s in mt for s in ['equipment', 'saved programs', 'run setup again', 'phases & structure']), 'removed rows are gone')
    pg.get_by_role('dialog').get_by_text('Shape program', exact=True).click(); pg.wait_for_timeout(300)
    check(pg.get_by_role('tab', name='Plan').get_attribute('aria-selected') == 'true', 'Shape program opens on the Plan tab')
    pg.get_by_role('tab', name='Balance').click(); pg.wait_for_timeout(200); check(T('balance-view').count() == 1, 'Balance is a tab')
    pg.get_by_role('tab', name='Focus').click(); pg.wait_for_timeout(200); check(T('focus-shape').count() == 1, 'Focus is a tab')
    pg.get_by_label('Close').last.click() if pg.get_by_label('Close').count() else pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    # star
    pg.get_by_role('button', name='Program').last.click(); pg.wait_for_timeout(300)
    check(T('saved-star').count() == 1, 'the star is on the Program screen')
    T('saved-star').click(); pg.wait_for_timeout(300)
    check('save current' in pg.get_by_role('dialog').inner_text().lower() or pg.get_by_role('dialog').count() >= 1, 'the star opens saved programs')
    pg.mouse.click(195, 20); pg.wait_for_timeout(300)
    # start a new program: three ways
    def start(): pg.get_by_label('Program menu').click(); pg.wait_for_timeout(200); pg.get_by_role('dialog').get_by_text('Start a new program', exact=True).click(); pg.wait_for_timeout(300)
    start(); check(all(T('start-' + k).count() == 1 for k in ['guided', 'own', 'restart']) and T('start-guided').get_attribute('aria-pressed') == 'true', 'three ways to start, guided first')
    T('start-restart').click(); T('start-continue').click(); pg.wait_for_timeout(300)
    check(pg.get_by_role('button', name='Confirm').count() == 1, 'restart asks to confirm'); pg.get_by_role('button', name='Cancel').last.click(); pg.wait_for_timeout(300)
    start(); T('start-own').click(); T('start-continue').click(); pg.wait_for_timeout(500)
    check(pg.get_by_role('dialog', name='Setup').count() == 1 and T('wizard-own').count() == 0, 'Build my own opens the wizard')
    for i in range(3): T('wizard-go').click(); pg.wait_for_timeout(250)
    check('build my plan' in T('wizard-go').inner_text().lower() and T('wizard-own').count() == 0, 'the days step offers Build my plan directly')
    T('wizard-go').click(); pg.wait_for_timeout(500)
    check(T('replace-confirm').count() == 1, 'it asks before replacing the program'); T('replace-confirm').click(); pg.wait_for_timeout(600)
    ds = st('program:days'); check(all(len(d.get('exercises') or []) == 0 for d in ds if d['type'] != 'rest') and len([d for d in ds if d['type'] != 'rest']) == 4, 'the new plan has 4 empty training days')
    check(not errs, 'no page errors ' + str(errs)); b.close()
print('all passed' if not fails else 'FAILS %d' % fails)

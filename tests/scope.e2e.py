# Run: python3 tests/scope.e2e.py   (Log: adding an exercise asks Every week / Today only; Routine defaults to Every week)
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
def run(mode):
    seed = {'settings:user': {'startDate': '2026-12-07', 'unit': 'lbs', 'mode': mode, 'name': 'T'}, 'program:days': prog}
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_context(viewport={'width': 390, 'height': 844}).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.clock.install(time=datetime(2026, 12, 7, 9, 0, 0))
        pg.goto('file://' + str(root / 'index.html'))
        pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", seed); pg.reload(); pg.wait_for_timeout(600)
        st = lambda k: json.loads(pg.evaluate("k => localStorage.getItem('forgefit:'+k)", k) or 'null')
        names = lambda: json.dumps(st('program:days')[0]['exercises'])
        T = pg.get_by_test_id
        def open_editor(name):
            pg.get_by_label('Add exercise').click(); pg.wait_for_timeout(300); pg.get_by_placeholder('Search exercises...').fill(name); pg.wait_for_timeout(300)
            pg.get_by_text(name, exact=True).first.click(); pg.wait_for_timeout(400)
        def save(): pg.get_by_role('button', name='Add Exercise').last.click(); pg.wait_for_timeout(700)
        open_editor('Barbell Deadlift')
        check(T('scope-switch').count() == 1, mode + ': the editor has the where-to-save switch')
        on = T('scope-plan').get_attribute('aria-pressed') == 'true'
        check(on == (mode == 'routine'), mode + ': ' + ('Every week' if mode == 'routine' else 'Today only') + ' is the default')
        T('scope-plan').click(); check('every week' in pg.get_by_role('button', name='Add Exercise').last.inner_text().lower() or 'this phase' in pg.get_by_role('button', name='Add Exercise').last.inner_text().lower(), mode + ': the button says where it goes')
        save()
        check('Barbell Deadlift' in names() and not (st('program:overrides') or {}), mode + ': saved in the plan, no one-day list')
        check(pg.get_by_test_id('ex-fe_Barbell_Deadlift').count() == 1, mode + ': it shows on today')
        open_editor('Barbell Squat'); T('scope-today').click(); save()
        ov = st('program:overrides') or {}
        check('Barbell Squat' not in names() and any('Barbell Squat' in json.dumps(v) for v in ov.values()), mode + ': Today only keeps it out of the plan')
        check(not errs, mode + ': no page errors ' + str(errs)); b.close()
run('routine'); run('program')
print('all passed' if not fails else 'FAILS %d' % fails)

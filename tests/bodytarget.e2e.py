# Run: python3 tests/bodytarget.e2e.py   (bodyweight / to-failure progression hint on Log)
import json, datetime, pathlib, sys
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
today = datetime.date.today(); T = today.isoformat(); P = (today - datetime.timedelta(days=3)).isoformat()
fails = 0
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
def seed(reps_text, last, w=''):
    return {'settings:user': {'startDate': (today - datetime.timedelta(days=30)).isoformat(), 'unit': 'lbs', 'mode': 'program', 'name': 'Test', 'autoStartTimer': False},
            'backup:meta': {'lastFileBackup': datetime.datetime.now(datetime.timezone.utc).isoformat()},
            'data:sessions': {P: {'label': 'Push A', 'type': 'push', 'finished': True, 'exercises': {'dip': [{'weight': str(w), 'reps': str(r), 'done': True} for r in last]}}},
            'program:overrides': {T: {'exercises': [{'id': 'dip', 'name': 'Bench Dip', 'equip': 'Bodyweight', 'sets': 3, 'reps': reps_text, 'note': ''}]}}}
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_context(viewport={'width': 390, 'height': 844}).new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    def load(s):
        pg.goto('file://' + str(root / 'index.html')); pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", s); pg.reload(); pg.wait_for_timeout(800)
        if pg.get_by_test_id('hint').count() == 0: pg.locator('[data-testid^="ex-"]').first.click(); pg.wait_for_timeout(300)
        return pg.get_by_test_id('hint').inner_text().replace('\n', ' ').lower() if pg.get_by_test_id('hint').count() else 'NO HINT'
    t = load(seed('10–15', [11, 11, 12]))
    check('12 reps' in t and '+1 rep' in t, 'every set reached 11+: target is 12 reps, +1 rep: ' + t)
    t = load(seed('10–15', [15, 15, 15]))
    check('10 reps' in t and 'add weight' in t and 'harder variation' in t, 'every set at the top of the range: add weight (default jump) or a harder variation, back to the bottom: ' + t)
    t = load(seed('10–15', [15, 15, 15], 10))
    pg.evaluate("() => 0")
    check('10 reps' in t and '15 lbs' in t, 'with 10 lbs added at the top of the range: 15 lbs for 10 reps: ' + t)
    t = load(seed('10–15', [12, 8]))
    check('10 reps' in t and 'repeat' in t, 'fewer sets than planned and one short: repeat at the bottom: ' + t)
    t = load(seed('To failure', [12, 10, 11]))
    check('11 reps' in t and '+1 rep' in t, 'to failure: beat the weakest set (10 -> 11)')
    t = load(seed('10–15', [11, 11, 11]))
    check('every set reached 11 reps' in t, 'the card explains why')
    check(not errs, 'no console errors ' + str(errs[:3]))
    b.close()
print('all passed' if not fails else str(fails) + ' failed'); sys.exit(1 if fails else 0)

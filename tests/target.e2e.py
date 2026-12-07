# Run: python3 tests/target.e2e.py   (Playwright on the built index.html: rep and weight targets on the Log card)
import json, datetime, sys, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
today = datetime.date.today(); mon = today - datetime.timedelta(days=today.weekday())
D = lambda off: (mon + datetime.timedelta(days=off)).isoformat()
def S(w, r, **k): return {'weight': str(w), 'reps': str(r), 'done': True, **k}
seed = {
    'settings:user': {'startDate': (mon - datetime.timedelta(days=14)).isoformat(), 'unit': 'lbs', 'mode': 'program', 'name': 'Test', 'weightJump': 2.5},
    'data:sessions': {D(-7): {'label': 'Push A', 'type': 'push', 'finished': True, 'exercises': {
        'flat_bench': [S(52.5, 10) for _ in range(4)],
        'inc_bench': [S(45, 9) for _ in range(3)],
        'tri_pushdown': [S(25, 10), S(25, 10), S(25, 9)]}}},
    'data:exerciseNotes': {'inc_bench': '4 notches on bench'}}
fails = 0
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
def store(pg, k): return pg.evaluate("k => JSON.parse(localStorage.getItem('forgefit:'+k))", k)
def go_day(pg, off): pg.locator(f'button[aria-label="Go to {D(off)}"]').click(); pg.wait_for_timeout(250)
def ph(pg, label, f='Weight'): return pg.get_by_label(f'{f} set {label}', exact=True).get_attribute('placeholder')
def dlg(pg, name, **kw): return pg.get_by_role('dialog').get_by_role('button', name=name, **kw)

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.clock.install(); pg.goto('file://' + str(root / 'index.html'))
    pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", seed); pg.reload(); pg.wait_for_timeout(700)
    go_day(pg, 0)

    # closed cards show their target; the open one shows the big block
    ct = [t.inner_text() for t in pg.get_by_test_id('closed-target').all()]
    check(any(t == 'Target 45 × 10 · +1 rep' for t in ct), 'closed card: same reps on every set last time -> "Target 45 × 10 · +1 rep"')
    check(any(t == 'Target 25 × 10 · repeat' for t in ct), 'closed card: a short set repeats the target')
    check(any('New · no target yet' in t for t in ct), 'closed card: an exercise with no history says it is new')
    h = pg.get_by_test_id('hint')
    check(h.get_attribute('data-kind') == 'up' and '55' in h.inner_text() and '+2.5' in h.inner_text() and '↓ from 10' in h.inner_text() and 'All 4 sets hit 10 last time' in h.inner_text(), 'open card: go up shows 55 with +2.5 and "↓ from 10" tags and the reason: ' + h.inner_text().replace('\n', ' '))
    check(ph(pg, '1') == '55' and ph(pg, '1', 'Reps') == '6', 'rows carry the target as grey numbers (55 x 6)')
    check('52.5 × 10 · 10 · 10 · 10' in pg.get_by_test_id('last-line').inner_text(), 'last-time line: 52.5 × 10 · 10 · 10 · 10')

    # +1 rep week
    pg.get_by_role('button', name='Open Incline Lever Bench Press').click(); pg.wait_for_timeout(200)
    h = pg.get_by_test_id('hint')
    check(h.get_attribute('data-kind') == 'rep' and '+1 rep' in h.inner_text() and 'Every set hit 9 last time' in h.inner_text(), 'rep week: chip says +1 rep with the reason')
    check(ph(pg, '1') == '45' and ph(pg, '1', 'Reps') == '10', 'rep week: grey 45 x 10')
    check('4 notches on bench' in pg.get_by_test_id('note-block').inner_text(), 'the note sits in its own block under last time')
    pg.get_by_role('button', name='Check set 1', exact=True).click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('rep-delta').first.inner_text() == '+1', 'a checked set shows +1 rep against last time')
    check(pg.get_by_test_id('hint-folded').count() == 1 and pg.get_by_test_id('hint').count() == 0, 'target folds to one line after the first set')

    # repeat shows the short set in amber
    pg.get_by_role('button', name='Open Overhead Triceps Pushdown').click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('hint').get_attribute('data-kind') == 'repeat' and 'Set 3 got 9 last time' in pg.get_by_test_id('hint').inner_text(), 'repeat week explains the short set')
    amber = pg.get_by_test_id('last-line').locator('span').evaluate_all("els => els.filter(e => getComputedStyle(e).color === 'rgb(240, 193, 75)').map(e => e.textContent)")
    check(amber == ['9'], 'the short set is amber in the last-time line: ' + str(amber))

    # progression sheet: +2 reps a week, then same reps / add weight, then none
    pg.get_by_role('button', name='Open Incline Lever Bench Press').click(); pg.wait_for_timeout(200)
    pg.get_by_test_id('prog-link').click(); pg.wait_for_timeout(200)
    check('+1 rep a week · jump 2.5' in pg.get_by_test_id('prog-link').inner_text(), 'footer link shows the mode and the jump')
    pg.get_by_test_id('prog-step-2').click(); dlg(pg, 'This exercise only').click(); dlg(pg, 'Save').click(); pg.wait_for_timeout(250)
    st = store(pg, 'settings:user')
    check(st.get('exProg', {}).get('inc_bench') == {'mode': 'reps', 'step': 2} and not st.get('progStep'), 'step saved for this exercise only')
    check('+2 reps a week' in pg.get_by_test_id('prog-link').inner_text(), 'footer link reads +2 reps a week')
    pg.get_by_test_id('prog-link').click(); pg.wait_for_timeout(200)
    pg.get_by_test_id('prog-weight').click(); dlg(pg, 'This exercise only').click(); dlg(pg, 'Save').click(); pg.wait_for_timeout(250)
    check(store(pg, 'settings:user')['exProg']['inc_bench']['mode'] == 'weight' and 'same reps' in pg.get_by_test_id('prog-link').inner_text(), 'same reps, add weight saved')
    pg.get_by_test_id('prog-link').click(); pg.wait_for_timeout(200)
    pg.get_by_test_id('prog-none').click(); dlg(pg, 'All exercises (default)').click(); dlg(pg, 'Save').click(); pg.wait_for_timeout(250)
    st = store(pg, 'settings:user')
    check(st.get('progMode') == 'none' and 'inc_bench' not in st.get('exProg', {}), 'all exercises: default saved, the per-exercise override cleared')
    pg.get_by_role('button', name='Open Flat Lever Bench Press').click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('hint').count() == 0 and ph(pg, '1') == '52.5', 'no suggestion: rows fall back to last time (52.5)')
    check(not errs, 'no console errors: ' + str(errs[:2]))
    b.close()
print('all passed' if not fails else f'{fails} failed'); sys.exit(1 if fails else 0)

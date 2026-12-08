# Run: python3 tests/intro.e2e.py   (Playwright on the built index.html: first-week intro cards, replay from Settings, backup banner timing, Finish button)
import json, datetime, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
today = datetime.date.today(); mon = today - datetime.timedelta(days=today.weekday())
seed = {'settings:user': {'startDate': mon.isoformat(), 'unit': 'lbs', 'mode': 'program', 'name': 'Test'}}
fails = 0
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
def tid(pg, t): return pg.get_by_test_id(t)
def load(pg, s, hash=''):
    pg.goto('file://' + str(root / 'index.html'))
    pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", s)
    pg.goto('file://' + str(root / 'index.html') + hash); pg.reload(); pg.wait_for_timeout(800)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    load(pg, seed)
    check(tid(pg, 'intro').count() == 0, 'existing account: no intro on a normal open')
    check(tid(pg, 'backup-nudge').count() == 0, 'no backup banner before the first finished workout')
    fin = pg.get_by_role('button', name='Finish workout')
    check('gradient' in (fin.evaluate("e => getComputedStyle(e).backgroundImage") or '') or fin.is_disabled(), 'Finish workout uses the gradient (or is disabled before a set)')

    load(pg, seed, '#intro')
    check(tid(pg, 'intro').count() == 1, '#intro opens the intro')
    check(tid(pg, 'intro-card-install').count() == 1, 'in a browser tab the install card is included (5 cards)')
    imgs = pg.locator('[data-testid="intro"] img')
    pg.wait_for_timeout(600)
    ok = pg.evaluate("() => [...document.querySelectorAll('[data-testid=intro] img')].every(i => i.complete && i.naturalWidth > 0)")
    check(imgs.count() == 10 and ok, 'all ten screenshots load')
    cap0 = tid(pg, 'intro-cap-week').inner_text()
    pg.clock.install() if False else None
    pg.wait_for_timeout(3500)
    check(tid(pg, 'intro-cap-week').inner_text() != cap0, 'card 1 moves to its next step on its own')
    tid(pg, 'intro-stage-week').click(); c1 = tid(pg, 'intro-cap-week').inner_text(); pg.wait_for_timeout(3500)
    check(tid(pg, 'intro-cap-week').inner_text() == c1, 'tapping the picture pauses it')
    for _ in range(4): tid(pg, 'intro-next').click(); pg.wait_for_timeout(700)
    check(tid(pg, 'intro-next').inner_text().lower() == 'start' and tid(pg, 'intro-skip').count() == 0, 'last card: Start, no Skip')
    check('android' in tid(pg, 'intro-cap-install').inner_text().lower() or 'menu' in tid(pg, 'intro-cap-install').inner_text().lower(), 'install card shows the Android steps in a non-iPhone browser')
    tid(pg, 'intro-next').click(); pg.wait_for_timeout(300)
    check(tid(pg, 'intro').count() == 0, 'Start closes the intro')

    load(pg, seed, '#intro'); tid(pg, 'intro-skip').click(); pg.wait_for_timeout(300)
    check(tid(pg, 'intro').count() == 0, 'Skip closes the intro')
    pg.get_by_role('button', name='Settings').click(); pg.wait_for_timeout(300)
    tid(pg, 'replay-intro').click(); pg.wait_for_timeout(400)
    check(tid(pg, 'intro').count() == 1, 'Settings > Getting started guide opens it again')

    # reduced motion: last step, no animation
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce'); pr = ctx.new_page()
    load(pr, seed, '#intro')
    check(pr.get_by_test_id('intro-cap-week').inner_text() == 'Move a session to another day', 'reduced motion: shows the last step')

    # backup banner after a finished workout
    s2 = dict(seed); s2['data:sessions'] = {(mon - datetime.timedelta(days=1)).isoformat(): {'label': 'Push A', 'type': 'push', 'finished': True, 'exercises': {'flat_bench': [{'weight': '45', 'reps': '10', 'done': True}]}}}
    load(pg, s2)
    check(tid(pg, 'backup-nudge').count() == 1, 'backup banner appears once a workout is finished')
    check(not errs, 'no console errors ' + str(errs[:3]))
print('all passed' if not fails else f'FAILS {fails}')

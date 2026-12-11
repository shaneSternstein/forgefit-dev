# Run: python3 tests/stretch.e2e.py   (Playwright on the built index.html: warm-up / cool-down cards, player, settings, What's new)
import json, datetime, sys, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
today = datetime.date.fromisoformat(sys.argv[1]) if len(sys.argv) > 1 else datetime.date(2026, 12, 7); mon = today - datetime.timedelta(days=today.weekday())
seed = {'settings:user': {'startDate': (mon - datetime.timedelta(days=14)).isoformat(), 'unit': 'lbs', 'mode': 'program', 'name': 'Test'}}
fails = 0
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
def store(pg, k): return pg.evaluate("k => JSON.parse(localStorage.getItem('forgefit:'+k))", k)
def tid(pg, t): return pg.get_by_test_id(t)
def tick(pg, n):
    for _ in range(n): pg.clock.run_for(1000); pg.wait_for_timeout(25)
side = lambda pg: tid(pg, 'player-side').inner_text().lower()

FAKE = """(() => { window.__osc = [];
  class G { constructor() { this.gain = { setValueAtTime() {}, exponentialRampToValueAtTime() {} }; } connect() {} }
  class O { constructor() { this.frequency = { value: 0 }; } connect() {} start() { window.__osc.push(this.frequency.value); } stop() {} }
  window.AudioContext = class { constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; } resume() {} createOscillator() { return new O(); } createGain() { return new G(); } }; })()"""
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and 'ERR_' not in m.text and 'Failed to load resource' not in m.text and errs.append(m.text))
    pg.add_init_script(FAKE); pg.clock.install(time=datetime.datetime(today.year, today.month, today.day, 9, 0)); pg.goto('file://' + str(root / 'index.html'))
    pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", seed); pg.reload(); pg.wait_for_timeout(700)

    check(tid(pg, 'warm-card').count() == 1 and tid(pg, 'cool-card').count() == 1, 'warm-up and cool-down cards show on a training day')
    check(tid(pg, 'warm-count').inner_text() == '0/4', 'warm-up has four stretches, none done')
    check(tid(pg, 'stretch-Arm_Circles').count() == 0, 'collapsed: no rows yet')
    tid(pg, 'warm-toggle').click(); pg.wait_for_timeout(150)
    rows = pg.locator('[data-testid="warm-card"] [data-testid^="stretch-"]')
    check(rows.count() == 4, 'expanded: four rows')
    first = rows.first.inner_text().split('\n')[0]
    rows.first.get_by_role('button', name='Check', exact=False).first.click(); pg.wait_for_timeout(150)
    check(tid(pg, 'warm-count').inner_text() == '1/4', 'checking one by hand counts 1/4')
    rows.nth(1).get_by_role('button', name='Swap', exact=False).click(); pg.wait_for_timeout(150)
    check(rows.count() == 4 and rows.first.inner_text().split('\n')[0] == first, 'swap replaces a stretch in place and keeps the list at four')
    st = store(pg, 'session:draft'); k = list(st.keys())[0]
    check(st[k]['stretch']['w']['done'] and st[k]['stretch']['w']['swap'], 'checked and swapped stretches are saved in the day draft')
    tid(pg, 'warm-add').click(); pg.wait_for_timeout(150)
    pg.get_by_role('dialog').locator('button').nth(3).click(); pg.wait_for_timeout(150)
    check(rows.count() == 5, '+ Add puts a fifth stretch on the list')
    tid(pg, 'warm-skip').click(); pg.wait_for_timeout(150)
    check(tid(pg, 'warm-skipped').count() == 1 and tid(pg, 'warm-card').count() == 0, 'Skip today collapses the warm-up to a one-line note')
    pg.get_by_role('button', name='Undo', exact=True).click(); pg.wait_for_timeout(150)
    check(tid(pg, 'warm-card').count() == 1, 'Undo brings it back')

    # player: cool-down, first stretch is one-sided -> Left, a 3 s switch, then Right
    tid(pg, 'cool-play').click(); pg.wait_for_timeout(200)
    check(tid(pg, 'stretch-player').count() == 1 and tid(pg, 'player-time').inner_text() == '0:30', 'player opens on 0:30 (hold per side)')
    check('left' in side(pg), 'one-sided stretch starts on the left')
    pg.evaluate('window.__osc.length = 0')
    tick(pg, 30)
    o = pg.evaluate('window.__osc')
    check(o == [1000, 1000, 1000, 880, 880, 1320], 'player beeps: ticks over the last 3 s, chime at zero, and silence during the 3 s switch to the other side: ' + str(o))
    check('switch to right' in side(pg) and tid(pg, 'player-time').inner_text() == '0:03', 'time up: 3 second "Switch to right" countdown')
    tick(pg, 3)
    check('right' in side(pg) and tid(pg, 'player-time').inner_text() == '0:30', 'then the right side holds 0:30')
    tid(pg, 'player-pause').click(); tick(pg, 5)
    check(tid(pg, 'player-time').inner_text() == '0:30', 'paused: the time does not move')
    tid(pg, 'player-pause').click(); tick(pg, 2)
    check(tid(pg, 'player-time').inner_text() in ('0:28', '0:27'), 'resumed: counts down again')
    tid(pg, 'player-next').click(); pg.wait_for_timeout(150)
    check(tid(pg, 'player-time').inner_text() == '0:30' and 'left' in side(pg) and '2 of 4' in pg.get_by_test_id('stretch-player').inner_text().lower(), 'Next moves on to stretch 2, starting on its left')
    tid(pg, 'player-back').click(); pg.wait_for_timeout(150)
    check(tid(pg, 'player-time').inner_text() == '0:30' and 'right' in side(pg), 'Back returns to the previous step (right side of stretch 1)')
    tid(pg, 'player-how').click(); pg.wait_for_timeout(300)
    check(pg.get_by_role('dialog', name='How to').count() + pg.get_by_role('dialog').filter(has_text='How to').count() >= 1, 'the ? opens the How-to guide')
    pg.get_by_role('button', name='Close', exact=True).last.click(); pg.wait_for_timeout(150)
    tid(pg, 'player-close').click(); pg.wait_for_timeout(200)
    tid(pg, 'cool-toggle').click(); pg.wait_for_timeout(150)
    check(int(tid(pg, 'cool-count').inner_text().split('/')[0]) >= 1, 'a stretch finished in the player is checked off on the card')

    # settings: Program > menu > Stretches
    pg.get_by_role('button', name='Program', exact=False).last.click(); pg.wait_for_timeout(300)
    pg.get_by_role('button', name='Program menu', exact=False).click() if pg.get_by_role('button', name='Program menu', exact=False).count() else pg.locator('button[aria-label*="enu"]').first.click()
    pg.wait_for_timeout(300)
    pg.get_by_role('button', name='Stretches', exact=False).click(); pg.wait_for_timeout(250)
    check(tid(pg, 'st-warm').get_attribute('aria-checked') == 'true' and tid(pg, 'st-foam').get_attribute('aria-checked') == 'false', 'settings: warm-up on, foam roller off by default')
    tid(pg, 'st-warm').click(); tid(pg, 'st-hold-45').click(); tid(pg, 'st-count-6').click(); tid(pg, 'st-dyn-20').click(); pg.wait_for_timeout(200)
    s = store(pg, 'settings:user')['stretch']
    check(s['warm'] is False and s['holdSecs'] == 45 and s['count'] == 6 and s['dynSecs'] == 20 and s['cool'] is True, 'settings save: warm off, hold 45 s, six stretches, dynamic 20 s')
    pg.keyboard.press('Escape'); pg.mouse.click(195, 20); pg.wait_for_timeout(200)
    pg.get_by_role('button', name='Log', exact=True).last.click(); pg.wait_for_timeout(300)
    check(tid(pg, 'warm-card').count() == 0 and tid(pg, 'cool-card').count() == 1, 'warm-up off hides its card; cool-down stays')
    check(tid(pg, 'cool-count').inner_text().endswith('/6'), 'six stretches in the cool-down now')


    # a saved (finished) day still offers the cool-down but not the warm-up; a future training day shows both
    k = today.isoformat()
    pg.evaluate("() => { const s = JSON.parse(localStorage.getItem('forgefit:settings:user')); s.stretch.warm = true; localStorage.setItem('forgefit:settings:user', JSON.stringify(s)); }")
    pg.evaluate("k => { const d = JSON.parse(localStorage.getItem('forgefit:session:draft') || '{}'); d[k] = { ...(d[k] || {}), finished: true, stretch: {} }; localStorage.setItem('forgefit:session:draft', JSON.stringify(d)); }", k); pg.reload(); pg.wait_for_timeout(700)
    check(tid(pg, 'cool-card').count() == 1 and tid(pg, 'warm-card').count() == 0, 'after the workout is saved: cool-down stays, warm-up goes')
    pg.get_by_role('button', name='Next week', exact=True).click(); pg.wait_for_timeout(250)
    days = pg.locator('[data-testid="week-strip"] button')
    shown = False
    for i in range(days.count()):
        days.nth(i).click(); pg.wait_for_timeout(200)
        if pg.locator('button[aria-label^="Open "]').count() or pg.locator('[data-testid^="ex-"]').count():
            shown = tid(pg, 'warm-card').count() == 1 and tid(pg, 'cool-card').count() == 1; break
    check(shown, 'a training day in a future week shows warm-up and cool-down')

    # What's new
    pg.evaluate("v => { const k = 'forgefit:backup:meta', o = JSON.parse(localStorage.getItem(k) || '{}'); if (v) o.seenVersion = v; else delete o.seenVersion; localStorage.setItem(k, JSON.stringify(o)); }", '19.6')
    pg.goto('file://' + str(root / 'index.html') + '#whatsnew'); pg.reload(); pg.wait_for_timeout(700)
    wn = tid(pg, 'whats-new'); txt = wn.inner_text().lower() if wn.count() else ''
    check(wn.count() == 1 and 'body, in progress' in txt and 'know where to measure' in txt, "What's new shows the Body cards")
    check(pg.locator('[data-testid^=wn-card-]').count() == 5 and tid(pg, 'whats-new-next').inner_text().lower() == 'next', 'four cards plus an Also new page, with a Next button')
    for _ in range(3): tid(pg, 'whats-new-next').click(); pg.wait_for_timeout(450)
    check(tid(pg, 'whats-new-next').inner_text().lower() == 'turn it on' and tid(pg, 'whats-new-after').count() == 1, 'the last card offers Turn it on and a way on to the Also new page')
    tid(pg, 'whats-new-after').click(); pg.wait_for_timeout(450); tid(pg, 'whats-new-next').click(); pg.wait_for_timeout(250)
    check(tid(pg, 'whats-new').count() == 0 and pg.get_by_text('Body measurements').count() == 0, 'finishing the pages closes it without opening Settings')
    meta = pg.evaluate("() => Object.keys(localStorage).map(k => localStorage.getItem(k)).filter(v => v && v.includes('seenVersion'))[0]")
    check(meta and '"seenVersion":"19.11"' in meta, 'the seen version is remembered')
    pg.evaluate("v => { const k = 'forgefit:backup:meta', o = JSON.parse(localStorage.getItem(k) || '{}'); if (v) o.seenVersion = v; else delete o.seenVersion; localStorage.setItem(k, JSON.stringify(o)); }", None)
    pg.goto('file://' + str(root / 'index.html') + '#whatsnew'); pg.reload(); pg.wait_for_timeout(700)
    check('clearer sets and streaks' in tid(pg, 'whats-new').inner_text().lower() and pg.locator('[data-testid^=wn-card-]').count() == 0, 'a first open shows just the latest release, as plain notes')
    tid(pg, 'whats-new-done').click(); pg.wait_for_timeout(250)
    check(tid(pg, 'whats-new').count() == 0, 'Skip closes it')
    pg.evaluate("v => { const k = 'forgefit:backup:meta', o = JSON.parse(localStorage.getItem(k) || '{}'); if (v) o.seenVersion = v; else delete o.seenVersion; localStorage.setItem(k, JSON.stringify(o)); }", '19.6')
    pg.goto('file://' + str(root / 'index.html') + '#whatsnew'); pg.reload(); pg.wait_for_timeout(700)
    for _ in range(3): tid(pg, 'whats-new-next').click(); pg.wait_for_timeout(450)
    tid(pg, 'whats-new-next').click(); pg.wait_for_timeout(500)
    check(tid(pg, 'whats-new').count() == 0 and pg.get_by_text('Body measurements', exact=False).count() >= 1, 'Turn it on closes the cards and opens Settings')
    # skipped a few versions: the cards come first, the older plain notes ride along as a last page
    pg.evaluate("() => Object.keys(localStorage).forEach(k => { const v = localStorage.getItem(k); if (v && v.includes('seenVersion')) { const o = JSON.parse(v); o.seenVersion = '19.4'; localStorage.setItem(k, JSON.stringify(o)); } })")
    pg.goto('file://' + str(root / 'index.html') + '#whatsnew'); pg.reload(); pg.wait_for_timeout(700)
    check(pg.locator('[data-testid^=wn-card-]').count() == 5 and 'muscles and bodyweight progress' in tid(pg, 'whats-new').inner_text().lower(), 'older versions follow the cards as an Also new page')
    for _ in range(3): tid(pg, 'whats-new-next').click(); pg.wait_for_timeout(450)
    check(tid(pg, 'whats-new-next').inner_text().lower() == 'turn it on' and tid(pg, 'whats-new-after').count() == 1, 'Turn it on stays on its card even with more pages after it')
    tid(pg, 'whats-new-after').click(); pg.wait_for_timeout(450)
    check(tid(pg, 'whats-new-next').inner_text().lower() == 'got it', 'the Also new page ends with Got it')
    tid(pg, 'whats-new-next').click(); pg.wait_for_timeout(250)
    # update history in Settings lists every release, newest first, and closes
    pg.get_by_label('Settings').first.click(); pg.wait_for_timeout(300)
    tid(pg, 'open-history').scroll_into_view_if_needed(); tid(pg, 'open-history').click(); pg.wait_for_timeout(300)
    h = tid(pg, 'whats-new').inner_text().lower()
    check('update history' in h and 'v19.11' in h and 'v19.10' in h and 'v19.4' in h and h.index('v19.11') < h.index('v19.10') < h.index('v19.9') < h.index('v19.8') and h.index('v19.7') < h.index('v19.4'), 'Settings > What\'s new lists the updates, newest first')
    tid(pg, 'whats-new-done').click(); pg.wait_for_timeout(250)
    check(tid(pg, 'whats-new').count() == 0, 'the history closes')
    check(not errs, 'no console errors ' + str(errs[:3]))
    b.close()
print('all passed' if not fails else str(fails) + ' failed'); sys.exit(1 if fails else 0)

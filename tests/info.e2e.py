# Info icon: opens a swipeable deck for the current tab; pictures load; Next/Done/close work.
import pathlib, datetime
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
mon = datetime.date.today() - datetime.timedelta(days=datetime.date.today().weekday())
seed = {'settings:user': {'startDate': mon.isoformat(), 'unit': 'lbs', 'mode': 'program', 'name': 'Alex'}}
ok = True
def chk(n, c):
    global ok; print(('PASS' if c else 'FAIL'), n); ok = ok and bool(c)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + str(root / 'index.html'))
    pg.evaluate("s=>{localStorage.clear();Object.entries(s).forEach(([k,v])=>localStorage.setItem('forgefit:'+k,JSON.stringify(v)));localStorage.setItem('forgefit:meta',JSON.stringify({seenVersion:'99',introSeen:true,lastWelcomeDate:'x'}))}", seed)
    pg.reload(); pg.wait_for_timeout(900)
    for tab, title, n, first in [('Log', 'Using the Log', 7, 'Your day at a glance'), ('Program', 'Using Program', 8, 'Weeks and phases'), ('Progress', 'Using Progress', 7, 'Consistency')]:
        pg.get_by_role('button', name=tab, exact=True).last.click(); pg.wait_for_timeout(300)
        pg.get_by_test_id('info-btn').click(); pg.wait_for_timeout(500)
        sh = pg.get_by_test_id('info-sheet')
        chk(tab + ': deck opens with its title', sh.count() == 1 and title.lower() in sh.inner_text().lower())
        chk(tab + ': first slide is ' + first, pg.get_by_role('heading', name=first).count() == 1)
        chk(tab + ': %d slides in the deck' % n, pg.locator('[data-testid^=info-slide-]').count() == n)
        loaded = pg.evaluate("()=>{const i=document.querySelector('[data-testid^=info-slide-] img');return !!i&&i.complete&&i.naturalWidth>0}")
        chk(tab + ': first picture loads', loaded)
        pg.get_by_test_id('info-next').click(); pg.wait_for_timeout(600)
        chk(tab + ': Next moves to slide 2', pg.get_by_test_id('info-deck').evaluate("e=>Math.round(e.scrollLeft/e.clientWidth)") == 1)
        for _ in range(n - 2): pg.get_by_test_id('info-next').click(); pg.wait_for_timeout(450)
        chk(tab + ': last slide says Done', pg.get_by_test_id('info-next').inner_text() == 'Done')
        pg.get_by_test_id('info-next').click(); pg.wait_for_timeout(300)
        chk(tab + ': Done closes the deck', pg.get_by_test_id('info-sheet').count() == 0)
    pg.get_by_test_id('info-btn').click(); pg.wait_for_timeout(400); pg.get_by_test_id('info-close').click(); pg.wait_for_timeout(300)
    chk('close button closes the deck', pg.get_by_test_id('info-sheet').count() == 0)
    pg.get_by_test_id('info-btn').click(); pg.wait_for_timeout(400); pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    chk('Escape closes the deck', pg.get_by_test_id('info-sheet').count() == 0)
    chk('no page errors', not errs)
import sys; sys.exit(0 if ok else 1)

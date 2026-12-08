# Info icon: opens the help sheet for the current tab, Getting started guide opens the intro.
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
    for tab, title in [('Log', 'Using the Log'), ('Program', 'Using Program'), ('Progress', 'Using Progress')]:
        pg.get_by_role('button', name=tab, exact=True).last.click(); pg.wait_for_timeout(300)
        pg.get_by_test_id('info-btn').click(); pg.wait_for_timeout(300)
        chk(tab + ' sheet title', pg.get_by_text(title, exact=True).count() == 1)
        pg.mouse.click(195, 20); pg.wait_for_timeout(300)
        chk(tab + ' sheet closes on backdrop', pg.get_by_test_id('info-sheet').count() == 0)
    pg.get_by_test_id('info-btn').click(); pg.wait_for_timeout(300)
    pg.get_by_test_id('info-replay').click(); pg.wait_for_timeout(500)
    chk('Replay opens intro and closes sheet', pg.get_by_test_id('intro').count() == 1 and pg.get_by_test_id('info-sheet').count() == 0)
    chk('no page errors', not errs)
import sys; sys.exit(0 if ok else 1)

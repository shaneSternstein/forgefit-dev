# Run: python3 tests/chart.e2e.py   (exercise page chart: axes, scrub, time views, target date)
import datetime, pathlib, sys
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
today = datetime.date.today(); k = lambda d: d.isoformat()
sess = {}
for i in range(120):  # 3 sessions a week for about 40 weeks, climbing
    d = today - datetime.timedelta(days=int((119 - i) * 2.4))
    sess[k(d)] = {'label': 'Push', 'type': 'push', 'finished': True, 'exercises': {'flat_bench': [{'weight': str(95 + i * 0.5 + (i % 4)), 'reps': '8', 'done': True} for _ in range(3)]}}
seed = {'settings:user': {'startDate': k(today - datetime.timedelta(days=300)), 'unit': 'lbs', 'mode': 'program', 'name': 'T', 'targets': {'flat_bench': 190}}, 'data:sessions': sess}
fails = 0
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + str(root / 'index.html?fresh=1'))
    pg.evaluate("s => Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit-test:'+k, JSON.stringify(v)))", seed); pg.reload(); pg.wait_for_timeout(700)
    pg.get_by_text('Progress', exact=True).last.click(); pg.wait_for_timeout(300)
    pg.get_by_test_id('seg-strength').click(); pg.wait_for_timeout(200)
    pg.get_by_test_id('strength-group-Chest').click(); pg.get_by_text('Flat Lever Bench Press').first.click(); pg.wait_for_timeout(400)
    ch = pg.get_by_test_id('ex-chart')
    check(ch.count() == 1, 'chart is drawn')
    check('Strength (est. max)' in pg.get_by_test_id('exercise-page').inner_text(), 'chart says what it plots')
    check(pg.locator('[data-testid=ex-chart] text').count() >= 6, 'axes have value and date labels')
    check(pg.locator('[data-testid=ex-chart] circle').count() <= 4, 'no dot per session (best, marker, target date only)')
    for kname in ('3M', '6M', 'All'): check(pg.get_by_test_id('ex-range-' + kname).count() == 1, 'range button ' + kname)
    check(pg.get_by_test_id('ex-range-1Y').count() == 0, 'no 1Y button when history is under a year')
    check(pg.get_by_test_id('ex-range-3M').get_attribute('aria-pressed') == 'true', 'opens on 3M')
    r0 = pg.get_by_test_id('ex-read').inner_text()
    bb = ch.bounding_box(); pg.mouse.click(bb['x'] + bb['width'] * 0.25, bb['y'] + 100); pg.wait_for_timeout(150)
    r1 = pg.get_by_test_id('ex-read').inner_text()
    check(r1 != r0 and 'latest' not in r1, 'tapping the chart reads an earlier session')
    pg.mouse.move(bb['x'] + bb['width'] * 0.3, bb['y'] + 100); pg.mouse.down(); pg.mouse.move(bb['x'] + bb['width'] * 0.6, bb['y'] + 100, steps=6); pg.mouse.up(); pg.wait_for_timeout(150)
    check(pg.get_by_test_id('ex-read').inner_text() != r1, 'dragging moves along the line')
    pg.get_by_test_id('ex-range-All').click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('ex-range-All').get_attribute('aria-pressed') == 'true' and pg.get_by_test_id('ex-chart').count() == 1, 'All view works')
    ch = pg.get_by_test_id('ex-chart')
    check('Target' in (ch.text_content() or ''), 'target line is labelled on the chart')
    r_e = pg.get_by_test_id('ex-read').inner_text()
    pg.get_by_test_id('ex-mode-w').click(); pg.wait_for_timeout(250)
    page = pg.get_by_test_id('exercise-page').inner_text()
    check('Heaviest weight' in page and 'rough' in pg.get_by_test_id('ex-mode-note').inner_text(), 'Heaviest mode is labelled and says the date is rough')
    check('Target (heaviest weight)' in page, 'Target card follows the mode')
    check(pg.get_by_test_id('ex-eta').count() == 0 and 'Set a target' in page, 'Heaviest starts with its own empty target')
    pg.get_by_test_id('ex-target-edit').click(); pg.get_by_label('Target heaviest weight').fill('200'); pg.get_by_role('button', name='Save').click(); pg.wait_for_timeout(250)
    check('200 lbs heaviest weight' in pg.get_by_test_id('ex-eta').inner_text(), 'weight target saved and shown')
    check('Target 200' in (pg.get_by_test_id('ex-chart').text_content() or ''), 'weight target line is on the chart')
    pg.reload(); pg.wait_for_timeout(700)
    pg.get_by_text('Progress', exact=True).last.click(); pg.wait_for_timeout(300); pg.get_by_test_id('seg-strength').click(); pg.wait_for_timeout(200); pg.get_by_test_id('strength-group-Chest').click(); pg.get_by_text('Flat Lever Bench Press').first.click(); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('ex-mode-w').get_attribute('aria-pressed') == 'true', 'the chosen mode is remembered')
    pg.get_by_test_id('ex-mode-e').click(); pg.wait_for_timeout(250)
    check('Target 190' in (pg.get_by_test_id('ex-chart').text_content() or ''), 'est. max keeps its own target')
    check(not errs, 'no page errors ' + str(errs[:2]))
    pg.get_by_test_id('ex-range-3M').click(); pg.wait_for_timeout(200)
    pg.screenshot(path=str(root / 'chart.png'))
sys.exit(1 if fails else 0)

# Run: python3 tests/progress.e2e.py   (needs playwright + chromium; loads the built index.html)
import datetime, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
today = datetime.date.today(); mon = today - datetime.timedelta(days=today.weekday()); k = lambda d: d.isoformat()
sess = {}; rides = {}
for w in range(10):
    for off, ex, ty in [(0, ['flat_bench', 'inc_bench', 'iso_shoulder'], 'push'), (1, ['wide_pulldown', 'iso_row'], 'pull'), (3, ['leg_press'], 'legs')]:
        d = mon - datetime.timedelta(weeks=w) + datetime.timedelta(days=off)
        if d <= today: sess[k(d)] = {'label': ty.title(), 'type': ty, 'finished': True, 'exercises': {i: [{'weight': str(90 + (10 - w) * 2.5), 'reps': '8', 'done': True} for _ in range(3)] for i in ex}}
    d = mon - datetime.timedelta(weeks=w) + datetime.timedelta(days=5)
    if d <= today: rides[k(d)] = {'type': 'run', 'duration': '35', 'distance': '3.2'}
seed = {'settings:user': {'startDate': k(mon - datetime.timedelta(weeks=10)), 'unit': 'lbs', 'mode': 'program', 'name': 'T'}, 'data:sessions': sess, 'data:rides': rides}
fails = 0
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto('file://' + str(root / 'index.html?fresh=1'))
    pg.evaluate("s => Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit-test:'+k, JSON.stringify(v)))", seed); pg.reload(); pg.wait_for_timeout(700)
    check(pg.get_by_test_id('streak-chip').count() == 0, 'Log header has no streak chip')
    pg.get_by_text('Progress', exact=True).last.click(); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('week-streak').count() == 1 and pg.get_by_test_id('day-streak').count() == 1, 'chip opens Progress with week and day streaks')
    check(pg.get_by_test_id('milestone-card').count() == 1 and pg.get_by_test_id('week-balance').count() == 1, 'Overview has milestone and weekly balance cards')
    lw = pg.get_by_test_id('last-week')
    check(lw.count() == 1 and 'Last week' in lw.inner_text(), 'Overview shows the Last week card')
    check(lw.bounding_box()['y'] > pg.get_by_test_id('week-streak').bounding_box()['y'] and lw.bounding_box()['y'] < pg.get_by_test_id('milestone-card').bounding_box()['y'], 'Last week sits under Consistency and above Next milestone')
    check('of' in pg.get_by_test_id('lw-sessions').inner_text() and pg.get_by_test_id('lw-volume').inner_text().strip() != '', 'Last week shows sessions done of planned and volume')
    check(pg.get_by_test_id('week-balance').bounding_box()['y'] > pg.get_by_test_id('milestone-card').bounding_box()['y'], 'This week balance is at the bottom of Overview')
    check(pg.get_by_test_id('lw-rows').count() == 0, 'Details start closed')
    pg.get_by_test_id('lw-toggle').click(); pg.wait_for_timeout(150)
    check(pg.get_by_test_id('lw-rows').count() == 1 and pg.get_by_test_id('lw-toggle').inner_text().startswith('Hide'), 'Details opens the workout rows')
    pg.locator('button[data-testid^=lw-row-]').first.click(); pg.wait_for_timeout(300)
    check(pg.get_by_text('‹ Back').count() == 1, 'tapping a done row opens that workout')
    pg.get_by_text('‹ Back').click(); pg.wait_for_timeout(300)
    pg.get_by_test_id('pause-streak').click(); pg.wait_for_timeout(200)
    pg.get_by_text('1 week').first.click(); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('resume-streak').count() == 1, 'pausing shows Resume')
    pg.get_by_test_id('resume-streak').click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('pause-streak').count() == 1, 'resume restores the pause link')
    pg.get_by_test_id('milestone-card').click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('milestones').count() == 1, 'milestone card opens the Milestones page')
    pg.get_by_role('button', name='Back', exact=True).first.click(); pg.wait_for_timeout(200)
    pg.get_by_test_id('seg-strength').click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('strength-row').count() == 0 and pg.get_by_test_id('strength-group-Chest').get_attribute('aria-expanded') == 'false', 'Strength groups start collapsed')
    check(pg.evaluate("() => { const o = [...document.querySelectorAll('*')].find(e => e.children.length === 0 && e.textContent === 'Overall output'), g = document.querySelector('[data-testid=strength-group-Chest]'); return !!o && !!g && (o.compareDocumentPosition(g) & 4) > 0 }"), 'Overall output sits above the exercise groups')
    pg.get_by_test_id('strength-group-Chest').click(); pg.wait_for_timeout(150)
    check(pg.get_by_test_id('strength-row').count() >= 1, 'tapping a group opens its exercises'); pg.get_by_test_id('strength-group-Chest').click(); pg.wait_for_timeout(100)
    check(pg.get_by_text('est. max').count() >= 1, 'Strength rows label est. max')
    pg.get_by_test_id('help-est').click(); check(pg.get_by_text('Epley').count() + pg.get_by_text('estimate').count() >= 1, 'est. max help opens')
    pg.get_by_test_id('strength-group-Chest').click(); pg.get_by_text('Flat Lever Bench Press').first.click(); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('ex-chart').count() == 1, 'exercise page draws the chart')
    pg.get_by_role('button', name='Strength', exact=True).first.click(); pg.wait_for_timeout(200)
    pg.get_by_test_id('seg-cardio').click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('cardio-now').inner_text().strip() == ('35' if today.weekday() >= 5 else '0'), 'Cardio shows this week\'s minutes (the seeded run falls on Saturday)')
    check('150' in pg.get_by_test_id('cardio-pace').inner_text(), 'Cardio shows pace against the 150 min target')
    pg.get_by_test_id('cardio-target-edit').click(); pg.get_by_label('Weekly cardio target').fill('0'); pg.get_by_test_id('cardio-target-save').click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('cardio-pace').count() == 0, 'target 0 turns the pace line off')
    pg.get_by_test_id('seg-history').click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('hist-row').count() >= 2, 'History lists workouts and cardio')
    pg.get_by_test_id('hist-row').nth(1).click(); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('recap').count() >= 1 or pg.get_by_text('Back').count() >= 1, 'tapping a workout opens its page')
    check(not errs, 'no console errors ' + str(errs[:3]))
    b.close()
print('FAILS', fails); raise SystemExit(1 if fails else 0)

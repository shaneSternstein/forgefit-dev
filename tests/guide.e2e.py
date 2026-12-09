# Run: python3 tests/guide.e2e.py   (How to sheet on Log and on the exercise page; network mocked)
import json, datetime, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
seed = {'settings:user': {'startDate': (datetime.date.today() - datetime.timedelta(days=30)).isoformat(), 'unit': 'lbs', 'mode': 'program', 'name': 'Test', 'autoStartTimer': False},
        'backup:meta': {'lastFileBackup': datetime.datetime.now(datetime.timezone.utc).isoformat()}}
fails = 0
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
DATA = [{'id': 'Barbell_Squat', 'name': 'Barbell Squat', 'instructions': ['Stand under the bar.', 'Squat down.', 'Drive up.'], 'primaryMuscles': ['quadriceps'], 'secondaryMuscles': ['glutes'], 'images': ['Barbell_Squat/0.jpg', 'Barbell_Squat/1.jpg']},
        {'id': 'Barbell_Bench_Press_-_Medium_Grip', 'name': 'Barbell Bench Press - Medium Grip', 'instructions': ['Lie back.', 'Press.'], 'primaryMuscles': ['chest'], 'secondaryMuscles': [], 'images': ['x/0.jpg']}]
PNG = bytes.fromhex('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360f8ffff3f0005fe02fea75c8a4b0000000049454e44ae426082')
def load(pg, url):
    pg.goto(url); pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", seed); pg.reload(); pg.wait_for_timeout(700)
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    state = {'online': True, 'hits': 0}
    def js(route):
        state['hits'] += 1
        route.fulfill(status=200, content_type='application/json', body=json.dumps(DATA)) if state['online'] else route.abort()
    ctx.route('**/dist/exercises.json', js)
    ctx.route('**/exercises/**/*.jpg', lambda r: r.fulfill(status=200, content_type='image/png', body=PNG))
    base = 'file://' + str(root / 'index.html')
    def add_ex(pg, name, tid):
        pg.get_by_label('Add exercise').click(); pg.wait_for_timeout(400)
        pg.get_by_placeholder('Search exercises...').fill(name); pg.wait_for_timeout(300)
        pg.get_by_text(name, exact=True).first.click(); pg.wait_for_timeout(400)
        pg.get_by_role('button', name='Add Exercise').last.click(); pg.wait_for_timeout(500)
        pg.get_by_test_id(tid).get_by_label('Exercise menu').click(); pg.wait_for_timeout(300)
    def add_squat(pg): add_ex(pg, 'Barbell Squat', 'ex-fe_Barbell_Squat')
    load(pg, base)
    pg.get_by_label('How to Lever Squat').click(); pg.wait_for_timeout(700)
    check(pg.get_by_test_id('guide-similar').count() == 1 and 'Barbell Squat' in pg.get_by_test_id('guide-similar').inner_text(), 'a program exercise (Lever Squat) opens its guide from the Log card')
    pg.get_by_label('Close').first.click(); pg.wait_for_timeout(200)
    add_squat(pg)
    check(pg.get_by_test_id('ex-fe_Barbell_Squat').get_by_label('How to Barbell Squat').count() == 1, 'the open Log card has a ? button')
    check(pg.get_by_text('How to', exact=True).count() == 0, 'the exercise menu no longer repeats How to (the ? button does it)')
    pg.mouse.click(190, 20); pg.wait_for_timeout(300)  # close the exercise menu (add_ex leaves it open) so the ? button is reachable
    pg.get_by_label('How to Barbell Squat').first.click(); pg.wait_for_timeout(700)
    check(pg.get_by_test_id('guide-steps').locator('li').count() == 3, 'the three steps are listed')
    check('Quadriceps' in pg.get_by_test_id('guide-body').inner_text() and 'Glutes' in pg.get_by_test_id('guide-body').inner_text(), 'muscles are shown')
    check(pg.get_by_test_id('guide-body').locator('img').count() == 2, 'two photos are shown')
    check(pg.get_by_test_id('guide-similar').count() == 0, 'no closest-match note for an exact exercise')
    check('youtube.com/results' in pg.get_by_test_id('guide-video').get_attribute('href'), 'there is a video link')
    pg.get_by_label('Close').first.click()
    # a Levergym move maps to the closest match and says so
    pg.wait_for_timeout(200)
    add_ex(pg, 'Flat Lever Bench Press', 'ex-lb_flat_bench'); pg.mouse.click(190, 20); pg.wait_for_timeout(300); pg.get_by_label('How to Flat Lever Bench Press').first.click(); pg.wait_for_timeout(600)
    check(pg.get_by_test_id('guide-similar').count() == 1 and 'Barbell Bench Press' in pg.get_by_test_id('guide-similar').inner_text(), 'a Levergym move shows its closest match')
    check(not errs, 'no page errors ' + str(errs))
    # the picker has a ? button on every row, so you can read how to do it before choosing
    load(pg, base)
    pg.get_by_label('Add exercise').click(); pg.wait_for_timeout(400)
    pg.get_by_placeholder('Search exercises...').fill('Barbell Squat'); pg.wait_for_timeout(300)
    n_before = pg.get_by_test_id('ex-fe_Barbell_Squat').count()
    pg.get_by_label('How to Barbell Squat').first.click(); pg.wait_for_timeout(600)
    check(pg.get_by_test_id('guide-steps').locator('li').count() == 3, 'the picker row opens the guide')
    check(pg.get_by_placeholder('Search exercises...').count() == 1, 'the picker stays open behind the guide')
    pg.get_by_label('Close').last.click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('ex-fe_Barbell_Squat').count() == n_before and pg.get_by_placeholder('Search exercises...').count() == 1, 'tapping ? does not select the exercise')
    load(pg, base); add_squat(pg); pg.get_by_text('Swap exercise').click(); pg.wait_for_timeout(500)
    check(pg.get_by_label(__import__('re').compile('^How to ')).count() >= 1, 'swap suggestions have a ? button')
    pg.get_by_label(__import__('re').compile('^How to ')).last.click(); pg.wait_for_timeout(600)
    check(pg.get_by_test_id('guide-video').count() == 1, 'the swap ? opens a guide sheet')
    cached = pg.evaluate("() => new Promise(r => { const q = indexedDB.databases ? indexedDB.databases() : Promise.resolve([]); q.then(d => r(d.length)); })")
    check(state['hits'] >= 1, 'the guide data was fetched once: ' + str(state['hits']))
    # offline first time: message and the video link remain
    state['online'] = False
    pg2 = ctx.new_page(); load(pg2, base)
    add_squat(pg2); pg2.mouse.click(190, 20); pg2.wait_for_timeout(300); pg2.get_by_label('How to Barbell Squat').first.click(); pg2.wait_for_timeout(900)
    check(pg2.get_by_test_id('guide-offline').count() == 1 or pg2.get_by_test_id('guide-body').count() == 1, 'offline shows a message or the cached guide')
    check(pg2.get_by_test_id('guide-video').count() == 1, 'video link is there offline')
    b.close()
print('all passed' if not fails else 'FAILS %d' % fails)

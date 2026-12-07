# Run: python3 tests/recommend.e2e.py   (Playwright: Balance rows, Fix cards, Add to plan edits the draft, equipment in Settings)
import datetime, sys, pathlib, re
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
today = datetime.date.today(); mon = today - datetime.timedelta(days=today.weekday())
fails = 0
def scope_today(pg):
    try: pg.get_by_test_id('scope-today').click(timeout=2000); pg.get_by_test_id('scope-apply').click(); pg.wait_for_timeout(300)
    except Exception: pass
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
def load(b, settings=None):
    pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.route('**/dist/exercises.json', lambda r: r.fulfill(status=200, content_type='application/json', body='[]'))
    pg.goto('file://' + str(root / 'index.html'))
    s = {'startDate': (mon - datetime.timedelta(days=14)).isoformat(), 'unit': 'lbs', 'mode': 'program', 'aims': {'Hamstrings': [10, 16], 'Calves': [10, 16], 'Chest': [8, 12]}}; s.update(settings or {})
    pg.evaluate("s => { localStorage.clear(); localStorage.setItem('forgefit:settings:user', JSON.stringify(s)) }", s); pg.reload(); pg.wait_for_timeout(600)
    return pg, errs
def ls(pg, k): return pg.evaluate("k => JSON.parse(localStorage.getItem('forgefit:' + k))", k)
def open_fix(pg):
    pg.get_by_text('Program', exact=True).last.click(); pg.wait_for_timeout(300)
    pg.get_by_role('button', name='Fix balance').click(); pg.wait_for_timeout(500)
    pg.get_by_test_id('balance-view').get_by_role('button', name=re.compile(' Behind$')).first.click(); pg.wait_for_timeout(400)
def days_of(pg):
    ds = ls(pg, 'program:days')
    return [e for dd in ds for ex in (dd['exercises'].values() if isinstance(dd['exercises'], dict) else [dd['exercises']]) for e in ex] if ds else []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg, errs = load(b)
    open_fix(pg)
    d = pg.get_by_role('dialog')
    check(pg.get_by_test_id('fix-view').count() == 1 and pg.get_by_role('tab', name='Balance').get_attribute('aria-selected') == 'true', 'Fix on the board opens Balance, and a Behind muscle opens its Fix view')
    check(pg.get_by_test_id('top-picks').count() == 0 and d.get_by_role('button', name=re.compile('^Apply all')).count() == 0 and d.get_by_role('button', name='More options').count() == 0, 'no Top picks, Apply all or More options')
    grp = pg.get_by_test_id('fix-view').locator('div').first.inner_text()
    check(pg.get_by_test_id('fix-now').count() == 1 and 'aim' in pg.get_by_test_id('fix-now').inner_text(), 'the Fix view says where the muscle is now and the aim: ' + pg.get_by_test_id('fix-now').inner_text())
    cards = pg.get_by_test_id('fix-card')
    check(cards.count() == 3, 'three cards to start')
    check(' sets' in cards.first.inner_text() and '→' in cards.first.inner_text(), 'each card says from → to sets')
    check(cards.first.get_by_label(re.compile('^How to ')).count() == 1, 'each suggestion card has a ? How to button')
    cards.first.get_by_label(re.compile('^How to ')).click(); pg.wait_for_timeout(500)
    check(pg.get_by_test_id('guide-video').count() == 1 and pg.get_by_test_id('fix-view').count() == 1, 'the ? opens the guide and the Fix view stays put')
    pg.get_by_label('Close').last.click(); pg.wait_for_timeout(200)
    pg.screenshot(path='/tmp/fix-view.png')
    first = cards.first.locator('div').first.inner_text().split('\n')[0]
    cards.first.get_by_role('button', name=re.compile('^Not this one')).click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('fix-card').count() == 3 and first not in pg.get_by_test_id('fix-view').inner_text(), 'the X dismisses a card and another takes its place')
    pg.get_by_role('button', name='Show more').click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('fix-card').count() == 6, 'Show more adds three')
    pg.get_by_role('button', name=re.compile('^Browse all')).click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('browse-all').count() == 1 and pg.get_by_test_id('browse-all').get_by_role('button', name=re.compile('^Add ')).count() >= 3, 'Browse all lists every exercise for the muscle')
    pg.get_by_label('Search exercises').fill('zzzzqq'); pg.wait_for_timeout(150)
    check('Nothing matches' in pg.get_by_test_id('browse-all').inner_text(), 'and searches it')
    pg.get_by_label('Search exercises').fill(''); pg.wait_for_timeout(100)
    pg.get_by_role('button', name=re.compile('^Browse all')).click(); pg.wait_for_timeout(100)
    check(not days_of(pg) and ls(pg, 'program:days') is None, 'nothing is saved while you browse')
    card = pg.get_by_test_id('fix-card').first
    name = card.locator('div').first.inner_text().split('\n')[0]
    sel = card.get_by_label(re.compile('^Day for ')).first
    cur = sel.input_value(); other = [o for o in sel.locator('option').evaluate_all('els => els.map(e => e.value)') if o != cur][0]
    sel.select_option(other); pg.wait_for_timeout(100)
    card.get_by_role('button', name=re.compile('^Add to plan')).click(); pg.wait_for_timeout(400)
    check(pg.get_by_test_id('fix-card-added').count() == 1 and 'In your plan draft' in pg.get_by_test_id('fix-card-added').inner_text(), 'Add to plan flips the card to "In your plan draft"')
    check(ls(pg, 'program:days') is None, 'the program is not saved yet')
    check(pg.get_by_test_id('unsaved-bar-other').count() == 1, 'a bar says changes are not saved')
    pg.get_by_role('button', name='Review in Plan').last.click(); pg.wait_for_timeout(400)
    check(pg.get_by_test_id('new-tag').count() == 1 and pg.get_by_test_id('unsaved-bar').count() == 1 and '1 change not saved' in pg.get_by_test_id('unsaved-bar').inner_text(), 'Review in Plan shows the NEW row and "1 change not saved"')
    check('unsaved edits' in pg.get_by_test_id('balance-ribbon-plan').inner_text(), 'the pinned ribbon reads the draft')
    pg.get_by_role('button', name='Save changes').click(); pg.wait_for_timeout(500)
    sv = days_of(pg)
    check(any(e['name'] == name and e['id'].startswith('custom_') for e in sv), 'Save changes saves the exercise into the program')
    dys = ls(pg, 'program:days'); lists = dys[int(other)]['exercises'].values() if isinstance(dys[int(other)]['exercises'], dict) else [dys[int(other)]['exercises']]
    check(any(e['name'] == name for l in lists for e in l), 'on the day you picked (' + dys[int(other)]['label'] + ')')
    check(pg.get_by_test_id('unsaved-bar').count() == 0 and pg.get_by_test_id('new-tag').count() == 0, 'saving clears the bar and the NEW tags')
    check(not errs, 'no console or page errors' + (' -> ' + '; '.join(errs[:3]) if errs else ''))
    pg.close()

    # discard from Fix
    pg, errs = load(b)
    open_fix(pg)
    pg.get_by_test_id('fix-card').first.get_by_role('button', name=re.compile('^(Add to plan|Swap in)')).click(); pg.wait_for_timeout(300)
    pg.get_by_role('tab', name=re.compile('^Plan')).click(); pg.wait_for_timeout(300)
    pg.get_by_role('button', name='Discard changes').click(); pg.wait_for_timeout(400)
    check(ls(pg, 'program:days') is None and pg.get_by_test_id('new-tag').count() == 0, 'Discard throws the added exercise away')
    check(not errs, 'no console or page errors (discard)' + (' -> ' + '; '.join(errs[:3]) if errs else ''))
    pg.close()

    # Balance tab: sorted rows, tap a Behind muscle
    pg, errs = load(b)
    pg.get_by_text('Program', exact=True).last.click(); pg.wait_for_timeout(300)
    pg.get_by_role('button', name='Balance details').click(); pg.wait_for_timeout(400)
    rows = pg.get_by_test_id('bal-row'); labels = [rows.nth(i).get_attribute('aria-label') for i in range(rows.count())]
    st = [l.rsplit(' ', 1)[-1] if not l.endswith('On aim') else 'On' for l in labels]
    rank = {'Behind': 0, 'Above': 1, 'On': 2}
    check(len(labels) == 10 and [rank[x] for x in st] == sorted(rank[x] for x in st), 'Balance lists ten muscles: Behind, then Above, then On aim: ' + ', '.join(labels))
    check(pg.get_by_role('button', name=re.compile('^Whole program')).count() == 0 and pg.get_by_role('group', name='Phase').count() == 1, 'phase chips, no Whole program')
    first_behind = [l for l in labels if l.endswith('Behind')]
    if first_behind:
        pg.get_by_test_id('balance-view').get_by_role('button', name=first_behind[0], exact=True).click(); pg.wait_for_timeout(400)
        check(pg.get_by_test_id('fix-view').count() == 1 and first_behind[0].replace(' Behind', '') in pg.get_by_test_id('fix-view').inner_text(), 'tapping a Behind muscle opens its Fix view')
        pg.get_by_role('button', name='Back to Balance').click(); pg.wait_for_timeout(200)
        check(pg.get_by_test_id('balance-view').count() == 1, 'Back returns to Balance')
    ab = [l for l in labels if l.endswith('Above')]
    if ab:
        pg.get_by_test_id('balance-view').get_by_role('button', name=ab[0], exact=True).click(); pg.wait_for_timeout(400)
        g = ab[0].replace(' Above', '')
        check('Trim ' + g in pg.get_by_test_id('fix-view').inner_text() and pg.get_by_test_id('fix-card').count() >= 2, 'tapping an Above muscle opens Trim with cards (%d)' % pg.get_by_test_id('fix-card').count())
        c0 = pg.get_by_test_id('fix-card').first; nm0 = c0.locator('div').first.inner_text().split('\n')[0]
        check('→' in c0.inner_text() and re.search(r'(Drop a set|Remove)', c0.inner_text(), re.I), 'each Trim card says what it does and the sets after')
        c0.get_by_role('button', name=re.compile('^(Drop a set|Remove)')).click(); pg.wait_for_timeout(400)
        check(pg.get_by_test_id('fix-card-added').count() == 1 and ls(pg, 'program:days') is None, 'trimming edits the draft only')
        pg.get_by_role('button', name='Review in Plan').last.click(); pg.wait_for_timeout(300)
        pg.get_by_role('button', name='Save changes').click(); pg.wait_for_timeout(500)
        check(ls(pg, 'program:days') is not None, 'Save changes saves the trim')
    check(not errs, 'no console or page errors (balance)' + (' -> ' + '; '.join(errs[:3]) if errs else ''))
    pg.close()

    # equipment via Settings
    pg, errs = load(b)
    pg.locator('button').first.click(); pg.wait_for_timeout(300)
    check(pg.get_by_text('Equipment (used by recommendations)').count() == 1, 'Settings has an Equipment section')
    check(pg.get_by_role('button', name=re.compile('^\u2713 ')).count() == 11, 'all 11 equipment types start enabled')
    for t in ['Levergym', 'Dumbbells', 'Barbell', 'Cable', 'Machine', 'Kettlebells', 'Bands', 'Smith machine', 'Pull-up bar', 'Other']:
        pg.get_by_role('button', name='\u2713 ' + t, exact=True).click()
    pg.get_by_role('button', name='\u2713 Bodyweight', exact=True).click(); pg.wait_for_timeout(200)
    check(pg.get_by_role('button', name='\u2713 Bodyweight', exact=True).count() == 1, 'the last enabled type cannot be switched off')
    pg.get_by_role('button', name='Save Changes').click(); pg.wait_for_timeout(400); scope_today(pg)
    st = ls(pg, 'settings:user')
    check(st.get('equipmentOff') == ['Levergym', 'Dumbbells', 'Barbell', 'Cable', 'Machine', 'Kettlebells', 'Bands', 'Smith machine', 'Pull-up bar', 'Other'] and 'equipment' not in st, 'switched-off equipment saved in settings:user (equipmentOff)')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    open_fix(pg)
    t = pg.get_by_test_id('fix-view').inner_text()
    check('Levergym' not in t and 'Dumbbells' not in t and 'Barbell' not in t and 'Cable' not in t, 'suggestions now use bodyweight only')
    check(pg.get_by_test_id('fix-card').count() >= 1 or 'No suggestions' in t, 'bodyweight cards, or a plain no-suggestions message')
    pg.screenshot(path='/tmp/recs-bodyweight.png')
    check(not errs, 'no console or page errors (equipment)' + (' -> ' + '; '.join(errs[:3]) if errs else ''))
    b.close()
sys.exit(1 if fails else 0)

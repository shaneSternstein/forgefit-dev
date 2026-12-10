# Run: python3 tests/body.e2e.py   (Body measurements on the built index.html: off by default, first measure, figure, timeline, muscle sheet, edit/delete, backup round trip, women's figure, cm, reminder)
import json, datetime, pathlib, tempfile
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
today = datetime.date.today(); d = lambda n: (today - datetime.timedelta(days=n)).isoformat()
base_settings = {'startDate': d(120), 'unit': 'lbs', 'mode': 'program', 'name': 'Test'}
body_on = {'on': True, 'sex': 'm', 'height': 70, 'share': 'typical', 'exaggerate': 1, 'remind': True}
entries = {d(84): {'neck': 15, 'shoulders': 44.5, 'chest': 37, 'waist': 31, 'arm': {'l': 12.25, 'r': 12.5}, 'thigh': {'l': 20.5, 'r': 20.75}},
           d(28): {'chest': 39.5, 'shoulders': 46, 'arm': {'l': 13.75, 'r': 14}}, d(1): {'chest': 40.5, 'arm': {'l': 14.25, 'r': 14.5}, 'waist': 30.5}}
fails = 0
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
def load(pg, url, settings=None, ents=None, extra=None):
    seed = {'settings:user': {**base_settings, **(settings or {})}, **({'body:entries': ents} if ents else {}), **(extra or {})}
    pg.goto(url); pg.evaluate("s => { localStorage.clear(); Object.entries(s).forEach(([k,v]) => localStorage.setItem('forgefit:'+k, JSON.stringify(v))) }", seed); pg.reload(); pg.wait_for_timeout(700)
def progress(pg): pg.get_by_role('button', name='Progress').last.click(); pg.wait_for_timeout(400)
def btab(pg):
    pg.get_by_test_id('seg-body').click(); pg.wait_for_timeout(500)
def stored(pg, k): return pg.evaluate("k => JSON.parse(localStorage.getItem('forgefit:' + k) || 'null')", k)
tmp = pathlib.Path(tempfile.mkdtemp())
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}, accept_downloads=True); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    base = 'file://' + str(root / 'index.html')

    # off by default
    load(pg, base); progress(pg)
    check(pg.get_by_test_id('seg-body').count() == 0 and pg.get_by_test_id('seg-history').count() == 1, 'Body is off by default: no Body tab in Progress')
    check(pg.get_by_test_id('body-nudge').count() == 0, 'no reminder when Body is off')
    pg.get_by_label('Settings').first.click(); pg.wait_for_timeout(300)
    check('Body measurements' in pg.inner_text('body') and pg.get_by_test_id('body-status').inner_text() == 'Off' and pg.get_by_test_id('body-group').get_attribute('aria-expanded') == 'false' and pg.get_by_role('switch', name='Track body measurements').count() == 0, 'Settings shows a closed Body group with status Off')
    pg.get_by_test_id('body-group').click(); pg.wait_for_timeout(200)
    check(pg.get_by_role('switch', name='Track body measurements').count() == 1, 'tapping the group rolls it open')
    check(pg.get_by_test_id('set-height-ft').count() == 0, 'its options stay hidden until it is on')
    pg.get_by_role('switch', name='Track body measurements').click(); pg.wait_for_timeout(200)
    t = pg.inner_text('body'); tl = t.lower()
    check("men's" in tl and 'from my training' in tl and 'standard split' in tl and 'how muscle growth is split' in tl and 'exaggerate change' in tl and 'measure reminder' in tl, 'turning it on shows figure, share, exaggerate and reminder settings')
    check('react-native-body-highlighter' in t and 'MIT' in t and 'ELABBASSI Hicham' in t, 'Settings credits the drawings (MIT notice)')
    pg.get_by_text('Save Changes').click(); pg.wait_for_timeout(400)
    check(stored(pg, 'settings:user').get('body', {}).get('on') is True, 'the switch is saved in settings')
    progress(pg); check(pg.get_by_test_id('seg-body').count() == 1, 'the Body tab appears once it is on'); btab(pg)
    card = pg.get_by_test_id('body-empty'); check(card.count() == 1 and 'add your first measurements' in card.inner_text().lower(), 'the Body tab shows an empty state')

    # first measurement: asks figure and height, skipped sites stay empty
    card.get_by_text('Measure', exact=True).click(); pg.wait_for_timeout(300)
    sh = pg.get_by_test_id('measure-sheet'); check(sh.count() == 1 and pg.get_by_test_id('sex-m').count() == 1, 'Measure sheet asks Men\'s or Women\'s the first time')
    pg.get_by_test_id('m-chest').fill('40'); pg.get_by_text('Save', exact=True).last.click(); pg.wait_for_timeout(200)
    check('Pick' in pg.get_by_test_id('measure-error').inner_text(), 'saving without a figure choice is refused')
    pg.get_by_test_id('sex-m').click(); pg.get_by_text('Save', exact=True).last.click(); pg.wait_for_timeout(200)
    check('height' in pg.get_by_test_id('measure-error').inner_text().lower(), 'saving without height is refused')
    pg.get_by_test_id('m-ft').fill('5'); pg.get_by_test_id('m-in').fill('10'); pg.get_by_test_id('m-arm-l').fill('99'); pg.get_by_text('Save', exact=True).last.click(); pg.wait_for_timeout(200)
    check('Arm' in pg.get_by_test_id('measure-error').inner_text() and 'off' in pg.get_by_test_id('measure-error').inner_text(), 'an impossible number is refused by name')
    pg.get_by_test_id('m-arm-l').fill('13'); pg.get_by_test_id('m-arm-r').fill('13.25'); pg.get_by_text('Save', exact=True).last.click(); pg.wait_for_timeout(500)
    e = stored(pg, 'body:entries'); k = list(e)[0]
    check(k == today.isoformat() and e[k].get('chest') == 40 and e[k]['arm'] == {'l': 13, 'r': 13.25} and 'waist' not in e[k], 'only the filled boxes are stored, dated today, in inches')
    bs = stored(pg, 'settings:user')['body']; check(bs['sex'] == 'm' and bs['height'] == 70, 'figure and height are saved once')
    check(pg.get_by_test_id('measure-sheet').count() == 0 and pg.get_by_test_id('body-empty').count() == 0 and pg.get_by_test_id('fig-front').count() == 1, 'the sheet closes and the tab shows the figure')
    check('first measurements are in' in pg.get_by_test_id('body-card').inner_text(), 'one entry: the changes box says to measure again later')

    # body page with a skipped site
    check(pg.get_by_test_id('body-screen').count() == 1 and pg.get_by_test_id('fig-front').count() == 1 and pg.get_by_test_id('fig-back').count() == 1, 'Body tab shows front and back figures')
    dashed = pg.evaluate("() => [...document.querySelectorAll('[data-testid=fig-front] path[data-s=quadriceps]')].every(p => p.getAttribute('stroke-dasharray'))")
    check(dashed, 'a muscle whose tape site was skipped (quads, no thigh) is drawn dashed')
    pg.locator('[data-testid=fig-front] path[data-s=quadriceps]').first.click(); pg.wait_for_timeout(300)
    check('Not measured yet' in pg.get_by_test_id('muscle-sheet').inner_text() and 'Thigh' in pg.get_by_test_id('muscle-sheet').inner_text(), 'tapping it says what to measure')
    pg.get_by_label('Close').last.click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('body-time').count() == 0, 'one entry: no timeline slider yet')
    check(pg.get_by_test_id('ghost').is_disabled(), 'the Start shape button waits for a second entry')

    # seeded history: timeline, modes, muscle sheet
    load(pg, base, {'body': body_on}, entries); progress(pg); btab(pg)
    card = pg.get_by_test_id('body-card'); top = [x.inner_text() for x in pg.get_by_test_id('body-top').all()]
    check(len(top) == 3 and top[0] == '+3.5″', 'Body tab lists the three biggest changes, chest first: ' + str(top))
    check(card.get_by_text('Waist').count() == 1 and card.get_by_text('Neck').count() == 0, 'trend lines only for places measured more than once')
    check(pg.get_by_test_id('body-time').count() == 1, 'timeline slider shows with several entries')
    def fill_of(sel): return pg.evaluate("s => document.querySelector(s).getAttribute('fill')", sel)
    f0 = fill_of('[data-testid=fig-front] path[data-s=chest]')
    pg.get_by_test_id('tint-grow').click(); pg.wait_for_timeout(200); f1 = fill_of('[data-testid=fig-front] path[data-s=chest]')
    check(f0 != f1 and f1.startswith('rgb'), 'Growth colours the chest, Shape does not')
    check('less to more growth' in pg.get_by_test_id('body-hint').inner_text(), 'the hint explains the colour')
    pg.get_by_test_id('tint-train').click(); pg.wait_for_timeout(200)
    check('this week' in pg.get_by_test_id('body-hint').inner_text(), 'This week mode explains itself')
    w1 = fill_of('[data-testid=fig-front] path[data-s=chest]'); check(w1.startswith('url('), 'with no sets logged this week the figure stays uncoloured')
    pg.get_by_test_id('tint-off').click(); pg.get_by_test_id('ghost').click(); pg.wait_for_timeout(200)
    check('start shape' in pg.get_by_test_id('body-hint').inner_text(), 'Start shows the dashed start shape')
    w_now = pg.get_by_test_id('body-when').inner_text()
    pg.get_by_test_id('body-time').fill('0'); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('body-when').inner_text() != w_now, 'dragging the timeline changes the date')
    c0 = pg.evaluate("() => document.querySelector('[data-testid=fig-front] path[data-s=chest]').getAttribute('d')")
    pg.get_by_test_id('body-time').fill('2'); pg.wait_for_timeout(300)
    c2 = pg.evaluate("() => document.querySelector('[data-testid=fig-front] path[data-s=chest]').getAttribute('d')")
    check(c0 != c2, 'the chest drawing changes shape along the timeline')
    pg.locator('[data-testid=fig-front] path[data-s=biceps][data-side="0"]').first.click(); pg.wait_for_timeout(300)
    ms = pg.get_by_test_id('muscle-sheet').inner_text(); check('+2' in pg.get_by_test_id('muscle-delta').inner_text() and ('standard split' in ms) and 'estimate' in ms, 'tapping biceps shows the arm tape change and the credited share as an estimate: ' + ms.replace('\n', ' | '))
    check(pg.get_by_test_id('muscle-level').inner_text().strip() != '', 'it shows a level word')
    pg.get_by_label('Close').last.click(); pg.wait_for_timeout(200)
    pg.locator('[data-testid=fig-front] path[data-s=abs]').first.click(); pg.wait_for_timeout(300)
    check('outline only' in pg.get_by_test_id('muscle-sheet').inner_text(), 'abs: waist change is outline only, not muscle growth')
    pg.get_by_label('Close').last.click(); pg.wait_for_timeout(200)
    aria = pg.evaluate("() => document.querySelectorAll('[data-testid=fig-front] path[role=button][aria-label]').length")
    check(aria > 10, 'muscles are buttons with names for keyboards and screen readers (%d)' % aria)
    pg.locator('[data-testid=fig-front] path[data-s=chest]').first.focus(); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
    check('Chest' in pg.get_by_test_id('muscle-sheet').inner_text(), 'Enter on a focused muscle opens its sheet')
    pg.get_by_label('Close').last.click(); pg.wait_for_timeout(200)

    # past entries: edit and delete
    pg.get_by_test_id('past-entries').click(); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('entries-list').locator('button').count() == 3, 'Past entries lists every date')
    pg.get_by_test_id('entry-' + d(1)).click(); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('m-chest').input_value() == '40.5', 'editing opens that day\'s numbers')
    pg.get_by_test_id('m-chest').fill('41'); pg.get_by_text('Save', exact=True).last.click(); pg.wait_for_timeout(400)
    check(stored(pg, 'body:entries')[d(1)]['chest'] == 41, 'an edit is saved on the same date')
    pg.get_by_test_id('past-entries').click(); pg.get_by_test_id('entry-' + d(28)).click(); pg.wait_for_timeout(300)
    pg.get_by_test_id('delete-entry').click(); pg.get_by_text('Delete entry').click(); pg.wait_for_timeout(400)
    check(d(28) not in stored(pg, 'body:entries') and len(stored(pg, 'body:entries')) == 2, 'delete asks first, then removes the entry')

    # backup round trip and old backups
    pg.get_by_label('Settings').first.click(); pg.get_by_test_id('open-backup').click(); pg.wait_for_timeout(400)
    with pg.expect_download() as dl: pg.get_by_test_id('backup-now').click()
    f = tmp / 'bk.json'; dl.value.save_as(f); data = json.loads(f.read_text())
    check('body:entries' in data['data'] and 'settings:user' in data['data'], 'the backup file carries the body entries')
    old = {**data, 'data': {k: v for k, v in data['data'].items() if k != 'body:entries'}}; (tmp / 'old.json').write_text(json.dumps(old))
    load(pg, base); pg.get_by_label('Settings').first.click(); pg.get_by_test_id('open-backup').click(); pg.wait_for_timeout(300)
    pg.get_by_test_id('backup-file').set_input_files(str(f)); pg.wait_for_timeout(300); pg.get_by_test_id('import-go').click(); pg.wait_for_timeout(1300)
    check(len(stored(pg, 'body:entries') or {}) == 2 and stored(pg, 'settings:user')['body']['on'], 'importing the backup restores entries and the Body setting')
    pg.get_by_label('Settings').first.click(); pg.get_by_test_id('open-backup').click(); pg.wait_for_timeout(300)
    pg.get_by_test_id('backup-file').set_input_files(str(tmp / 'old.json')); pg.wait_for_timeout(300); pg.get_by_test_id('import-go').click(); pg.wait_for_timeout(1300)
    progress(pg); btab(pg); check(pg.get_by_test_id('body-empty').count() == 1 and not pg.evaluate("() => window.__err"), 'a backup made before Body existed imports cleanly (empty Body card)')

    # women's figure: under bust drives the figure, bust is recorded only
    wset = {'body': {**body_on, 'sex': 'f', 'height': 65}}
    went = {d(60): {'chest': 29, 'bust': 34, 'waist': 27, 'arm': {'l': 10, 'r': 10}}, d(2): {'chest': 31, 'bust': 38, 'waist': 27, 'arm': {'l': 10.5, 'r': 10.5}}}
    load(pg, base, wset, went); progress(pg); btab(pg)
    top = [x.inner_text() for x in pg.get_by_test_id('body-top').all()]; names = pg.get_by_test_id('body-card').inner_text()
    check('Under bust' in names and 'Bust' in names.replace('Under bust', ''), 'women: trend lines include Under bust and Bust')
    check(top[0] == '+2″' and all('Bust' not in x for x in top), 'women: top changes never list bust (it is recorded only)')
    check(pg.evaluate("() => document.querySelectorAll('[data-testid=fig-front] path').length") > 10, 'women\'s figure draws')
    pg.get_by_test_id('past-entries').click(); pg.get_by_test_id('entry-' + d(2)).click(); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('m-chest').count() == 1 and 'Under bust' in pg.get_by_test_id('measure-sheet').inner_text() and 'recorded only' in pg.get_by_test_id('measure-sheet').inner_text(), 'women\'s Measure sheet: Under bust, and Bust marked recorded only')
    pg.get_by_label('Close').last.click(); pg.wait_for_timeout(200)

    # centimetres follow the weight unit
    load(pg, base, {'unit': 'kg', 'body': body_on}, entries); progress(pg); btab(pg)
    check('cm' in pg.get_by_test_id('body-card').inner_text() and '″' not in pg.get_by_test_id('body-top').first.inner_text(), 'kg users see centimetres')
    pg.get_by_test_id('body-screen').get_by_text('Measure', exact=True).first.click(); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('m-height').count() == 1 and pg.get_by_test_id('m-ft').count() == 0 and pg.get_by_test_id('m-chest').input_value() == '102.9', 'Measure sheet is in cm: one height box, last chest 40.5 in = 102.9 cm')
    pg.get_by_test_id('m-chest').fill('104'); pg.get_by_text('Save', exact=True).last.click(); pg.wait_for_timeout(400)
    check(abs(stored(pg, 'body:entries')[today.isoformat()]['chest'] - 40.94) < .02, 'cm entered is stored as inches (104 cm = 40.94 in)')

    # reminder
    load(pg, base, {'body': body_on}, {d(30): {'chest': 40}})
    n = pg.get_by_test_id('body-nudge'); check(n.count() == 1 and '4 weeks ago' in n.inner_text(), 'Log shows a measure reminder after 4 weeks')
    pg.get_by_label('Remind me tomorrow').last.click(); pg.wait_for_timeout(200)
    check(pg.get_by_test_id('body-nudge').count() == 0, 'Later hides it')
    pg.reload(); pg.wait_for_timeout(600); check(pg.get_by_test_id('body-nudge').count() == 0, 'and it stays hidden until tomorrow')
    load(pg, base, {'body': body_on}, {d(30): {'chest': 40}}); pg.get_by_test_id('nudge-measure').click(); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('measure-sheet').count() == 1, 'the reminder opens the Measure sheet')
    load(pg, base, {'body': {**body_on, 'remind': False}}, {d(30): {'chest': 40}}); check(pg.get_by_test_id('body-nudge').count() == 0, 'no reminder when turned off in Settings')
    load(pg, base, {'body': body_on}, {d(10): {'chest': 40}}); check(pg.get_by_test_id('body-nudge').count() == 0, 'no reminder when measured within 4 weeks')
    load(pg, base, {'body': body_on}); check(pg.get_by_test_id('body-nudge').count() == 0, 'no reminder before the first measurement')

    # damaged storage never breaks the app
    load(pg, base, {'body': body_on}, {'junk': 5, d(3): {'chest': 'abc', 'arm': 7000}}); progress(pg); btab(pg)
    check(pg.get_by_test_id('body-empty').count() == 1, 'damaged entries are ignored, the app still loads')

    # where to measure: tips, a ? per place, the how-to card with the tape line, and the muscle sheet link
    load(pg, base, {'body': body_on}); progress(pg); btab(pg); pg.get_by_test_id('body-empty').get_by_text('Measure', exact=True).click(); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('tips-list').count() == 1, 'first time: the measuring tips are open')
    for sid in ['neck', 'shoulders', 'chest', 'waist', 'hips', 'arm', 'thigh', 'calf']: check(pg.get_by_test_id('how-' + sid).count() == 1, 'a ? beside ' + sid) if sid in ('neck', 'arm', 'calf') else None
    pg.get_by_test_id('how-arm').click(); pg.wait_for_timeout(300)
    hs = pg.get_by_test_id('how-sheet'); check(hs.count() == 1 and 'halfway' in hs.inner_text().lower() and pg.get_by_test_id('tape-lines').count() == 1, 'the ? opens the how-to card with a tape line on the figure')
    check(pg.get_by_test_id('measure-sheet').count() == 1, 'the Measure sheet stays underneath')
    pg.get_by_role('button', name='Close').last.click(); pg.wait_for_timeout(250)
    check(pg.get_by_test_id('how-sheet').count() == 0 and pg.get_by_test_id('measure-sheet').count() == 1, 'closing the card returns to Measure')
    pg.get_by_test_id('tips-toggle').click(); check(pg.get_by_test_id('tips-list').count() == 0, 'the tips fold away')
    load(pg, base, {'body': body_on}, entries); progress(pg); btab(pg); pg.get_by_test_id('body-screen').get_by_text('Measure', exact=True).first.click(); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('tips-list').count() == 0, 'with past entries the tips start folded')
    load(pg, base, {'body': {**body_on, 'sex': 'f'}}, {d(5): {'chest': 31, 'bust': 35}}); progress(pg); btab(pg); pg.get_by_test_id('body-screen').get_by_text('Measure', exact=True).first.click(); pg.wait_for_timeout(300)
    pg.get_by_test_id('how-chest').click(); pg.wait_for_timeout(300); check('under the bust' in pg.get_by_test_id('how-sheet').inner_text().lower(), "women's chest card says under the bust")
    load(pg, base, {'body': body_on}, entries); progress(pg); btab(pg)
    pg.get_by_label('Chest', exact=False).first.click(force=True); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('muscle-how').count() == 1, 'the muscle sheet offers How to measure')
    pg.get_by_test_id('muscle-how').click(); pg.wait_for_timeout(300); check(pg.get_by_test_id('how-sheet').count() == 1, 'it opens the same card')

    # lats and upper back have no tape of their own: the sheet says where the estimate comes from
    load(pg, base, {'body': body_on}, entries); progress(pg); btab(pg)
    pg.get_by_test_id('tint-off').click() if pg.get_by_test_id('tint-off').count() else None
    pg.get_by_label('Upper back and lats', exact=False).first.click(force=True); pg.wait_for_timeout(300)
    src = pg.get_by_test_id('muscle-source'); st = pg.get_by_test_id('muscle-sheet').inner_text()
    check(src.count() == 1 and 'chest' in src.inner_text().lower() and 'shoulders' in src.inner_text().lower() and 'no tape' in src.inner_text().lower(), 'lats say they are estimated from the chest and shoulders tape')
    check(pg.get_by_test_id('muscle-how').count() == 0 and 'since' in st.lower(), 'lats show each tape change and no single how-to link')
    load(pg, base, {'body': body_on}, {d(5): {'neck': 15}}); progress(pg); btab(pg)
    pg.get_by_label('Upper back and lats', exact=False).first.click(force=True); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('muscle-unmeasured').count() == 1 and 'shoulders or chest' in pg.get_by_test_id('muscle-unmeasured').inner_text().lower(), 'with neither tape, lats say which to add')
    check(not errs, 'no page errors ' + str(errs))
    b.close()
print('all passed' if not fails else 'FAILS %d' % fails)

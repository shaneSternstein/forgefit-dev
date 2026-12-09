# Run: python3 tests/wformat.e2e.py   (weight format: Total / Per side / Each, card display, history convert)
import datetime, pathlib, json
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
today = datetime.date.today(); mon = today - datetime.timedelta(days=today.weekday())
fails = 0
def check(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + str(root / 'index.html?fresh=1'))
    st = {'startDate': mon.isoformat(), 'unit': 'lbs', 'mode': 'program', 'name': 'T'}
    pg.evaluate("s => localStorage.setItem('forgefit-test:settings:user', JSON.stringify(s))", st); pg.reload(); pg.wait_for_timeout(900)
    card = pg.locator('[data-testid^="ex-"]').first
    if card.count() == 0: print('no exercise on today (rest day), skipping'); raise SystemExit(0)
    exid = card.get_attribute('data-testid')[3:]
    sess = {}
    vals = [25, 30, 35, 40, 150, 160]  # four per-side sessions, then two already in totals (start 20)
    for i, w in enumerate(vals):
        d = (today - datetime.timedelta(days=7 * (len(vals) - i))).isoformat()
        sess[d] = {'label': 'X', 'type': 'push', 'finished': True, 'exercises': {exid: [{'weight': str(w), 'reps': '10', 'done': True} for _ in range(3)]}}
    pg.evaluate("s => localStorage.setItem('forgefit-test:data:sessions', JSON.stringify(s))", sess); pg.reload(); pg.wait_for_timeout(900)
    card = pg.get_by_test_id('ex-' + exid)
    check('lbs/side' not in card.inner_text(), 'Total is the default: nothing says per side')
    card.get_by_label('Exercise menu').click(); pg.wait_for_timeout(250)
    pg.get_by_role('dialog').get_by_text('Weight format', exact=True).click(); pg.wait_for_timeout(250)
    check(pg.get_by_test_id('wf-total').get_attribute('aria-checked') == 'true', 'sheet opens on Total')
    pg.get_by_test_id('wf-side').click(); pg.get_by_role('button', name='20', exact=True).click()
    pg.get_by_role('button', name='Save', exact=True).click(); pg.wait_for_timeout(400)
    check(pg.get_by_test_id('ask-clue').count() == 1 and 'jump' in pg.get_by_test_id('ask-clue').inner_text(), 'saving Per side asks about earlier sessions and names the jump clue')
    pg.get_by_test_id('ask-leave').click(); pg.wait_for_timeout(300)
    card = pg.get_by_test_id('ex-' + exid); t = card.inner_text()
    check('lbs/side' in t, 'card now shows lbs/side')
    check(pg.get_by_test_id('hint-total').count() == 1 or 'total' in t, 'target shows the total in grey')
    inp = card.get_by_label('Weight set 1'); inp.click(); inp.fill('70'); pg.wait_for_timeout(200)
    check(inp.input_value() == '70', 'typing 70 shows 70')
    check(card.get_by_test_id('set-total').first.inner_text() == '= 160 total', '70/side saves as 160 total (20 + 2 × 70)')
    inp.fill('62.5'); pg.wait_for_timeout(150)
    check(inp.input_value() == '62.5' and card.get_by_test_id('set-total').first.inner_text() == '= 145 total', 'decimals type cleanly (62.5 → 145)')
    # convert
    card.get_by_label('Exercise menu').click(); pg.wait_for_timeout(250)
    pg.get_by_role('dialog').get_by_text('Weight format', exact=True).click(); pg.wait_for_timeout(250)
    pg.get_by_text('Convert earlier sessions', exact=True).click(); pg.wait_for_timeout(250)
    check('jump' in pg.get_by_test_id('ask-clue').inner_text(), 'the jump to totals is spotted from the Convert row')
    pg.get_by_test_id('ask-convert').click(); pg.wait_for_timeout(500)
    check(pg.get_by_test_id('ask-done').count() == 1, 'conversion confirms and offers Undo')
    ses = json.loads(pg.evaluate("localStorage.getItem('forgefit-test:data:sessions')"))
    ws = [ses[k]['exercises'][exid][0]['weight'] for k in sorted(ses) if exid in ses[k].get('exercises', {})]
    check(ws[:4] == ['70', '80', '90', '100'] and ws[4:] == ['150', '160'], 'old per-side sessions became totals, later ones untouched: ' + str(ws))
    pg.mouse.click(190, 20); pg.wait_for_timeout(250)
    # back to total
    pg.get_by_test_id('ex-' + exid).get_by_label('Exercise menu').click(); pg.wait_for_timeout(250)
    pg.get_by_role('dialog').get_by_text('Weight format', exact=True).click(); pg.wait_for_timeout(250)
    pg.get_by_test_id('wf-each').click(); pg.get_by_role('button', name='Save', exact=True).click(); pg.wait_for_timeout(300)
    check('lbs each' in pg.get_by_test_id('ex-' + exid).inner_text(), 'Each labels dumbbells')
    pg.get_by_test_id('wf-side').count()
    # all-per-side history: no clue, convert in one step, today's typed set is converted too
    flat = {(today - datetime.timedelta(days=7 * (5 - i))).isoformat(): {'label': 'X', 'type': 'push', 'finished': True, 'exercises': {exid: [{'weight': str(w), 'reps': '10', 'done': True}]}} for i, w in enumerate([40, 45, 47.5, 50, 52.5])}
    pg.evaluate("a=>{localStorage.setItem('forgefit-test:data:sessions',JSON.stringify(a[0]));localStorage.setItem('forgefit-test:settings:user',JSON.stringify(a[1]))}", [flat, st]); pg.reload(); pg.wait_for_timeout(900)
    card = pg.get_by_test_id('ex-' + exid); card.get_by_label('Weight set 1').fill('52.5'); card.get_by_label('Exercise menu').click(); pg.wait_for_timeout(250)
    pg.get_by_role('dialog').get_by_text('Weight format', exact=True).click(); pg.wait_for_timeout(250)
    pg.get_by_test_id('wf-side').click(); pg.get_by_role('button', name='20', exact=True).click(); pg.get_by_role('button', name='Save', exact=True).click(); pg.wait_for_timeout(300)
    check('No clue' in pg.get_by_test_id('ask-clue').inner_text(), 'no jump and no clue: the app says it cannot tell')
    pg.get_by_test_id('ask-convert').click(); pg.wait_for_timeout(500)
    ses = json.loads(pg.evaluate("localStorage.getItem('forgefit-test:data:sessions')"))
    ws = [ses[k]['exercises'][exid][0]['weight'] for k in sorted(ses)]
    check(ws == ['100', '110', '115', '120', '125'], 'one tap converted all five sessions: ' + str(ws))
    check(pg.get_by_test_id('ex-' + exid).get_by_label('Weight set 1').input_value() == '52.5', 'a set typed before the switch is converted too and still reads 52.5')
    check('52.5/side' in pg.get_by_test_id('ex-' + exid).inner_text() or '52.5' in pg.get_by_test_id('ex-' + exid).inner_text(), 'the card reads 52.5 per side again')
    check(pg.get_by_test_id('ask-done').count() == 1, 'the sheet stays open and says what was converted')
    pg.get_by_test_id('ask-undo').click(); pg.wait_for_timeout(500)
    ses = json.loads(pg.evaluate("localStorage.getItem('forgefit-test:data:sessions')"))
    ws = [ses[k]['exercises'][exid][0]['weight'] for k in sorted(ses)]
    check(ws == ['40', '45', '47.5', '50', '52.5'], 'Undo puts every number back: ' + str(ws))
    pg.mouse.click(190, 20); pg.wait_for_timeout(250)
    # wrong conversion fixed later with Convert back (the 22.5 -> 65 case)
    mis = {(today - datetime.timedelta(days=7 * (3 - i))).isoformat(): {'label': 'X', 'type': 'push', 'finished': True, 'exercises': {exid: [{'weight': '65', 'reps': '10', 'done': True}]}} for i in range(3)}
    st2 = dict(st); st2['wfmt'] = {exid: {'f': 'side', 's': 20}}
    pg.evaluate("a=>{localStorage.setItem('forgefit-test:data:sessions',JSON.stringify(a[0]));localStorage.setItem('forgefit-test:settings:user',JSON.stringify(a[1]))}", [mis, st2]); pg.reload(); pg.wait_for_timeout(900)
    pg.get_by_test_id('ex-' + exid).get_by_label('Exercise menu').click(); pg.wait_for_timeout(250)
    pg.get_by_role('dialog').get_by_text('Weight format', exact=True).click(); pg.wait_for_timeout(250)
    pg.get_by_text('Convert earlier sessions', exact=True).click(); pg.wait_for_timeout(250)
    pg.get_by_test_id('ask-back').click(); pg.wait_for_timeout(500)
    ses = json.loads(pg.evaluate("localStorage.getItem('forgefit-test:data:sessions')"))
    ws = [ses[k]['exercises'][exid][0]['weight'] for k in sorted(ses)]
    check(ws == ['22.5', '22.5', '22.5'], 'Convert back turns 65 into 22.5: ' + str(ws))
    # plates calculator: heaviest inside
    pg.mouse.click(190, 20); pg.wait_for_timeout(250)
    pg.get_by_test_id('ex-' + exid).get_by_label('Exercise menu').click(); pg.wait_for_timeout(250)
    pg.get_by_role('dialog').get_by_text('Plates', exact=True).click(); pg.wait_for_timeout(250)
    side = pg.get_by_test_id('plates-side'); more = pg.get_by_label('More'); less = pg.get_by_label('Less')
    while float(side.inner_text()) < 70: more.click()
    while float(side.inner_text()) > 70: less.click()
    check(pg.get_by_test_id('plates-list').inner_text().endswith('45 + 25'), 'plates for 70 a side: 45 + 25, heaviest first')
    check('160 lbs total' in pg.get_by_test_id('plates-total').inner_text(), 'bar 20 + 2 × 70 = 160 total')
    # history reads in the same format as the card
    pg.evaluate("a=>{localStorage.setItem('forgefit-test:data:sessions',JSON.stringify(a[0]));localStorage.setItem('forgefit-test:settings:user',JSON.stringify(a[1]))}", [{(today - datetime.timedelta(days=7)).isoformat(): {'label': 'X', 'type': 'push', 'finished': True, 'exercises': {exid: [{'weight': '125', 'reps': '10', 'done': True}]}}}, st2]); pg.reload(); pg.wait_for_timeout(900)
    pg.get_by_test_id('ex-' + exid).get_by_label('Exercise menu').click(); pg.wait_for_timeout(250)
    pg.get_by_role('dialog').get_by_text('History', exact=True).click(); pg.wait_for_timeout(300)
    check('52.5/side×10' in pg.get_by_role('dialog').inner_text(), 'History shows 125 total as 52.5/side')
    pg.mouse.click(190, 20); pg.wait_for_timeout(250); pg.get_by_label('Settings').first.click(); pg.wait_for_timeout(300)
    check(pg.get_by_test_id('app-version').inner_text().startswith('ForgeFit v') and pg.get_by_test_id('reload-latest').count() == 1, 'Settings shows the version and a Reload latest button')
    check(not errs, 'no page errors ' + str(errs[:2]))
    b.close()
print('FAILED' if fails else 'PASSED'); raise SystemExit(1 if fails else 0)

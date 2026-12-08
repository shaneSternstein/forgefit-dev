import sys, pathlib, io
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from seed import seed
from playwright.sync_api import sync_playwright
from PIL import Image
root = pathlib.Path(__file__).resolve().parents[2]; out = root / 'help'; out.mkdir(exist_ok=True)
def top(pg):
    pg.evaluate("()=>{document.querySelectorAll('div').forEach(d=>{if(getComputedStyle(d).overflowY==='auto')d.scrollTop=0})}"); pg.wait_for_timeout(250)
def save(pg, name, box=None, el=None):
    pg.wait_for_timeout(450)
    im = Image.open(io.BytesIO(pg.screenshot())).convert('RGB'); s = 2
    if el is not None: bb = el.bounding_box(); box = (0, bb['y'], 390, bb['y'] + bb['height'])
    x0, y0, x1, y1 = [int(v * s) for v in box]; im = im.crop((x0, y0, x1, min(y1, im.height)))
    im = im.resize((560, round(im.height * 560 / im.width)), Image.LANCZOS); im.save(out / (name + '.webp'), 'WEBP', quality=72, method=6); print(name, im.size)
def fresh(b, h=1500):
    pg = b.new_page(viewport={'width': 390, 'height': h}, device_scale_factor=2)
    pg.goto('file://' + str(root / 'index.html')); pg.evaluate("s=>{localStorage.clear();Object.entries(s).forEach(([k,v])=>localStorage.setItem('forgefit:'+k,JSON.stringify(v)))}", seed)
    pg.reload(); pg.wait_for_timeout(1000)
    if pg.get_by_label('Remind me tomorrow').count(): pg.get_by_label('Remind me tomorrow').click(); pg.wait_for_timeout(300)
    return pg
ring = lambda loc: loc.evaluate("e=>{e.style.outline='2px solid #FF7A2A';e.style.outlineOffset='2px'}")
tab = lambda pg, n: (pg.get_by_role('button', name=n, exact=True).last.click(), pg.wait_for_timeout(500), top(pg))
with sync_playwright() as p:
    b = p.chromium.launch()
    # ---- Log
    pg = fresh(b)
    ty = pg.get_by_text('Flat Lever Bench Press', exact=True).first.bounding_box()['y']; wy = pg.get_by_test_id('warm-toggle').bounding_box()['y']
    save(pg, 'L1', (0, 62, 390, 200)); save(pg, 'L2', (0, ty - 14, 390, ty + 200)); save(pg, 'L3', (0, ty + 190, 390, ty + 470))
    save(pg, 'L4', (0, wy - 12, 390, wy + 360))
    pg.get_by_test_id('warm-toggle').click(); pg.wait_for_timeout(500); save(pg, 'L4b', (0, wy - 12, 390, wy + 360))
    pg.get_by_test_id('warm-toggle').click(); pg.wait_for_timeout(300)
    pg.get_by_text('Move', exact=True).first.click(); save(pg, 'L5', el=pg.get_by_role('dialog').first.locator('> div').first); pg.mouse.click(195, 20); pg.wait_for_timeout(300)
    pg.get_by_text('Rest', exact=True).first.click(); save(pg, 'L6', el=pg.get_by_role('dialog').first.locator('> div').first); pg.mouse.click(195, 20); pg.wait_for_timeout(300)
    ring(pg.get_by_label('How to Flat Lever Bench Press').first); ring(pg.get_by_label('Exercise menu').first) if pg.get_by_label('Exercise menu').count() else None
    save(pg, 'Lh', (0, 335, 390, 400))
    pg.get_by_label('How to Flat Lever Bench Press').first.click(); pg.wait_for_timeout(900); save(pg, 'Lg', el=pg.get_by_role('dialog').first.locator('> div').first); pg.mouse.click(195, 20); pg.wait_for_timeout(300)
    pg.get_by_label('Exercise menu').first.click() if pg.get_by_label('Exercise menu').count() else pg.locator('button:has-text("•••")').first.click()
    save(pg, 'L7', el=pg.get_by_role('dialog').first.locator('> div').first)
    pg.mouse.click(195, 20); pg.wait_for_timeout(300)
    pg.get_by_label('Check set 1', exact=True).click(); pg.wait_for_timeout(600)
    pg.get_by_text('Finish workout', exact=True).first.scroll_into_view_if_needed(); pg.get_by_text('Finish workout', exact=True).first.click(); pg.wait_for_timeout(900)
    top(pg); save(pg, 'L8', (0, 56, 390, 760))
    pg.close()
    pg = fresh(b)
    pg.get_by_label('Check set 1', exact=True).click(); pg.wait_for_timeout(700); top(pg)
    ty = pg.get_by_text('Flat Lever Bench Press', exact=True).first.bounding_box()['y']
    save(pg, 'L2b', (0, ty - 14, 390, ty + 200)); save(pg, 'L3b', (0, ty + 190, 390, ty + 470))
    pg.get_by_text('Finish workout', exact=True).first.scroll_into_view_if_needed(); pg.wait_for_timeout(500)
    bb = pg.get_by_text('Finish workout', exact=True).first.bounding_box(); save(pg, 'L8a', (0, max(60, bb['y'] - 70), 390, min(1440, bb['y'] + 70)))
    pg.close()
    # ---- Program
    pg = fresh(b); tab(pg, 'Program')
    save(pg, 'P1', (0, 62, 390, 215))
    st = pg.locator('button:has(svg polygon)').first; ring(st); save(pg, 'P1s', (0, 62, 390, 215)); st.evaluate("e=>{e.style.outline='none'}")
    save(pg, 'P2a', (0, 225, 390, 335))
    pg.get_by_test_id('balance-ribbon').locator('button').nth(7).click(); save(pg, 'P2', (0, 225, 390, 335))
    save(pg, 'P3', (0, 335, 390, 760))
    pg.get_by_text('Mon · Push A').first.click(); save(pg, 'P4', el=pg.get_by_role('dialog').first.locator('> div').first); pg.get_by_text('DONE', exact=False).first.click(); pg.wait_for_timeout(500); save(pg, 'P4b', (0, 560, 390, 800)) if False else None; pg.mouse.click(195, 30); pg.wait_for_timeout(300)
    pg.get_by_test_id('week-title').click(); save(pg, 'P8', el=pg.get_by_role('dialog').first.locator('> div').first); pg.mouse.click(195, 30); pg.wait_for_timeout(300)
    pg.locator('button:has(svg polygon)').first.click(); save(pg, 'P9', el=pg.get_by_role('dialog').first.locator('> div').first); pg.mouse.click(195, 30); pg.wait_for_timeout(300)
    pg.get_by_label('Program menu').click(); save(pg, 'P10', el=pg.get_by_role('dialog').first.locator('> div').first); pg.get_by_text('Shape program').click(); pg.wait_for_timeout(600)
    save(pg, 'P5', (0, 60, 390, 520))
    for t, n in [('Focus', 'P6'), ('Balance', 'P7')]:
        pg.get_by_text(t, exact=True).first.click(); pg.wait_for_timeout(500)
        if t == 'Focus':
            save(pg, 'P6a', (0, 60, 390, 520)); el = pg.get_by_test_id('focus-shape'); bb = el.bounding_box(); save(pg, 'P6', (0, bb['y'] - 10, 390, bb['y'] + bb['height'] + 10))
        else:
            save(pg, 'P7a', (0, 160, 390, 700)); save(pg, 'P7', (0, 700, 390, 1240))
    pg.close()
    # ---- Progress
    pg = fresh(b); tab(pg, 'Progress')
    save(pg, 'R1', (0, 62, 390, 495)); save(pg, 'R3', (0, 495, 390, 880)); save(pg, 'R4', (0, 690, 390, 1030)); save(pg, 'R5', (0, 1030, 390, 1370))
    save(pg, 'R3', (0, 495, 390, 880))
    pg.get_by_test_id('lw-toggle').click(); pg.wait_for_timeout(400); save(pg, 'R2', el=pg.get_by_test_id('last-week'))
    pg.get_by_test_id('seg-strength').click(); pg.wait_for_timeout(500); save(pg, 'R6', (0, 130, 390, 660))
    pg.get_by_text('Flat Lever Bench Press').first.click(); pg.wait_for_timeout(500); save(pg, 'R7', (0, 40, 390, 700))
    pg.get_by_role('button', name='Strength', exact=True).first.click(); pg.get_by_test_id('seg-cardio').click(); save(pg, 'R8', (0, 130, 390, 900))
    pg.get_by_test_id('seg-history').click(); save(pg, 'R9', (0, 130, 390, 880))

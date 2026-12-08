import sys, pathlib, io
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from seed import seed
from playwright.sync_api import sync_playwright
from PIL import Image
root = pathlib.Path(__file__).resolve().parents[2]; out = root / 'help'; out.mkdir(exist_ok=True)
data = str(root / 'tools' / 'data' / 'exercises.json')
def top(pg):
    pg.evaluate("()=>{document.querySelectorAll('div').forEach(d=>{if(getComputedStyle(d).overflowY==='auto')d.scrollTop=0})}"); pg.wait_for_timeout(250)
def save(pg, name, box):
    pg.wait_for_timeout(500); im = Image.open(io.BytesIO(pg.screenshot())).convert('RGB'); s = 2
    x0, y0, x1, y1 = [int(v * s) for v in box]; im = im.crop((x0, y0, x1, min(y1, im.height)))
    im = im.resize((560, round(im.height * 560 / im.width)), Image.LANCZOS); im.save(out / (name + '.webp'), 'WEBP', quality=72, method=6); print(name, im.size)
def sheet(pg, name):
    pg.wait_for_timeout(500); bb = pg.get_by_role('dialog').last.locator('> div').first.bounding_box()
    save(pg, name, (0, max(40, bb['y'] - 44), 390, 700))
ring = lambda loc: loc.evaluate("e=>{e.style.outline='2px solid #FF7A2A';e.style.outlineOffset='2px'}")
def fresh(b, h):
    pg = b.new_page(viewport={'width': 390, 'height': h}, device_scale_factor=2)
    pg.route('**/exercises.json', lambda r: r.fulfill(path=data, content_type='application/json', headers={'access-control-allow-origin': '*'}))
    pg.route('**/*.jpg', lambda r: r.abort())
    pg.goto('file://' + str(root / 'index.html')); pg.evaluate("s=>{localStorage.clear();Object.entries(s).forEach(([k,v])=>localStorage.setItem('forgefit:'+k,JSON.stringify(v)))}", seed)
    pg.reload(); pg.wait_for_timeout(1000)
    if pg.get_by_label('Remind me tomorrow').count(): pg.get_by_label('Remind me tomorrow').click(); pg.wait_for_timeout(300)
    return pg
B = (0, 40, 390, 700)
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = fresh(b, 700)
    pg.evaluate("()=>{document.querySelectorAll('div').forEach(d=>{if(getComputedStyle(d).overflowY==='auto')d.scrollTop=275})}"); pg.wait_for_timeout(300)
    q = pg.get_by_label('How to Flat Lever Bench Press').first; m = pg.get_by_label('Exercise menu').first
    ring(q); ring(m); save(pg, 'Lh', B)
    q.click(); pg.wait_for_timeout(1200); sheet(pg, 'Lg'); pg.get_by_label('Close').first.click(); pg.wait_for_timeout(400)
    m.click(); sheet(pg, 'L7'); pg.mouse.click(195, 20); pg.wait_for_timeout(300)
    top(pg); pg.get_by_text('Move', exact=True).first.click(); sheet(pg, 'L5'); pg.mouse.click(195, 20); pg.wait_for_timeout(300)
    pg.get_by_text('Rest', exact=True).first.click(); sheet(pg, 'L6'); pg.mouse.click(195, 20); pg.wait_for_timeout(300)
    pg.close(); pg = fresh(b, 700)
    pg.get_by_label('Check set 1', exact=True).click(); pg.wait_for_timeout(600)
    pg.get_by_text('Skip', exact=True).last.click(); pg.wait_for_timeout(400)
    fb = pg.get_by_text('Finish workout', exact=True).first; fb.scroll_into_view_if_needed(); pg.evaluate("()=>{document.querySelectorAll('div').forEach(d=>{if(getComputedStyle(d).overflowY==='auto'&&d.scrollHeight>d.clientHeight)d.scrollTop+=90})}"); pg.wait_for_timeout(300)
    ring(fb); save(pg, 'L8a', B); fb.evaluate("e=>{e.style.outline='none'}")
    fb.click(); pg.wait_for_timeout(1000); sheet(pg, 'L8')
    pg.get_by_role('button', name='Done', exact=True).click(); pg.wait_for_timeout(500)
    pg.get_by_role('button', name='Program', exact=True).last.click(); pg.wait_for_timeout(500); top(pg)
    pg.wait_for_timeout(600); top(pg); pg.evaluate('window.scrollTo(0,0)'); pg.wait_for_timeout(300)
    st = pg.locator('button:has(svg polygon)').first; ring(st); save(pg, 'P1s', B); st.evaluate("e=>{e.style.outline='none'}")
    st.click(); pg.wait_for_timeout(500); pg.locator('input').first.fill('Upper body focus'); pg.get_by_role('button', name='Save current').click(); pg.wait_for_timeout(500); sheet(pg, 'P9'); pg.mouse.click(195, 30); pg.wait_for_timeout(300)
    pg.get_by_label('Program menu').click(); sheet(pg, 'P10'); pg.get_by_text('Shape program').click(); pg.wait_for_timeout(600); save(pg, 'P5', B)
    pg.close()
    pg = fresh(b, 1500); pg.get_by_role('button', name='Program', exact=True).last.click(); pg.wait_for_timeout(500); top(pg)
    pg.get_by_label('Program menu').click(); pg.get_by_text('Shape program').click(); pg.wait_for_timeout(600); pg.get_by_text('Focus', exact=True).first.click(); pg.wait_for_timeout(600)
    save(pg, 'P6a', (0, 60, 390, 520))
    bb = pg.get_by_test_id('focus-shape').bounding_box(); save(pg, 'P6', (0, bb['y'] - 10, 390, bb['y'] - 10 + 460))
    pg.get_by_text('Show numbers').click(); pg.wait_for_timeout(500); bb = pg.get_by_test_id('focus-shape').bounding_box(); save(pg, 'P6n', (0, bb['y'] - 10, 390, bb['y'] - 10 + 460))

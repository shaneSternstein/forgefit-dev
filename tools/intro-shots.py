# Regenerates the intro card pictures (intro/*.webp) from the built index.html.
# Run after any change to the Log screens:  node build.js && python3 tools/intro-shots.py
# Uses a brand-new account (cards 1-2, 4), the same account after one set (card 3a), and a second-week account with history (card 3b).
import datetime, pathlib, io
from playwright.sync_api import sync_playwright
from PIL import Image
root = pathlib.Path(__file__).resolve().parent.parent
out = root / 'intro'; out.mkdir(exist_ok=True)
today = datetime.date.today(); mon = today - datetime.timedelta(days=today.weekday())
D = lambda o: (mon + datetime.timedelta(days=o)).isoformat()
S = lambda w, r: {'weight': str(w), 'reps': str(r), 'done': True}
new = {'settings:user': {'startDate': mon.isoformat(), 'unit': 'lbs', 'mode': 'program', 'name': 'Alex'}}
hist = {'settings:user': {'startDate': (mon - datetime.timedelta(days=14)).isoformat(), 'unit': 'lbs', 'mode': 'program', 'name': 'Alex', 'weightJump': 2.5},
        'data:sessions': {D(-7): {'label': 'Push A', 'type': 'push', 'finished': True, 'exercises': {'flat_bench': [S(52.5, 10) for _ in range(4)], 'inc_bench': [S(45, 9) for _ in range(3)]}}}}
CROP = {'1a': (60, 960), '1b': (60, 960), '1c': (60, 960), '2a': (520, 1500), '2b': (520, 1500), '2c': (520, 1500),
        '3a': (700, 1600), '3b': (540, 1440), '4a': (380, 1280), '4b': (350, 1250)}
def save(pg, k):
    y0, y1 = CROP[k]
    im = Image.open(io.BytesIO(pg.screenshot())).crop((0, y0, 780, y1)).convert('RGB')
    im = im.resize((640, round(im.height * 640 / 780)), Image.LANCZOS)
    im.save(out / (k + '.webp'), 'WEBP', quality=80, method=6)
def load(pg, seed):
    pg.goto('file://' + str(root / 'index.html'))
    pg.evaluate("s=>{localStorage.clear();Object.entries(s).forEach(([k,v])=>localStorage.setItem('forgefit:'+k,JSON.stringify(v)))}", seed)
    pg.reload(); pg.wait_for_timeout(900)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    load(pg, new); save(pg, '1a')
    pg.locator(f'button[aria-label="Go to {D(3)}"]').click(); pg.wait_for_timeout(400); save(pg, '1b')
    pg.locator(f'button[aria-label="Go to {D(0)}"]').click(); pg.wait_for_timeout(400)
    pg.get_by_label('Move session').click(); pg.wait_for_timeout(500); save(pg, '1c')
    load(pg, new); save(pg, '2a')
    pg.get_by_label('Weight set 1', exact=True).fill('45'); pg.get_by_label('Reps set 1', exact=True).fill('10'); pg.wait_for_timeout(200); save(pg, '2b')
    pg.get_by_label('Check set 1', exact=True).click(); pg.wait_for_timeout(500); save(pg, '2c')
    pg.get_by_role('button', name='Skip', exact=True).first.click(); pg.wait_for_timeout(300)
    pg.get_by_text('Finish workout', exact=True).first.scroll_into_view_if_needed(); pg.wait_for_timeout(300); save(pg, '3a')
    load(pg, hist); save(pg, '3b')
    load(pg, new); pg.get_by_test_id('warm-toggle').click(); pg.wait_for_timeout(300); save(pg, '4a')
    pg.get_by_test_id('warm-play').click(); pg.wait_for_timeout(1500); save(pg, '4b')
print('saved', sorted(x.name for x in out.iterdir()), sum(x.stat().st_size for x in out.iterdir()) // 1024, 'KB')

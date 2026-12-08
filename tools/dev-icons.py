# Builds the DEV look of the app icon (blue instead of red-orange, with a DEV tag) into icons-dev/ plus manifest.dev.webmanifest.
# The dev repo uses these in place of icons/ and manifest.webmanifest, so the two installed apps are easy to tell apart.
# Run: python3 tools/dev-icons.py
import pathlib, sys, json
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / 'icons'))
import icon as I
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; out = root / 'icons-dev'; out.mkdir(exist_ok=True)
GRAD = '<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="24" y1="80" x2="76" y2="20"><stop offset="0" stop-color="#1D5BFF"/><stop offset=".5" stop-color="#2E8BFF"/><stop offset="1" stop-color="#22D3EE"/></linearGradient>'
def svg(scale=62, tag=True, ty=90):
    t = f'<rect x="33" y="{ty-8}" width="34" height="12" rx="6" fill="#22D3EE"/><text x="50" y="{ty+1}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="9" fill="#0B0B0C" letter-spacing="1">DEV</text>' if tag else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>{GRAD}</defs><rect width="100" height="100" fill="#0B0B0C"/><path d="{I.path(scale, 50, 44)}" fill="url(#g)"/>{t}</svg>'
(out / 'icon.svg').write_text(svg()); (out / 'favicon.svg').write_text(svg(70, False).replace('<path', '<path', 1))
jobs = {'icon-192.png': (192, svg()), 'icon-512.png': (512, svg()), 'icon-maskable-512.png': (512, svg(46, True, 80)),
        'apple-touch-icon.png': (180, svg()), 'favicon-32.png': (32, svg(70, False)), 'icon-1024.png': (1024, svg())}
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page()
    for n, (px, s) in jobs.items():
        pg.set_viewport_size({'width': px, 'height': px})
        pg.set_content(f'<body style="margin:0">{s.replace("<svg ", f"<svg width={px} height={px} ", 1)}</body>')
        pg.screenshot(path=str(out / n), omit_background=False)
m = json.load(open(root / 'manifest.webmanifest')); m['name'] = 'ForgeFit Dev'; m['short_name'] = 'FF Dev'; m['theme_color'] = '#0B0B0C'
json.dump(m, open(out / 'manifest.webmanifest', 'w'), indent=2)
print(sorted(x.name for x in out.iterdir()))

# ForgeFit app icon: the swoosh F (thin swoosh over a slanted stem and arm), subtle bevel on a graphite tile.
# Geometry is in a 512 box. Live = red to orange; dev = blue with a DEV tag (tools/dev-icons.py).
# Run: python3 icons/icon.py   (writes the live set into icons/)
import os, sys, pathlib
T = "M474 100 C420 118 330 126 274 134 C210 146 160 196 106 314 C150 262 196 216 258 202 C320 190 384 194 418 180 C446 166 464 130 474 100 Z"
L = "M410 222 C340 226 270 228 238 240 C204 254 174 292 146 338 L84 446 L200 388 L264 298 L368 290 Z"
MARK = "translate(8.7 24) scale(0.9012)"     # optically centred in the 512 tile
MASK = "translate(51.2 51.2) scale(0.8)"     # maskable: mark inside the 80% safe circle
DEVSHIFT = "translate(35.8 -6) scale(0.86)"  # dev: mark nudged up to make room for the DEV tag
PAL = {'live': dict(a="#E02332", b="#FF8A1F", hi="#FFC08A", lo="#9C1426"),
       'dev':  dict(a="#1D5BFF", b="#22D3EE", hi="#B6F0FF", lo="#0E2C8A")}

def svg(kind='live', bevel=True, rx=0, inner='', tag=False, outer=''):
    p = PAL[kind]
    d = f'''<linearGradient id="gf" gradientUnits="userSpaceOnUse" x1="130" y1="460" x2="440" y2="100"><stop offset="0" stop-color="{p['a']}"/><stop offset="1" stop-color="{p['b']}"/></linearGradient>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2A2A2F"/><stop offset="0.55" stop-color="#121214"/><stop offset="1" stop-color="#060607"/></linearGradient>
<radialGradient id="glow" cx="0.3" cy="0.22" r="0.7"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.07"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>
<linearGradient id="sheen" gradientUnits="userSpaceOnUse" x1="0" y1="90" x2="0" y2="330"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.22"/><stop offset="0.6" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient>
<filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter>
<path id="pT" d="{T}"/><path id="pL" d="{L}"/>
<clipPath id="cF"><use href="#pT"/><use href="#pL"/></clipPath>
<clipPath id="cUp"><use href="#pT" transform="translate(-2 -3)"/><use href="#pL" transform="translate(-2 -3)"/></clipPath>'''
    if bevel:
        bg = f'<rect width="512" height="512" rx="{rx}" fill="url(#bg)"/><rect width="512" height="512" rx="{rx}" fill="url(#glow)"/>'
        m = (f'<g transform="{MARK}"><g transform="translate(0 10)" fill="#000" opacity="0.6" filter="url(#sh)"><use href="#pT"/><use href="#pL"/></g>'
             f'<g clip-path="url(#cF)"><rect width="600" height="600" fill="{p["hi"]}"/><g transform="translate(2 3)" fill="{p["lo"]}"><use href="#pT"/><use href="#pL"/></g>'
             f'<g clip-path="url(#cUp)"><g transform="translate(2 3)" fill="url(#gf)"><use href="#pT"/><use href="#pL"/></g><rect width="600" height="600" fill="url(#sheen)"/></g></g></g>')
    else:  # favicon: flat, since a bevel can't be seen at 16-32 px
        bg = f'<rect width="512" height="512" rx="{rx}" fill="#111113"/>'
        m = f'<g transform="{MARK}" fill="url(#gf)"><use href="#pT"/><use href="#pL"/></g>'
    if inner: m = f'<g transform="{inner}">{m}</g>'
    if tag: m += f'<rect x="166" y="424" width="180" height="62" rx="31" fill="{p["b"]}"/><text x="256" y="469" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="46" fill="#0B0B0C" letter-spacing="5">DEV</text>'
    if outer: m = f'<g transform="{outer}">{m}</g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>{d}</defs>{bg}{m}</svg>'

def build(kind, out):
    from playwright.sync_api import sync_playwright
    out = pathlib.Path(out); out.mkdir(exist_ok=True)
    dev = kind == 'dev'
    ex = DEVSHIFT if dev else ''
    main, fav, mask = svg(kind, True, 0, ex, dev), svg(kind, False, 112), svg(kind, True, 0, ex, dev, MASK)
    (out / 'icon.svg').write_text(main); (out / 'favicon.svg').write_text(fav)
    jobs = {'icon-1024.png': (1024, main), 'icon-512.png': (512, main), 'icon-192.png': (192, main),
            'apple-touch-icon.png': (180, main), 'icon-maskable-512.png': (512, mask), 'favicon-32.png': (32, fav)}
    with sync_playwright() as pw:
        b = pw.chromium.launch(); pg = b.new_page()
        for n, (px, s) in jobs.items():
            pg.set_viewport_size({'width': px, 'height': px})
            pg.set_content(f'<body style="margin:0;background:transparent">{s.replace("<svg ", f"<svg width=\"{px}\" height=\"{px}\" ", 1)}</body>')
            pg.screenshot(path=str(out / n), omit_background=True)
        b.close()
    return sorted(x.name for x in out.iterdir())

if __name__ == '__main__':
    print(build('live', pathlib.Path(__file__).resolve().parent))

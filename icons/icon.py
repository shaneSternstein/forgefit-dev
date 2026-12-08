# Final "Both arms forward" mark. Font units from Fira Sans Black Italic F (cap 696), arms cut at one shared angle.
CUT=116  # horizontal run of each forward cut over the arm height (143)
PTS=[(496+CUT,696),(496,553),(285,553),(264,401),(430+CUT,401),(430,258),(244,258),(208,0),(6,0),(103,696)]
xs=[p[0] for p in PTS]; CX=(min(xs)+max(xs))/2+6   # bbox centre, nudged 6 units right for optical balance
def path(scale=62, cx=50, cy=50):
    s=scale/696
    return 'M'+' L'.join(f'{cx+(x-CX)*s:.3f} {cy+(348-y)*s:.3f}' for x,y in PTS)+'Z'
GRAD='<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="24" y1="80" x2="76" y2="20"><stop offset="0" stop-color="#D61F35"/><stop offset=".5" stop-color="#F0402F"/><stop offset="1" stop-color="#FF7A2A"/></linearGradient>'
def svg(scale=62, bg=True, rx=0):
    b=f'<rect width="100" height="100" rx="{rx}" fill="#0B0B0C"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>{GRAD}</defs>{b}<path d="{path(scale)}" fill="url(#g)"/></svg>'

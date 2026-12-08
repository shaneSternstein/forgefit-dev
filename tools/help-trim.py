# Trim help/*.webp so no picture starts or ends in the middle of a line of text.
# Cuts at the nearest blank band (a run of uniform rows) near the top/bottom edge.
import glob, sys
from PIL import Image
import numpy as np
M, GAP, MAXLOSS = 30, 2, 0.34
def rows(a):  # True where the row has content (ignoring side margins)
    g = a[:, M:-M].astype(int).sum(2)
    return (g.max(1) - g.min(1)) > 40
for f in sorted(glob.glob('help/*.webp')):
    im = Image.open(f).convert('RGB'); a = np.asarray(im); h = a.shape[0]
    c = rows(a); top, bot = 0, h
    if c[:3].any():  # starts inside content: find first blank run
        i = 0
        while i < h and c[i]: i += 1
        j = i
        while j < h and not c[j]: j += 1
        if j - i >= GAP and j < h * MAXLOSS: top = (i + j) // 2
    if c[-3:].any():  # ends inside content: find last blank run
        i = h - 1
        while i > 0 and c[i]: i -= 1
        j = i
        while j > 0 and not c[j]: j -= 1
        if i - j >= GAP and i > h * (1 - MAXLOSS): bot = (i + j) // 2 + 1
        else: print('UNRESOLVED bottom', f)
    if (top, bot) != (0, h):
        im.crop((0, top, im.width, bot)).save(f, 'WEBP', quality=88); print(f, h, '->', top, bot)

"""Paints the journal's quill (public/journal/quill.webp). Drawn in code for Divinary, nothing traced or sourced.
Run: python3 tools/art/quill.py   The nib is at the bottom left of the picture, the tip at the top right."""
import math, random, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

random.seed(29)
S = 2                       # drawn at twice the size, then brought down
L, W = 1500 * S, 760 * S    # the feather standing straight up
TILT = 24                   # how far it leans in the finished picture
im = Image.new('RGBA', (W, L), (0, 0, 0, 0))
cx = W / 2


def spine(t):
    """t: 0 at the nib, 1 at the tip. A slow curve, as a real shaft has."""
    return cx + math.sin(t * math.pi * .9) * -34 * S + (t ** 2) * 46 * S, L - 14 * S - t * (L - 40 * S)


def width(t, side):
    """How far the vane reaches. One side of a flight feather is always narrower than the other."""
    if t < .235 or t > 1: return 0
    u = (t - .235) / .765
    body = min(1, u / .3) ** .62 * (1 - max(0, (u - .45) / .55) ** 2.5)
    return (236 if side > 0 else 150) * S * max(0, body)


def mix(a, b, k):
    k = max(0, min(1, k)); return tuple(round(x + (y - x) * k) for x, y in zip(a, b))


# The Divinary moon's own colors, base to tip: plum, coral, orange, butter, cream
BRAND = [(0, (176, 78, 140)), (.24, (205, 104, 150)), (.46, (238, 124, 118)), (.68, (244, 164, 92)), (.86, (247, 206, 106)), (1, (253, 236, 208))]


def brand(t):
    for (a, ca), (b, cb) in zip(BRAND, BRAND[1:]):
        if t <= b: return mix(ca, cb, (t - a) / (b - a))
    return BRAND[-1][1]


d = ImageDraw.Draw(im)
# Splits: places where the barbs have parted
splits = {1: [(.39, .8, .5), (.61, 1.25, .3), (.655, .5, .62)], -1: [(.5, 1.1, .35), (.72, .6, .55)]}   # where, how wide, how far in from the edge

# Down at the base of the vane: loose, pale and soft
for i in range(900):
    t = .185 + random.random() * .1
    side = random.choice((-1, 1)); x, y = spine(t)
    reach = (24 + random.random() * 84) * S * (.35 + (t - .185) * 8)
    a = math.radians(random.uniform(18, 74)); bend = random.uniform(-22, 22) * S
    p = [(x + side * math.sin(a) * reach * k, y - math.cos(a) * reach * k + bend * k * k) for k in (0, .35, .7, 1)]
    d.line(p, fill=mix((190, 104, 158), (246, 214, 226), random.random()) + (70,), width=S)

# The vane, barb by barb, from the base up so each lies over the one before
N = 1150
drift = {1: 0, -1: 0}
for i in range(N):
    t0 = .235 + (i / N) * .763
    for side in (-1, 1):
        reach = width(t0, side)
        if reach <= 0: continue
        drift[side] = drift[side] * .97 + random.uniform(-.006, .006)   # neighbours lie together, never perfectly even
        ang = math.radians(63 - 34 * t0) + drift[side]
        reach *= 1 + random.uniform(-.022, .022)
        x, y = spine(t0)
        pts, K = [], 14
        px_, py_ = x, y
        for k in range(K + 1):
            u = k / K
            part = 0
            for at, wide, deep in splits[side]:
                if u > deep:
                    k_ = (u - deep) / (1 - deep)
                    if 0 <= t0 - at < .055 * wide: part -= (1 - (t0 - at) / (.055 * wide)) * .5 * wide * k_
                    elif 0 < at - t0 < .03 * wide: part += (1 - (at - t0) / (.03 * wide)) * .34 * wide * k_
            a = ang * (1 - .42 * u) + part      # barbs curl towards the tip
            if k: px_, py_ = px_ + side * math.sin(a) * reach / K, py_ - math.cos(a) * reach / K * 1.05
            pts.append((px_, py_))
        # Light falls from the upper left; every barb takes it a little differently
        barb = random.random() ** 1.6
        band = .5 + .5 * math.sin(t0 * 23 + side * 1.3 + math.sin(t0 * 61) * .6)
        lit = (.62 if side < 0 else .3) * (.55 + .45 * band) + .3 * barb
        for k in range(K):
            u = k / K
            near = min(1, u * 4.5)                       # shadow where the vane meets the shaft
            sheen = math.exp(-((u - .42) / .2) ** 2)     # a soft gleam down the middle of each side
            hue = brand((t0 - .235) / .763 + (.05 if side > 0 else 0) + .1 * u)
            DEEP, LIT = mix(hue, (60, 24, 74), .5), mix(hue, (255, 246, 230), .52)
            tone = mix(DEEP, hue, .2 + .8 * near)
            tone = mix(tone, LIT, near * (lit * .55 + sheen * (.44 if side < 0 else .24)) * (1 - .35 * u))
            tone = mix(tone, DEEP, max(0, u - .8) * 1.4)
            n = random.uniform(-7, 7)
            d.line([pts[k], pts[k + 1]], fill=tuple(max(0, min(255, int(c + n))) for c in tone) + (244 if u < .85 else 205,), width=max(2, round((3.1 - 1.5 * u) * S)))
        if i % 3 == 0:                                   # the fine dark line between one barb and the next
            d.line(pts, fill=(96, 34, 84, 46), width=S)

# The shaft: bare and pale below, thinning to nothing at the tip
M = 900
for i in range(M):
    t = i / M * .985
    x, y = spine(t); x2, y2 = spine(t + 1.6 / M)
    r = (8.4 if t < .2 else 8.4 * (1 - (t - .2) / .82) ** .9 + .5) * S
    if t < .06: r *= .42 + .58 * (t / .06)   # cut to a point
    tone = mix(mix((222, 196, 158), (240, 222, 192), min(1, t * 3)), (206, 132, 96), max(0, t - .45) * 1.3) if t > .1 else mix((20, 30, 66), (206, 176, 136), (t - .035) / .065)
    for off, k in ((0, .96), (.42, .68), (-.4, 1.1)):
        c = tuple(max(0, min(255, int(v * k))) for v in tone)
        w = r * (2 if off == 0 else .72)
        d.line([(x + off * r, y), (x2 + off * r, y2)], fill=c + (255,), width=max(1, round(w)))
# The slit in the nib, wet with ink
x, y = spine(0); x2, y2 = spine(.045)
d.line([(x, y), (x2, y2)], fill=(12, 18, 44, 255), width=2 * S)

im = im.filter(ImageFilter.GaussianBlur(.6 * S)).resize((W // S, L // S), Image.LANCZOS)
im = im.rotate(-TILT, expand=True, resample=Image.BICUBIC)
im = im.crop(im.getbbox())
im.thumbnail((1000, 1100), Image.LANCZOS)
out = Path(__file__).resolve().parents[2] / 'public/journal/quill.webp'
im.save(out, quality=88, method=6)
# where the nib came to rest, as a share of the picture
px = im.load(); low = max(y for y in range(im.height) for x in range(im.width) if px[x, y][3] > 120)
xs = [x for x in range(im.width) if px[x, low][3] > 120]
print(im.size, out.stat().st_size, 'nib', round(sum(xs) / len(xs) / im.width, 4), round(low / im.height, 4))

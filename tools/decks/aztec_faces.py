"""Finishes the Aztec Day Signs cards: each sign from the Codex Laud, redrawn clean from its small scan, set on the
day-count wheel in its own direction's color with a setting that suits what the day is about.
The signs are the painters' own (public domain). The wheel, borders and settings are drawn here for MMTC, in the flat
outlined manner of the painted books; they are not copied from any page.
Run: python3 tools/decks/aztec_faces.py [folder of the plain 500px cards]   ->  public/cards/decks/aztec-daysigns/cards/"""
import base64, io, json, math, random, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
DECK = ROOT / 'public/cards/decks/aztec-daysigns'
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'tools/decks/aztec-src'
K = '#1b1512'            # the painters' black line
CREAM, BONE, RED, DARK, TEAL, GREEN, YEL, OCH, PLUM, BLUE = '#f6ecd2', '#efe2c2', '#b5382a', '#7d241c', '#2f8480', '#2d5a41', '#eeb648', '#d98a34', '#5a3a4c', '#28395f'
# field, stepped corners, line, the lit cell on the wheel
WAY = {'East': (RED, TEAL, CREAM, YEL), 'North': ('#2a2730', RED, CREAM, YEL), 'West': ('#e9d6a6', RED, DARK, RED), 'South': (TEAL, YEL, CREAM, YEL)}


# ---------- the sign, cleaned and enlarged ----------
def sign(path, scale=6, colors=6):
    im = Image.open(path).convert('RGB'); a = np.asarray(im).astype(int)
    paper = np.median(a[:30, :30].reshape(-1, 3), axis=0)
    off = np.abs(a - paper).sum(2) > 90
    ys, xs = np.where(off); x0, x1, y0, y1 = xs.min() - 6, xs.max() + 7, ys.min() - 6, ys.max() + 7
    crop = im.crop((x0, y0, x1, y1)).filter(ImageFilter.MedianFilter(3))
    big = crop.resize((crop.width * scale, crop.height * scale), Image.BICUBIC).filter(ImageFilter.GaussianBlur(scale * .55))
    b = np.asarray(big).astype(float)
    # its own few flat colors, found from the scan
    flat = np.asarray(crop).reshape(-1, 3).astype(float); rng = np.random.default_rng(3)
    cent = [np.array([24, 18, 16.]), paper.astype(float), np.array([252, 250, 240.])]
    for _ in range(colors):
        d = np.min([((flat - c) ** 2).sum(1) for c in cent], axis=0); cent.append(flat[rng.choice(len(flat), p=d / d.sum())])
    cent = np.array(cent)
    for _ in range(14):
        near = ((flat[:, None] - cent[None]) ** 2).sum(2).argmin(1)
        for k in range(3, len(cent)):
            if (near == k).any(): cent[k] = flat[near == k].mean(0)
    show = cent.copy()
    for k in range(3, len(cent)):           # a little life back into the faded paint
        m = cent[k].mean(); show[k] = np.clip(m + (cent[k] - m) * 1.16, 0, 255)
        lo, hi = cent[k].min(), cent[k].max()
        if hi < 40 or (hi < 75 and (hi - lo) / hi < .27): show[k] = [27, 21, 18]    # really black
        elif hi < 128: show[k] = np.clip(cent[k] * (128 / hi), 0, 255)               # deep red or green, not black
    show[0] = [27, 21, 18]; show[2] = [252, 247, 234]
    idx = ((b[:, :, None] - cent[None, None]) ** 2).sum(3).argmin(2)
    idx_im = Image.fromarray(idx.astype(np.uint8)).filter(ImageFilter.ModeFilter(9))
    idx = np.asarray(idx_im)
    # outside the outline is not part of the sign
    solid = Image.fromarray(np.where((idx == 1) | (idx == 2), 255, 0).astype(np.uint8))
    pad = Image.new('L', (solid.width + 2, solid.height + 2), 255); pad.paste(solid, (1, 1)); ImageDraw.floodfill(pad, (0, 0), 128)
    out = np.asarray(pad)[1:-1, 1:-1] == 128
    rgb = show[idx]; rgb[(idx == 1) & ~out] = [252, 247, 234]
    # drop specks that float free of the sign
    alpha = Image.fromarray(np.where(out, 0, 255).astype(np.uint8))
    img = Image.merge('RGBA', (*Image.fromarray(rgb.astype(np.uint8)).split(), alpha))
    lab = np.asarray(alpha) > 0; seen = np.zeros(lab.shape, bool); keep = np.zeros(lab.shape, bool)
    small = Image.fromarray((lab * 255).astype(np.uint8)).resize((lab.shape[1] // 4, lab.shape[0] // 4), Image.NEAREST); S = np.asarray(small) > 0
    mark = np.zeros(S.shape, int); n = 0; sizes = {}
    for y, x in zip(*np.where(S)):
        if mark[y, x]: continue
        n += 1; stack = [(y, x)]; mark[y, x] = n; c = 0
        while stack:
            j, i = stack.pop(); c += 1
            for v, u in ((j + 1, i), (j - 1, i), (j, i + 1), (j, i - 1)):
                if 0 <= v < S.shape[0] and 0 <= u < S.shape[1] and S[v, u] and not mark[v, u]: mark[v, u] = n; stack.append((v, u))
        sizes[n] = c
    ok = np.isin(mark, [k for k, c in sizes.items() if c > max(sizes.values()) * .004])
    okb = np.asarray(Image.fromarray((ok * 255).astype(np.uint8)).resize(alpha.size, Image.NEAREST).filter(ImageFilter.MaxFilter(9))) > 0
    al = np.asarray(alpha).copy(); al[~okb] = 0; img.putalpha(Image.fromarray(al))
    img = img.resize((img.width // 2, img.height // 2), Image.LANCZOS)
    return img.crop(img.getbbox())


# ---------- the settings ----------
def P(d, fill, w=6, extra=''): return f'<path d="{d}" fill="{fill}" stroke="{K}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round" {extra}/>'
def C(x, y, r, fill, w=6): return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{fill}" stroke="{K}" stroke-width="{w}"/>'
def line(d, col=K, w=6): return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'


def water(top=650, deep=TEAL, light='#8cc4b8', shells=True):
    wave = f'M120 {top + 30}' + ''.join(f'c18 -46 62 -46 80 -8 c-10 -22 -38 -18 -36 4 c2 18 26 20 44 4' for _ in range(9)) + ' V900 H120 Z'
    o = [P(wave, deep)]
    for i, y in enumerate((top + 78, top + 122, top + 166)): o.append(line(f'M150 {y}' + ''.join('q22 -20 44 0 t44 0' for _ in range(9)), light, 7))
    if shells: o += [C(x, top + 100 + (n % 2) * 44, 13, CREAM, 5) + C(x, top + 100 + (n % 2) * 44, 4, RED, 0) for n, x in enumerate((262, 392, 520, 640, 748))]
    return ''.join(o)


def earth(top=690, a=OCH, b=DARK):
    o = [P(f'M120 {top} H880 V900 H120 Z', a)]
    for i in range(13):
        x = 130 + i * 62; o.append(P(f'M{x} {top + 26} h40 v18 h-14 v18 h-14 v18 h-12 Z', b if i % 2 else RED, 4))
    o.append(line(f'M120 {top + 100} H880')); return ''.join(o)


def stars(ys=((230, 300), (300, 210), (420, 180), (580, 180), (700, 210), (770, 300), (215, 420), (785, 420))):
    o = []
    for n, (x, y) in enumerate(ys):   # a painted star: four points and a round heart
        r = 32 if n % 2 else 26
        o.append(P(f'M{x} {y - r} Q{x + 6} {y - 6} {x + r} {y} Q{x + 6} {y + 6} {x} {y + r} Q{x - 6} {y + 6} {x - r} {y} Q{x - 6} {y - 6} {x} {y - r} Z', CREAM, 5) + C(x, y, 6, RED, 0))
    return ''.join(o)


def night(col=BLUE): return f'<rect x="100" y="100" width="800" height="800" fill="{col}"/>' + stars()


def tuft(x, y, s=1, col=GREEN):
    return ''.join(P(f'M{x} {y} q{dx * .35 * s:.0f} {-h * .7 * s:.0f} {dx * s:.0f} {-h * s:.0f} q{-dx * .1 * s + 16 * s:.0f} {h * .6 * s:.0f} {16 * s - dx * s * .82:.0f} {h * s:.0f} Z', c, 5) for dx, h, c in ((-62, 74, col), (62, 74, col), (-30, 108, '#6f9a4c'), (30, 108, '#6f9a4c'), (0, 126, col)))


def curl(x, y, s=1, flip=1, a='#8cc4b8', b=CREAM):
    d = 'M0 60 C-70 40 -80 -50 -10 -64 C52 -76 78 -10 40 18 C10 40 -28 12 -10 -14 C0 -28 22 -20 18 -4 C12 -26 -14 -8 2 8 C30 30 66 -14 20 -42 C-34 -62 -66 20 0 60 Z'
    return f'<g transform="translate({x} {y}) scale({s * flip} {s})">{P(d, a, 6 / s)}</g>'


def drops(pts, col=TEAL): return ''.join(P(f'M{x} {y - 30} C{x + 6} {y - 8} {x + 18} {y} {x + 15} {y + 14} A16 16 0 0 1 {x - 15} {y + 14} C{x - 18} {y} {x - 6} {y - 8} {x} {y - 30} Z', col, 5) + C(x, y + 12, 5, CREAM, 0) for x, y in pts)


def clouds():
    return ''.join(P(f'M{x - 70} 262 a34 34 0 0 1 30 -50 a42 42 0 0 1 78 -6 a34 34 0 0 1 34 56 Z', CREAM) + line(f'M{x - 30} 246 q14 -22 32 -6 q-14 2 -8 12', K, 5) for x in (300, 500, 700)) + f'<rect x="150" y="120" width="700" height="62" fill="{BLUE}" stroke="{K}" stroke-width="6"/>' + ''.join(C(x, 152, 11, CREAM, 4) for x in range(250, 780, 62))


def flower(x, y, s=1, a=RED, b=YEL):
    pet = ''.join(f'<g transform="rotate({k * 90})">{P("M0 -10 C-26 -20 -28 -52 0 -56 C28 -52 26 -20 0 -10 Z", a if k % 2 else CREAM, 5 / s)}</g>' for k in range(4))
    return f'<g transform="translate({x} {y}) scale({s})">{pet}{C(0, 0, 14, b, 5 / s)}</g>'


def flames(top=720):
    o = []
    for n, x in enumerate(range(170, 850, 68)): h = 120 if n % 2 else 78; o.append(P(f'M{x - 40} 900 V{top + 40} C{x - 44} {top - 10} {x - 8} {top - 20} {x + 6} {top - h} C{x + 12} {top - 30} {x + 44} {top - 10} {x + 40} {top + 40} V900 Z', RED if n % 2 else YEL))
    return ''.join(o)


def rays(n=16, r0=215, r1=330, a=YEL, b=RED, r2=290):
    o = []
    for i in range(n):
        t = 2 * math.pi * i / n - math.pi / 2; w = math.pi / n * .82; r = r1 if i % 2 == 0 else r2
        pt = lambda R, q: f'{500 + R * math.cos(q):.1f} {500 + R * math.sin(q):.1f}'
        o.append(P(f'M{pt(r0, t - w)} L{pt(r, t)} L{pt(r0, t + w)} Z', a if i % 2 == 0 else b, 5))
    return ''.join(o)


def reeds(xs):
    o = []
    for n, x in enumerate(xs):
        o.append(f'<rect x="{x - 11}" y="{250 + (n % 2) * 46}" width="22" height="640" fill="{"#6f9a4c" if n % 2 else GREEN}" stroke="{K}" stroke-width="5"/>' + ''.join(line(f'M{x - 11} {y} h22', K, 5) for y in range(340 + (n % 2) * 46, 880, 92)))
        o.append(P(f'M{x} {252 + (n % 2) * 46} q-30 -44 -8 -92 q38 34 8 92 Z', YEL, 5))
    return ''.join(o)


def maguey(x, y, s=1):
    leaves = ''.join(P(f'M{x} {y} Q{x + dx * .5 * s:.0f} {y - h * .85 * s:.0f} {x + dx * s:.0f} {y - h * s:.0f} Q{x + dx * .85 * s + 14 * s:.0f} {y - h * .3 * s:.0f} {x + 20 * s:.0f} {y} Z', c, 5) + C(x + dx * s, y - h * s, 5 * s, RED, 3) for dx, h, c in ((-96, 60, GREEN), (96, 60, GREEN), (-62, 112, '#5b8f6a'), (62, 112, '#5b8f6a'), (0, 140, GREEN)))
    return leaves


def spots(top=690):
    o = [P(f'M120 {top} H880 V900 H120 Z', YEL)]; random.seed(4)
    for r in range(3):
        for i in range(11): x, y = 160 + i * 68 + (r % 2) * 32, top + 36 + r * 50; o.append(C(x, y, 15, OCH, 7))
    return ''.join(o)


def feathers(y=700, cols=(CREAM, RED, TEAL, YEL)):
    return ''.join(P(f'M{x} 900 V{y + 30} q0 -44 27 -56 q27 12 27 56 V900 Z', cols[n % len(cols)]) + line(f'M{x + 27} {y + 6} V900', K, 4) for n, x in enumerate(range(150, 840, 54)))


def hills(col='#8a5a3a'):
    return ''.join(P(f'M{x - 118} 900 V{t + 96} h34 v-34 h30 v-32 h28 v-30 h52 v30 h28 v32 h30 v34 h34 V900 Z', c) for x, t, c in ((250, 640, GREEN), (750, 640, GREEN), (500, 676, col)))


def flints(top=720):
    return ''.join(P(f'M{x} {top - 66} q26 44 0 100 q-26 -56 0 -100 Z', CREAM if n % 2 else RED, 5) + line(f'M{x - 14} {top - 18} h28', K, 4) for n, x in enumerate(range(200, 830, 60))) + P(f'M120 {top + 20} H880 V900 H120 Z', DARK) + line(f'M140 {top + 62} H860', YEL, 7)


SKY = lambda c: f'<rect x="100" y="100" width="800" height="800" fill="{c}"/>'
SETTING = {
    'Crocodile': lambda: SKY(CREAM) + water(640),
    'Wind': lambda: SKY('#cfe3da') + ''.join(curl(x, y, s, f) for x, y, s, f in ((248, 330, .95, 1), (752, 330, .95, -1), (225, 520, .8, 1), (775, 520, .8, -1), (290, 716, .95, 1), (710, 716, .95, -1), (500, 772, .8, 1), (500, 232, .7, -1))),
    'House': lambda: night() + earth(716),
    'Lizard': lambda: SKY(CREAM) + tuft(250, 720, 1.05) + tuft(750, 720, 1.05) + tuft(355, 716, .7) + tuft(645, 716, .7) + earth(706),
    'Serpent': lambda: SKY(CREAM) + tuft(240, 706, 1.15) + tuft(760, 706, 1.15) + water(690, shells=False),
    'Death': lambda: night('#2f2436') + P('M500 890 a150 150 0 0 1 -190 -150 q50 74 190 74 t190 -74 a150 150 0 0 1 -190 150 Z', CREAM),
    'Deer': lambda: SKY(CREAM) + clouds() + drops(((250, 330), (750, 330), (222, 440), (778, 440))) + tuft(270, 720, .95) + tuft(730, 720, .95) + tuft(500, 744, .8) + earth(728),
    'Rabbit': lambda: SKY(CREAM) + maguey(262, 716, 1.05) + maguey(738, 716, 1.05) + maguey(500, 760, .72) + earth(722),
    'Water': lambda: SKY(CREAM) + water(600) + ''.join(curl(x, y, .8, f, TEAL) for x, y, f in ((250, 360, 1), (750, 360, -1), (380, 230, 1), (620, 230, -1))),
    'Dog': lambda: night('#2f2436') + water(676, BLUE, '#7f8fb5'),
    'Monkey': lambda: SKY('#f3d9b0') + ''.join(flower(x, y, s) for x, y, s in ((238, 330, 1.05), (762, 330, 1.05), (222, 560, .9), (778, 560, .9), (320, 742, 1.05), (680, 742, 1.05), (500, 794, .95), (500, 214, .85), (356, 226, .7), (644, 226, .7))),
    'Grass': lambda: SKY('#e6dfae') + ''.join(tuft(x, y, s) for x, y, s in ((232, 560, 1.0), (768, 560, 1.0), (300, 700, 1.25), (700, 700, 1.25), (420, 742, 1.1), (580, 742, 1.1), (500, 764, 1.2))) + earth(746),
    'Reed': lambda: SKY(CREAM) + reeds((232, 276, 320, 680, 724, 768)) + water(716, shells=False),
    'Jaguar': lambda: night() + spots(696),
    'Eagle': lambda: SKY('#cfe3da') + rays(16) + C(500, 500, 226, YEL),
    'Vulture': lambda: SKY('#f3d9b0') + C(500, 330, 150, YEL) + hills(),
    'Movement': lambda: SKY(CREAM) + rays(8, 205, 332, RED, TEAL, 300) + C(500, 500, 222, CREAM),
    'Flint': lambda: SKY('#2f2436') + stars(((250, 300), (750, 300), (380, 210), (620, 210))) + flames(690) + flints(780),
    'Rain': lambda: SKY('#cfe3da') + clouds() + drops([(x, y) for x, y in ((230, 350), (300, 330), (700, 330), (770, 350), (215, 470), (785, 470), (240, 590), (760, 590), (300, 690), (700, 690), (400, 740), (600, 740), (500, 770))]) ,
    'Flower': lambda: SKY(CREAM) + line('M230 760 C210 600 250 470 226 330 M770 760 C790 600 750 470 774 330 M230 760 Q500 860 770 760', GREEN, 13) + ''.join(flower(x, y, s, a) for x, y, s, a in ((226, 330, 1.1, RED), (774, 330, 1.1, RED), (232, 540, .95, OCH), (768, 540, .95, OCH), (300, 742, 1.1, PLUM), (700, 742, 1.1, PLUM), (500, 802, 1.0, RED), (380, 218, .8, OCH), (620, 218, .8, OCH))),
}


# how wide the sign sits, and how far down, so whatever has feet or a neck rests on its ground
PLACE = {'Crocodile': (500, 22), 'Lizard': (540, 118), 'Serpent': (510, 84), 'Deer': (470, 88), 'Rabbit': (500, 96), 'Dog': (470, 40), 'Jaguar': (480, 54), 'Death': (460, -22), 'House': (400, 14), 'Monkey': (400, 0), 'Grass': (470, -6), 'Vulture': (480, 6), 'Eagle': (480, 6), 'Flint': (470, -34), 'Flower': (440, 0), 'Rain': (420, 26), 'Water': (430, 6), 'Wind': (440, 0)}


def fret(col, ln):
    # the stepped corner from the deck's back, the same distance from both edges
    s = 'M0 0 H168 V26 H126 V52 H84 V84 H52 V126 H26 V168 H0 Z'
    return ''.join(f'<g transform="translate({x} {y}) scale({sx} {sy})"><path d="{s}" fill="{col}" stroke="{K}" stroke-width="5"/><path d="M26 118 V52 H52 V26 H118" fill="none" stroke="{ln}" stroke-width="7"/></g>' for x, y, sx, sy in ((54, 54, 1, 1), (946, 54, -1, 1), (54, 946, 1, -1), (946, 946, -1, -1)))


def card(c, order, art):
    field, corner, ln, lit = WAY[c['suitName']]
    ro, ri = 432, 366
    cell = []
    for i in range(20):
        a0, a1 = (math.radians(-90 + (i + d) * 18) for d in (-.5, .5)); on = i == order
        f = lambda r, t: f'{500 + r * math.cos(t):.2f} {500 + r * math.sin(t):.2f}'
        cell.append(f'<path d="M{f(ri, a0)} A{ri} {ri} 0 0 1 {f(ri, a1)} L{f(ro, a1)} A{ro} {ro} 0 0 0 {f(ro, a0)} Z" fill="{lit if on else (CREAM if i % 2 else BONE)}" stroke="{K}" stroke-width="5"/>')
        t = (a0 + a1) / 2; x, y = 500 + (ri + ro) / 2 * math.cos(t), 500 + (ri + ro) / 2 * math.sin(t)
        cell.append(C(x, y, 17 if on else 9, (CREAM if lit == RED else RED) if on else {0: RED, 1: '#2a2730', 2: OCH, 3: TEAL}[i % 4], 4 if on else 0))
    w, h = art.size; big, dy = PLACE.get(c['name'], (490, 0)); k = min(big / w, 410 / h, 1.5); w, h = w * k, h * k
    buf = io.BytesIO(); art.save(buf, 'PNG'); src = base64.b64encode(buf.getvalue()).decode()
    # a cream halo keeps the sign readable over its setting, the way a painter leaves the ground bare round a figure
    return f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1000 1000" width="1000" height="1000">
<defs><clipPath id="d"><circle cx="500" cy="500" r="{ri}"/></clipPath>
<filter id="halo" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="13"/><feGaussianBlur stdDeviation="2.2"/><feComponentTransfer><feFuncA type="linear" slope="6" intercept="-2"/></feComponentTransfer><feComposite in2="SourceAlpha" operator="over" result="m"/><feFlood flood-color="#fbf4e0"/><feComposite in2="m" operator="in" result="h"/><feMerge><feMergeNode in="h"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
<rect width="1000" height="1000" fill="{field}"/>
<rect x="30" y="30" width="940" height="940" rx="26" fill="none" stroke="{ln}" stroke-width="9"/>
{fret(corner, ln)}
<circle cx="500" cy="500" r="{ro + 15}" fill="{ln}" stroke="{K}" stroke-width="5"/>
{''.join(cell)}
<g clip-path="url(#d)">{SETTING[c['name']]()}</g>
<circle cx="500" cy="500" r="{ri}" fill="none" stroke="{K}" stroke-width="9"/>
<image x="{500 - w / 2:.1f}" y="{492 + dy - h / 2:.1f}" width="{w:.1f}" height="{h:.1f}" xlink:href="data:image/png;base64,{src}" filter="url(#halo)"/>
</svg>'''


if __name__ == '__main__':
    from playwright.sync_api import sync_playwright
    cards = json.loads((DECK / 'manifest.json').read_text())['cards']
    with sync_playwright() as p:
        b = p.chromium.launch(); g = b.new_page(viewport={'width': 1000, 'height': 1000})
        for n, c in enumerate(cards):
            f = c['id'] + '-v2.webp'   # a new name each time the art changes, or phones keep showing the old one
            g.set_content('<body style="margin:0">' + card(c, n, sign(SRC / (c['id'] + '.webp'), colors=11 if c['name'] == 'Serpent' else 6)))
            im = Image.open(io.BytesIO(g.screenshot(type='png'))).convert('RGB')
            # the faintest grain, so the flat color sits like paint on hide
            rng = np.random.default_rng(n); a = np.asarray(im).astype(float); grain = Image.fromarray((rng.random((250, 250)) * 255).astype(np.uint8)).resize((1000, 1000), Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.4))
            a = np.clip(a + (np.asarray(grain).astype(float)[:, :, None] - 127) * .07, 0, 255)
            Image.fromarray(a.astype(np.uint8)).resize((800, 800), Image.LANCZOS).save(DECK / 'cards' / f, quality=88, method=6)

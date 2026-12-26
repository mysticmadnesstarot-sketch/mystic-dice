"""Bespoke backs (original MMTC designs) for six decks, each built from what is in that deck. All read the same
either way up.  Usage: python3 tools/decks/make_deck_backs.py
"""
import base64, glob, io, json, math, pathlib, random, sys
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
DECKS = ROOT / 'public/cards/decks'
def both(W, H, s): return s + f'<g transform="rotate(180 {W/2} {H/2})">{s}</g>'
def rect(x, y, w, h, fill='none', stroke='none', sw=0, rx=0):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'
def circ(x, y, r, fill='none', stroke='none', sw=0, o=1):
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" opacity="{o}"/>'
def path(d, fill='none', stroke='none', sw=0, o=1):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round" opacity="{o}"/>'
def star(x, y, r, fill, n=8, inner=.42):
    pts = [(x + math.sin(i * math.pi / n) * r * (1 if i % 2 == 0 else inner), y - math.cos(i * math.pi / n) * r * (1 if i % 2 == 0 else inner)) for i in range(n * 2)]
    return path('M' + ' L'.join(f'{a:.1f},{b:.1f}' for a, b in pts) + 'Z', fill)

def hilma(W, H, _):
    cx, cy = W / 2, H / 2
    rose, blue, gold, orange, ink, cream = '#d98b8f', '#6f8fc0', '#e8b64c', '#d8693c', '#232026', '#f1e6d2'
    def snail(x, y, r, turns, c):
        pts = [(x + math.cos(t) * r * t / (turns * 6.283), y + math.sin(t) * r * t / (turns * 6.283)) for t in np.linspace(0, turns * 6.283, 240)]
        return path('M' + ' L'.join(f'{a:.1f},{b:.1f}' for a, b in pts), 'none', c, 5)
    top = circ(cx, H * .25, W * .31, rose) + circ(cx - W * .115, H * .25, W * .195, gold, o=.92) + circ(cx + W * .115, H * .25, W * .195, blue, o=.88)
    top += snail(cx, H * .25, W * .12, 4, cream) + circ(cx, H * .25, W * .31, stroke=ink, sw=2)
    for i in range(6):
        a = math.radians(-90 + (i - 2.5) * 24)
        x, y = cx + math.cos(a) * W * .37, H * .25 + math.sin(a) * W * .37
        top += circ(x, y, 9, orange if i % 2 else blue, ink, 1.5)
    mid = circ(cx, cy, W * .185, cream, ink, 2) + path(f'M{cx},{cy - W*.185} A{W*.185},{W*.185} 0 0 0 {cx},{cy + W*.185}Z', ink)
    mid += path(f'M{cx},{cy - W*.09} A{W*.09},{W*.09} 0 0 1 {cx},{cy + W*.09}Z', ink) + path(f'M{cx},{cy - W*.09} A{W*.09},{W*.09} 0 0 0 {cx},{cy + W*.09}Z', cream)
    side = snail(W * .17, H * .42, W * .09, 3, gold) + snail(W * .83, H * .42, W * .09, 3, rose) + path(f'M{W*.1},{cy} L{W*.9},{cy}', 'none', ink, 1.5, .5)
    return (rect(0, 0, W, H, '#e4a283') + rect(12, 12, W - 24, H - 24, '#c9705f') + both(W, H, top + side) + mid + rect(12, 12, W - 24, H - 24, stroke=cream, sw=3))

def clarke(W, H, _):
    random.seed(19)
    lead, jewels = '#0e0b12', ['#2b1e63', '#163a6b', '#0f5a66', '#5b1d5e', '#8e1f3c', '#23408e', '#3a1f6e']
    nx, ny, pts = 6, 12, {}
    for i in range(nx + 1):
        for j in range(ny + 1):
            x, y = i * W / nx, j * H / ny
            if 0 < i < nx and 0 < j < ny:
                x += random.uniform(-.34, .34) * W / nx; y += random.uniform(-.34, .34) * H / ny
            pts[i, j] = (x, y)
    half = ''
    for i in range(nx):
        for j in range(ny // 2 + 1):
            a, b, c, d = pts[i, j], pts[i + 1, j], pts[i + 1, j + 1], pts[i, j + 1]
            for tri in ((a, b, c), (a, c, d)):
                half += path('M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in tri) + 'Z', random.choice(jewels), lead, 3.5)
                mx, my = sum(p[0] for p in tri) / 3, sum(p[1] for p in tri) / 3
                for _ in range(5):
                    half += circ(mx + random.uniform(-14, 14), my + random.uniform(-14, 14), random.uniform(1, 2.6), '#f4e3b8', o=random.uniform(.15, .5))
    s = f'<clipPath id="h"><rect width="{W}" height="{H/2}"/></clipPath>' + both(W, H, f'<g clip-path="url(#h)">{half}</g>')
    lancet = f'M{W*.5},{H*.07} C{W*.86},{H*.2} {W*.86},{H*.34} {W*.86},{H*.5} C{W*.86},{H*.66} {W*.86},{H*.8} {W*.5},{H*.93} C{W*.14},{H*.8} {W*.14},{H*.66} {W*.14},{H*.5} C{W*.14},{H*.34} {W*.14},{H*.2} {W*.5},{H*.07}Z'
    s += path(lancet, 'none', lead, 12) + path(lancet, 'none', '#d9b25f', 2.5)
    cx, cy = W / 2, H / 2
    for k in range(24):
        a = k * math.pi / 12; r = W * (.34 if k % 2 == 0 else .25); w = .07
        s += path(f'M{cx + math.cos(a-w)*W*.13:.1f},{cy + math.sin(a-w)*W*.13:.1f} L{cx + math.cos(a)*r:.1f},{cy + math.sin(a)*r:.1f} L{cx + math.cos(a+w)*W*.13:.1f},{cy + math.sin(a+w)*W*.13:.1f}Z', '#f1d68c', lead, 1.5)
    s += circ(cx, cy, W * .13, '#0e0b12', '#d9b25f', 3) + star(cx, cy, W * .11, '#f6e7bd') + circ(cx, cy, W * .032, '#8e1f3c', lead, 2)
    s += both(W, H, star(cx, H * .2, W * .07, '#f6e7bd', 4, .22))
    return s + rect(7, 7, W - 14, H - 14, stroke=lead, sw=14) + rect(17, 17, W - 34, H - 34, stroke='#d9b25f', sw=2)

def lilac(W, H, _):
    random.seed(7)
    s = rect(0, 0, W, H, '#2f2440')
    def floret(x, y, r, c):
        a0 = random.uniform(0, 90)
        g = ''.join(f'<ellipse cx="{x:.1f}" cy="{y - r*.62:.1f}" rx="{r*.46:.1f}" ry="{r*.66:.1f}" fill="{c}" transform="rotate({a0 + k*90:.0f} {x:.1f} {y:.1f})"/>' for k in range(4))
        return g + circ(x, y, r * .2, '#f6e6a6')
    def cone(bx, by, ang, ln, wd):
        g = ''
        for i in range(150):
            t = (i / 150) ** .9
            spread = wd * (1 - t) ** .7 * random.uniform(-1, 1)
            a = math.radians(ang)
            x = bx + math.cos(a) * ln * t - math.sin(a) * spread
            y = by + math.sin(a) * ln * t + math.cos(a) * spread
            g += floret(x, y, 9.5 - 4.5 * t + random.uniform(-1, 1), random.choice(['#b79ad8', '#9d7cc4', '#cdb6e6', '#8a66b3', '#e1d0f0']))
        return g
    def leaf(x, y, ang, n):
        return (f'<g transform="translate({x} {y}) rotate({ang})"><path d="M0,0 C{n*.1},{-n*.55} {n*.7},{-n*.45} {n},0 C{n*.7},{n*.45} {n*.1},{n*.55} 0,0Z" fill="#4f7052"/>'
                f'<path d="M0,0 L{n*.9},0 M{n*.3},0 l{n*.16},{-n*.18} M{n*.3},0 l{n*.16},{n*.18} M{n*.55},0 l{n*.14},{-n*.14} M{n*.55},0 l{n*.14},{n*.14}" stroke="#a9c29a" stroke-width="1.4" fill="none"/></g>')
    cx = W / 2
    spray = path(f'M{cx},{H*.5} C{cx - 14},{H*.38} {cx + 10},{H*.3} {cx},{H*.2}', 'none', '#6b5140', 7)
    spray += leaf(cx, H * .42, 222, W * .27) + leaf(cx, H * .42, -42, W * .27) + leaf(cx, H * .34, 176, W * .25) + leaf(cx, H * .34, 4, W * .25)
    spray += cone(cx - 4, H * .34, -128, H * .2, W * .13) + cone(cx + 4, H * .34, -52, H * .2, W * .13) + cone(cx, H * .3, -90, H * .23, W * .17)
    s += both(W, H, spray) + circ(cx, H / 2, W * .075, '#2f2440', '#d9b86c', 2.5) + star(cx, H / 2, W * .055, '#f1e2b0', 4, .25)
    for x, y in ((.13, .5), (.87, .5), (.14, .08), (.86, .08), (.14, .92), (.86, .92)):
        s += star(W * x, H * y, 9, '#d9b86c', 4, .3)
    return s + rect(14, 14, W - 28, H - 28, stroke='#d9b86c', sw=2.5, rx=18)

def solomon(W, H, _):
    random.seed(4)
    s = f'<defs><radialGradient id="n" cx="50%" cy="50%" r="70%"><stop offset="0" stop-color="#2a3a5c"/><stop offset="1" stop-color="#111a2e"/></radialGradient></defs>' + rect(0, 0, W, H, 'url(#n)')
    for _ in range(110):
        s += circ(random.uniform(0, W), random.uniform(0, H), random.choice((.7, 1, 1.5)), '#f2e7c9', o=random.uniform(.3, .8))
    def poppy(x, y, r, turn):
        g = f'<g transform="rotate({turn} {x} {y})">'
        for k, c in enumerate(['#a8402f', '#c4553a', '#a8402f', '#c4553a']):
            g += f'<path d="M{x},{y} C{x-r},{y-r*.5} {x-r*.75},{y-r*1.3} {x},{y-r*1.05} C{x+r*.75},{y-r*1.3} {x+r},{y-r*.5} {x},{y}Z" fill="{c}" stroke="#6d261f" stroke-width="1.4" transform="rotate({k*90} {x} {y})"/>'
        g += circ(x, y, r * .3, '#1d1712')
        for k in range(14):
            a = k * math.pi / 7
            g += path(f'M{x},{y} L{x+math.cos(a)*r*.48:.1f},{y+math.sin(a)*r*.48:.1f}', 'none', '#1d1712', 1.4) + circ(x + math.cos(a) * r * .48, y + math.sin(a) * r * .48, 2.4, '#1d1712')
        return g + circ(x, y, r * .15, '#8f9b6a') + '</g>'
    def pod(x, y, ang, ln):
        a = math.radians(ang); ex, ey = x + math.cos(a) * ln, y + math.sin(a) * ln
        return (path(f'M{x},{y} Q{(x+ex)/2 - 18},{(y+ey)/2} {ex:.1f},{ey:.1f}', 'none', '#8f9b6a', 3.5) + f'<ellipse cx="{ex:.1f}" cy="{ey:.1f}" rx="11" ry="14" fill="#9aa674" transform="rotate({ang+90} {ex:.1f} {ey:.1f})"/>'
                + path(f'M{ex-11:.1f},{ey-12:.1f} L{ex:.1f},{ey-19:.1f} L{ex+11:.1f},{ey-12:.1f}', 'none', '#d8c684', 2.5))
    cx = W / 2
    spray = (path(f'M{cx},{H*.5} C{cx-60},{H*.38} {cx-20},{H*.3} {W*.3},{H*.19}', 'none', '#8f9b6a', 4) + path(f'M{cx},{H*.5} C{cx+70},{H*.4} {cx+30},{H*.28} {W*.68},{H*.24}', 'none', '#8f9b6a', 4)
             + pod(cx - 30, H * .36, 215, W * .24) + pod(cx + 34, H * .37, -30, W * .25) + pod(cx, H * .36, -88, H * .17)
             + poppy(W * .29, H * .185, W * .15, -18) + poppy(W * .7, H * .245, W * .12, 24))
    crescent = f'M{cx+28},{H*.5-58} A62,62 0 1 0 {cx+28},{H*.5+58} A74,74 0 0 1 {cx+28},{H*.5-58}Z'
    s += both(W, H, spray) + circ(cx, H / 2, 84, '#111a2e', '#d8c684', 2) + path(crescent, '#efe3b4') + star(cx + 22, H / 2, 14, '#efe3b4', 4, .25)
    return s + rect(13, 13, W - 26, H - 26, stroke='#d8c684', sw=2.5) + rect(21, 21, W - 42, H - 42, stroke='#d8c684', sw=1)

def svyatki(W, H, _):
    random.seed(12)
    s = rect(0, 0, W, H, '#10223c')
    for _ in range(200):
        s += circ(random.uniform(0, W), random.uniform(0, H), random.choice((.8, 1.2, 2)), '#e8f0f8', o=random.uniform(.25, .65))
    cx, cy = W / 2, H / 2
    for i in range(6):  # the corridor of facing mirrors
        w, h = W * (.82 - i * .11), H * (.86 - i * .12)
        s += rect(cx - w / 2, cy - h / 2, w, h, ['#173052', '#1c3b62', '#234872', '#2d5682', '#3b6590', '#4d769c'][i], '#d4b46a' if i % 2 == 0 else '#9fb7cf', 3 - i * .35, w / 2)
    flame = (f'<defs><radialGradient id="g"><stop offset="0" stop-color="#ffd98a" stop-opacity=".9"/><stop offset="1" stop-color="#ffb648" stop-opacity="0"/></radialGradient></defs>' + circ(cx, cy - H * .12, W * .2, 'url(#g)'))
    candle = (rect(cx - 13, cy - H * .09, 26, H * .09 - 8, '#efe6d2', '#8c7f68', 1.5, 3) + path(f'M{cx-13},{cy-H*.07} q6,22 9,2', '#efe6d2') +
              path(f'M{cx},{cy-H*.09} l0,-8', 'none', '#2a1d14', 2.5) + path(f'M{cx},{cy-H*.165} C{cx+15},{cy-H*.135} {cx+12},{cy-H*.105} {cx},{cy-H*.103} C{cx-12},{cy-H*.105} {cx-15},{cy-H*.135} {cx},{cy-H*.165}Z', '#ffc24d') +
              path(f'M{cx},{cy-H*.142} C{cx+7},{cy-H*.127} {cx+5},{cy-H*.11} {cx},{cy-H*.109} C{cx-5},{cy-H*.11} {cx-7},{cy-H*.127} {cx},{cy-H*.142}Z', '#fff3c9'))
    s += both(W, H, flame + candle + star(cx, H * .135, 15, '#e9d49a', 6, .35))
    s += f'<ellipse cx="{cx}" cy="{cy}" rx="{W*.13}" ry="{W*.05}" fill="#22405f" stroke="#cfdcea" stroke-width="3"/>' + f'<ellipse cx="{cx}" cy="{cy}" rx="{W*.055}" ry="{W*.022}" fill="none" stroke="#e9c766" stroke-width="5"/>'
    return s + rect(13, 13, W - 26, H - 26, stroke='#d4b46a', sw=2.5, rx=14)

def posada(W, H, src):
    """his own rooster (card 10, a public domain engraving), pulled as a two colour broadsheet"""
    card = sorted(glob.glob(str(DECKS / 'posada-street/cards/*.webp')))[9]
    im = np.asarray(Image.open(card).convert('L')).astype(np.float32)
    h, w = im.shape
    im = im[int(h * .09):int(h * .91), int(w * .055):int(w * .945)]
    paper = np.percentile(im, 80)
    alpha = np.clip((paper - 22 - im) / (paper * .45), 0, 1)
    ys, xs = np.where(alpha > .5)
    alpha = alpha[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    rgba = np.zeros(alpha.shape + (4,), np.uint8); rgba[..., :3] = (28, 18, 16); rgba[..., 3] = (alpha * 255).astype(np.uint8)
    buf = io.BytesIO(); Image.fromarray(rgba, 'RGBA').save(buf, 'PNG')
    uri = 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()
    iw = W * .72; ih = iw * alpha.shape[0] / alpha.shape[1]
    if ih > H * .39: ih = H * .39; iw = ih * alpha.shape[1] / alpha.shape[0]
    ink, cream = '#1c1210', '#f0dfbe'
    s = rect(0, 0, W, H, '#d9604a') + rect(14, 14, W - 28, H - 28, stroke=ink, sw=6) + rect(34, 34, W - 68, H - 68, stroke=ink, sw=2)
    for k in range(int((W - 60) / 26) + 1):
        s += both(W, H, star(30 + k * (W - 60) / int((W - 60) / 26), 24, 7.5, ink, 4, .35))
    for k in range(1, int((H - 60) / 26)):
        s += both(W, H, star(24, 30 + k * (H - 60) / int((H - 60) / 26), 7.5, ink, 4, .35))
    cx = W / 2
    s += both(W, H, circ(cx, H * .275, W * .33, cream) + circ(cx, H * .275, W * .33, stroke=ink, sw=2) + f'<image href="{uri}" x="{cx - iw/2}" y="{H*.275 - ih/2}" width="{iw}" height="{ih}"/>')
    s += path(f'M{W*.1},{H/2} L{W*.9},{H/2}', 'none', ink, 3) + circ(cx, H / 2, 30, ink) + star(cx, H / 2, 22, cream)
    return s

MADE = {'hilma-af-klint': hilma, 'harry-clarke': clarke, 'lilac-fairy': lilac, 'simeon-solomon': solomon, 'svyatki-oracle': svyatki, 'posada-street': posada}
def main(src=None):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for deck, fn in MADE.items():
            cw, ch = Image.open(sorted(glob.glob(str(DECKS / deck / 'cards/*.webp')))[0]).size
            W, H = 500, round(500 * ch / cw)
            svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">{fn(W, H, src)}</svg>'
            g = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=2)
            g.set_content('<body style="margin:0">' + svg); png = g.screenshot(); g.close()
            a = np.array(Image.open(io.BytesIO(png)).convert('RGB')).astype(np.float32)
            a += np.random.default_rng(7).normal(0, 3, a.shape[:2])[..., None]
            (DECKS / deck / 'back-v2.svg').write_text(svg)
            Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(DECKS / deck / 'back-v2.webp', 'WEBP', quality=88)
        b.close()
main()

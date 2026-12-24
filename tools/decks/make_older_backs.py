"""Second-pass backs for seven earlier decks, in the same language as make_art_backs.py:
one half drawn, the other the same group turned 180°. Writes SVG + WebP.
    CHROMIUM=/path/to/chrome python3 tools/decks/make_older_backs.py"""
import math, os, io
from make_art_backs import ROOT, ribbon, path, card

def circ(x, y, r, fill, stroke='none', w=0):
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{w}"/>'
def line(d, col, w, fill='none'):
    return f'<path d="{d}" fill="{fill}" stroke="{col}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def star(x, y, R, r, n, fill, stroke='none', w=0, turn=-90):
    pts = [(x + (R if i % 2 == 0 else r) * math.cos(math.radians(turn + i * 180 / n)), y + (R if i % 2 == 0 else r) * math.sin(math.radians(turn + i * 180 / n))) for i in range(2 * n)]
    return line('M' + ' L'.join(f'{a:.1f} {b:.1f}' for a, b in pts) + 'Z', stroke, w, fill)
def rays(x, y, a, b, n, col, w, lo=0, hi=360):
    return ''.join(line(f'M{x+a*math.cos(t):.1f} {y+a*math.sin(t):.1f} L{x+b*math.cos(t):.1f} {y+b*math.sin(t):.1f}', col, w)
                   for t in (math.radians(lo + (hi - lo) * i / n) for i in range(n + (hi - lo < 360))))
def leaf(x, y, ang, l, fill):
    a = math.radians(ang); ex, ey = x + l * math.cos(a), y + l * math.sin(a); nx, ny = -math.sin(a) * l * .28, math.cos(a) * l * .28
    mx, my = (x + ex) / 2, (y + ey) / 2
    return path(f'M{x:.1f} {y:.1f} Q{mx+nx:.1f} {my+ny:.1f} {ex:.1f} {ey:.1f} Q{mx-nx:.1f} {my-ny:.1f} {x:.1f} {y:.1f}Z', fill)
H = 880

def sola():
    """XVI Olivo's black sun above a braided olive branch."""
    sky, ink, gold, cream, green = '#9db4d6', '#2b2a28', '#b8893a', '#efe4c6', '#5f7048'
    s = rays(250, 205, 62, 128, 40, ink, 3) + rays(250, 205, 62, 100, 80, ink, 1.4) + circ(250, 205, 58, ink, gold, 8) + circ(250, 205, 30, 'none', cream, 3)
    s += line('M60 385 C130 330 190 440 250 385 S370 330 440 385', green, 7)
    for i, x in enumerate(range(80, 440, 36)):
        y = 385 + 26 * math.sin((x - 60) / 190 * 2 * math.pi) * -1
        s += leaf(x, y, -60 if i % 2 else 55, 38, green)
    for x in (66, 434):
        s += star(x, 70, 22, 8, 8, cream, gold, 2)
    return card(500, H, sky, s, gold, over=circ(250, 440, 34, cream, gold, 6) + star(250, 440, 24, 9, 8, ink))

def wirth():
    """Card XVII's sky: a great eight-pointed star, seven lesser ones and water below each."""
    sky, gold, blue, cream = '#1f3a63', '#d0a23f', '#8fb3d9', '#f2ead3'
    s = star(250, 215, 118, 40, 8, gold, cream, 3) + star(250, 215, 70, 30, 8, cream, turn=-67.5) + circ(250, 215, 18, blue, gold, 5)
    for x, y, r in ((90, 100, 28), (410, 100, 28), (72, 240, 22), (428, 240, 22), (130, 345, 24), (370, 345, 24), (250, 62, 18)):
        s += star(x, y, r, r * .4, 8, cream if y % 2 else blue, gold, 2)
    for k, y in enumerate((386, 402)):
        s += line(f'M40 {y} q35 -18 70 0 t70 0 t70 0 t70 0 t70 0 t70 0', blue if k else cream, 3)
    return card(500, H, sky, s, gold, over=circ(250, 440, 22, gold, cream, 4))

def papus():
    """XIX's sun, the Magician's lemniscate and a rose."""
    ochre, ink, red, gold, cream = '#e6c566', '#3a2b1a', '#a3402c', '#c8932a', '#fbeeb9'
    s = rays(250, 225, 68, 132, 24, red, 6) + rays(250, 225, 68, 105, 24 * 3, gold, 2.4) + circ(250, 225, 66, gold, ink, 5) + circ(250, 225, 44, cream, red, 4)
    for r, n in ((34, 8), (21, 6), (10, 5)):
        for i in range(n):
            a = 2 * math.pi * i / n + r
            s += circ(250 + r * .55 * math.cos(a), 225 + r * .55 * math.sin(a), r * .55, red, cream, 2)
    s += line('M250 72 C285 30 345 34 345 72 S285 114 250 72 C215 30 155 34 155 72 S215 114 250 72Z', ink, 7)
    for side in (1, -1):
        x = 250 + side * 165
        s += line(f'M{x} 120 Q{x+side*24} 250 {x-side*40} 390', ink, 4)
        for t, y in enumerate((150, 205, 260, 315, 360)):
            s += leaf(x + side * (8 - t * t * 2.4), y, -90 - side * 55, 42, red)
    over = line('M130 440 H370', ink, 3) + circ(250, 440, 26, red, ink, 4) + circ(250, 440, 9, cream)
    return card(500, H, ochre, s, ink, over=over)

def etteilla(ground, ink, gold, pale, motif):
    def build():
        s = ''
        for x in range(65, 460, 74):
            for y in range(60, 440, 74):
                s += circ(x, y, 2.5, gold)
        if motif == 'light':      # card 2, La Lumière
            s += circ(250, 225, 140, ground) + rays(250, 225, 80, 138, 32, gold, 3) + star(250, 225, 112, 46, 8, pale, gold, 4) + star(250, 225, 54, 22, 8, gold, turn=-67.5) + circ(250, 225, 14, ink)
        elif motif == 'sun':      # card 2, Éclaircissement
            s += circ(250, 225, 140, ground) + rays(250, 225, 88, 136, 18, gold, 12) + rays(250, 225, 88, 120, 54, ink, 2) + circ(250, 225, 86, gold, ink, 4) + star(250, 225, 68, 27, 5, pale, ink, 3)
        else:                     # card 1, Le Chaos
            s += circ(250, 225, 140, ground)
            for r, col in ((132, '#c9452f'), (108, '#e3b23c'), (84, '#8f9a3a'), (60, pale), (38, '#5b5a2f'), (16, '#d5562e')):
                s += circ(250, 225, r, col, ink, 2)
        for x in (78, 422):
            s += star(x, 88, 24, 9, 8, gold) + star(x, 368, 18, 7, 8, pale)
        s += line('M70 402 Q160 360 250 402 T430 402', gold, 4)
        return card(500, H, ground, s, gold, over=circ(250, 440, 24, gold, pale, 4) + circ(250, 440, 8, ink))
    return build

def besancon():
    """Jupiter's eagle: this pattern swaps him in for the Pope."""
    ground, gold, cream, red = '#234a3c', '#c99c48', '#efe2c0', '#8e3326'
    s = ''
    for side in (1, -1):
        w = ''
        for i in range(7):
            y = 215 + i * 20
            w += ribbon([((258, 250 + i * 8), (300, 200 + i * 14), (360 - i * 6, y - 60), (452 - i * 22, y - 118 + i * 16))], 26, 0, gold if i % 2 else cream)
        s += w if side == 1 else f'<g transform="translate(500 0) scale(-1 1)">{w}</g>'
    s += path('M250 196 C290 220 292 300 272 336 L292 392 L262 372 L250 404 L238 372 L208 392 L228 336 C208 300 210 220 250 196Z', cream)
    for y in (262, 288, 314):
        for x in (238, 262):
            s += line(f'M{x-7} {y} l7 8 l7 -8', red, 3)
    s += circ(250, 190, 30, cream) + path('M270 178 q42 2 34 34 q-8 -18 -36 -12Z', gold) + circ(260, 184, 5, ground)
    s += line('M140 405 l45 -28 l-8 30 l40 -12', gold, 6) + line('M360 405 l-45 -28 l8 30 l-40 -12', gold, 6)
    s += star(72, 72, 20, 8, 8, gold) + star(428, 72, 20, 8, 8, gold) + star(250, 82, 28, 11, 8, cream, gold, 3)
    return card(500, H, ground, s, gold, over=circ(250, 440, 22, red, gold, 5))

JOBS = {
    'sola-busca': sola, 'wirth-1889': wirth, 'papus-1909': papus,
    'etteilla-i-1789': etteilla('#1d2740', '#141a2b', '#c9a35a', '#efe4c6', 'light'),
    'etteilla-ii-1890': etteilla('#e8dcb2', '#33432f', '#b5862f', '#f8efd0', 'sun'),
    'etteilla-iii-1865': etteilla('#7f9d93', '#22332e', '#d9b868', '#efe6cb', 'chaos'),
    'besancon-renault': besancon,
}

def main():
    from playwright.sync_api import sync_playwright
    from PIL import Image
    with sync_playwright() as p:
        exe = os.environ.get('CHROMIUM')
        browser = p.chromium.launch(**({'executable_path': exe} if exe else {}))
        page = browser.new_page(viewport={'width': 500, 'height': H})
        for did, fn in JOBS.items():
            svg = fn().replace('rx="118"', 'rx="20"').replace('rx="120"', 'rx="22"'); (ROOT / did / 'back-v9.svg').write_text(svg)
            page.set_content(f'<body style="margin:0">{svg}</body>')
            Image.open(io.BytesIO(page.screenshot())).convert('RGB').save(ROOT / did / 'back-v9.webp', 'WEBP', quality=92)
        browser.close()

if __name__ == '__main__':
    main()

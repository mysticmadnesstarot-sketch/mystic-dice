"""Original MMTC altar mats: square cloths that lie turned as a diamond, so every motif is drawn turned to stand upright.
Run: CHROMIUM=<path> python3 tools/mats/make_mats.py  ->  public/table/mats/<id>.svg, .webp and -thumb.webp"""
import math, os, pathlib
from playwright.sync_api import sync_playwright
from PIL import Image
OUT = pathlib.Path(__file__).resolve().parents[2] / 'public/table/mats'
N, C = 1024, 512

def p(a, r): return C + r * math.sin(a), C - r * math.cos(a)
def f(*v): return ' '.join(f'{x:.1f}' for x in v)
def circle(x, y, r, stroke='INK', w=3, fill='none', extra=''): return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{fill}" stroke="{stroke}" stroke-width="{w}" {extra}/>'
def path(d, stroke='INK', w=3, fill='none', extra=''): return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" {extra}/>'
def star(x, y, r, r2=None, n=8, fill='INK'):
    r2 = r2 or r * .3
    return path('M' + ' L'.join(f(x + (r if i % 2 == 0 else r2) * math.sin(i * math.pi / n), y - (r if i % 2 == 0 else r2) * math.cos(i * math.pi / n)) for i in range(2 * n)) + 'Z', w=0, fill=fill)
def leaf(x, y, a, l, w, fill='INK'):
    t = (x + l * math.sin(a), y - l * math.cos(a)); s = math.sin(a), -math.cos(a); q = -s[1], s[0]
    m = x + s[0] * l * .5, y + s[1] * l * .5
    return path(f'M{f(x, y)} Q{f(m[0] + q[0]*w, m[1] + q[1]*w)} {f(*t)} Q{f(m[0] - q[0]*w, m[1] - q[1]*w)} {f(x, y)} Z', w=0, fill=fill)
def phase(x, y, r, k):
    """k 0..7 from new round to waning crescent"""
    s = circle(x, y, r, w=3)
    if k == 4: return circle(x, y, r, w=3, fill='INK')
    if k == 0: return s
    right = k < 4; k2 = k if right else 8 - k
    e = r * abs(math.cos(k2 * math.pi / 4)); big = k2 > 2
    o = 1 if right else 0
    return s + path(f'M{f(x, y - r)} A{r} {r} 0 0 {o} {f(x, y + r)} A{max(e, .01):.1f} {r} 0 0 {(o if big else 1 - o)} {f(x, y - r)} Z', w=0, fill='INK')

CORNERS = [i * math.pi / 2 for i in range(4)]  # where the diamond's points fall once it is turned
def moon():
    s = circle(C, C, 330, w=2.5) + circle(C, C, 236, w=2.5) + circle(C, C, 226, w=1.2)
    for k in range(8): s += phase(*p(k * math.pi / 4, 283), 30, k)
    for k in range(8): s += star(*p(k * math.pi / 4 + math.pi / 8, 283), 9, 3, 4)
    s += path(f'M{f(C + 44, C - 92)} A104 104 0 1 0 {f(C + 44, C + 92)} A82 82 0 1 1 {f(C + 44, C - 92)} Z', w=3) + star(C + 34, C, 26, 8)
    for a in CORNERS:
        s += phase(*p(a, 520), 34, 2 if a in (0, math.pi) else 4) + star(*p(a, 420), 16, 5, 4) + star(*p(a - .12, 455), 8, 3, 4) + star(*p(a + .12, 455), 8, 3, 4)
    return s
def sun():
    s = circle(C, C, 96, w=3) + circle(C, C, 84, w=1.4)
    for k in range(24):
        a = k * math.pi / 12; r = 214 if k % 2 == 0 else 172
        if k % 2 == 0: s += path(f'M{f(*p(a - .1, 108))} L{f(*p(a, r))} L{f(*p(a + .1, 108))}', w=3)
        else: s += path(f'M{f(*p(a, 112))} Q{f(*p(a + .09, 134))} {f(*p(a, 152))} T{f(*p(a, r + 14))}', w=3)
    s += circle(C, C, 300, w=2.5) + circle(C, C, 340, w=2.5)
    for k in range(36): s += circle(*p(k * math.pi / 18, 320), 4.5, w=0, fill='INK')
    for a in CORNERS:
        x, y = p(a, 500); s += circle(x, y, 26, w=3)
        for j in range(12): t = j * math.pi / 6; s += path(f'M{f(x + 34*math.sin(t), y - 34*math.cos(t))} L{f(x + 52*math.sin(t), y - 52*math.cos(t))}', w=3)
    return s
def garden():
    s = circle(C, C, 292, w=3)
    for k in range(40):
        a = k * math.pi / 20
        s += leaf(*p(a, 292), a + 1.05, 56, 13) + leaf(*p(a + .08, 292), a + 2.1, 50, 12)
    for k in range(8):
        x, y = p(k * math.pi / 4, 292); s += circle(x, y, 25, w=0, fill='GROUND')
        for j in range(5): t = j * 2 * math.pi / 5 + k; s += circle(x + 12 * math.sin(t), y - 12 * math.cos(t), 10, w=2, fill='GROUND')
        s += circle(x, y, 5, w=0, fill='INK')
    s += circle(C, C, 196, w=1.4)
    for a in CORNERS:
        b = p(a, 420); t = p(a, 580); s += path(f'M{f(*b)} L{f(*t)}', w=3)
        for j in range(5):
            x, y = p(a, 436 + j * 30); s += leaf(x, y, a + .8, 46 - j * 5, 11) + leaf(x, y, a - .8, 46 - j * 5, 11)
        s += leaf(*t, a, 34, 10)
    return s
def wheel():
    s = ''.join(circle(C, C, r, w=w) for r, w in ((348, 3), (300, 1.6), (212, 3), (120, 1.6)))
    for k in range(72): a = k * math.pi / 36; s += path(f'M{f(*p(a, 348))} L{f(*p(a, 330 if k % 6 else 300))}', w=2.4 if k % 6 == 0 else 1.4)
    for k in range(12): a = k * math.pi / 6; s += path(f'M{f(*p(a, 300))} L{f(*p(a, 212))}', w=1.6)
    shapes = [[(0, -22), (-14, 4), (16, 20)], [(-22, -10), (0, 0), (20, -14), (4, 22)], [(-14, -20), (-12, 18), (12, 20), (14, -18)], [(-18, 12), (0, -4), (18, 14)]]
    for k in range(12):
        x, y = p((k + .5) * math.pi / 6, 256); pts = [(x + dx, y + dy) for dx, dy in shapes[k % 4]]
        s += path('M' + ' L'.join(f(*q) for q in pts), w=1.4) + ''.join(star(*q, 7, 2.5, 4) for q in pts)
    for k in range(6): a = k * math.pi / 6; s += path(f'M{f(*p(a, 212))} L{f(*p(a + math.pi, 212))}', w=1, extra='opacity=".45"')
    s += circle(C, C, 40, w=3, fill='GROUND') + star(C, C, 28, 9)
    for a in CORNERS: s += star(*p(a, 505), 46, 13) + circle(*p(a, 505), 62, w=1.6) + star(*p(a, 410), 10, 3, 4)
    return s
def linen():
    s = ''
    for k in range(4): a = k * math.pi / 2; s += path(f'M{f(C, C)} L{f(*p(a + math.pi/4, 46))} L{f(*p(a, 210))} L{f(*p(a - math.pi/4, 46))} Z', w=3) + path(f'M{f(C, C)} L{f(*p(a, 210))}', w=1.6)
    for k in range(4): a = k * math.pi / 2 + math.pi / 4; s += path(f'M{f(*p(a - .32, 58))} L{f(*p(a, 130))} L{f(*p(a + .32, 58))}', w=2)
    s += circle(C, C, 236, w=1.6)
    for a in CORNERS: s += star(*p(a, 520), 24, 7, 4) + path(f'M{f(*p(a, 440))} L{f(*p(a, 484))}', w=2)
    return s

MATS = {'moon': (moon, '#1c2547', '#d5daec'), 'sun': (sun, '#83391f', '#f3d59a'), 'garden': (garden, '#1f3d2d', '#e2e6c6'),
        'stars': (wheel, '#341b42', '#e8cf97'), 'linen': (linen, '#c9baa0', '#57432f')}
def svg(draw, ground, ink):
    body = draw().replace('INK', ink).replace('GROUND', ground)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{N}" height="{N}" viewBox="0 0 {N} {N}">
<defs><filter id="weave" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9 .035" numOctaves="2" seed="3" result="a"/><feTurbulence type="fractalNoise" baseFrequency=".035 .9" numOctaves="2" seed="8" result="b"/>
<feBlend in="a" in2="b" mode="multiply"/><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .9 0 0 0 -.12"/></filter></defs>
<rect x="6" y="6" width="{N-12}" height="{N-12}" rx="10" fill="{ground}"/>
<g transform="rotate(-45 {C} {C})">{body}</g>
<rect x="34" y="34" width="{N-68}" height="{N-68}" rx="5" fill="none" stroke="{ink}" stroke-width="3.5"/>
<rect x="46" y="46" width="{N-92}" height="{N-92}" rx="4" fill="none" stroke="{ink}" stroke-width="1.6"/>
<rect x="18" y="18" width="{N-36}" height="{N-36}" rx="7" fill="none" stroke="{ink}" stroke-width="2" stroke-dasharray="9 7" opacity=".6"/>
<rect x="6" y="6" width="{N-12}" height="{N-12}" rx="10" filter="url(#weave)" opacity=".5"/></svg>'''

def folded(im):
    """The mat folded in quarters, as it sits in the drawer: one quarter showing, the layers stacked under its two folds."""
    from PIL import ImageDraw, ImageEnhance, ImageFilter
    S, D, L = 400, 13, 4  # top face, depth of a layer, number of layers
    out = Image.new('RGBA', (S + 24, S + D * L + 16), (0, 0, 0, 0))
    face = im.crop((6, 6, 512, 512)).resize((S, S), Image.LANCZOS)
    flat = im.crop((60, 60, 200, 200)).resize((S, S), Image.LANCZOS)
    mask = Image.new('L', (S * 2, S * 2), 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, S * 2 - 1, S * 2 - 1), 44, fill=255); mask = mask.resize((S, S), Image.LANCZOS)
    for n in range(L, 0, -1):  # lower layers peek out below, each fold rounded and a little out of line
        dx = 8 + (3 if n % 2 else -2)
        layer = ImageEnhance.Brightness(Image.new('RGBA', (S, S), flat.getpixel((S // 2, S // 2)))).enhance(.62 + .1 * (n % 2))
        out.paste(layer, (dx, n * D), mask)
        edge = Image.new('RGBA', out.size, (0, 0, 0, 0)); d = ImageDraw.Draw(edge)
        d.line((dx + 16, n * D + S - 4, dx + S - 16, n * D + S - 4), fill=(255, 255, 255, 46), width=3); d.line((dx + 16, n * D + S - 11, dx + S - 16, n * D + S - 11), fill=(0, 0, 0, 80), width=3)
        out = Image.alpha_composite(out, edge)
    top = face.copy(); shade = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(shade)
    for i in range(34):  # the cloth rolls over at its two folded sides
        k = int(120 * (1 - i / 34) ** 2); d.line((S - 1 - i, 0, S - 1 - i, S), fill=(0, 0, 0, k)); d.line((0, S - 1 - i, S, S - 1 - i), fill=(0, 0, 0, k))
    d.line((S - 40, 8, S - 40, S - 40), fill=(255, 255, 255, 30), width=4); d.line((8, S - 40, S - 40, S - 40), fill=(255, 255, 255, 30), width=4)
    top = Image.alpha_composite(top.convert('RGBA'), shade.filter(ImageFilter.GaussianBlur(2)))
    under = Image.new('RGBA', (S, S), flat.getpixel((S // 2, S // 2))); under.alpha_composite(top)
    out.paste(under, (8, 0), mask)
    return out.resize((out.width * 5 // 8, out.height * 5 // 8), Image.LANCZOS)

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch(**({'executable_path': os.environ['CHROMIUM']} if os.environ.get('CHROMIUM') else {}))
        pg = b.new_page(viewport={'width': N, 'height': N})
        for k, (draw, ground, ink) in MATS.items():
            s = svg(draw, ground, ink); (OUT / f'{k}.svg').write_text(s)
            pg.set_content(f'<body style="margin:0;background:transparent">{s}</body>'); pg.screenshot(path='/tmp/mat.png', omit_background=True)
            im = Image.open('/tmp/mat.png').convert('RGBA'); im.save(OUT / f'{k}.webp', 'WEBP', quality=86)
            folded(im).save(OUT / f'{k}-folded.webp', 'WEBP', quality=88)
        b.close()

"""Original MMTC altar mats: square cloths that lie turned as a diamond, so every motif is drawn turned to stand upright.
Run: CHROMIUM=<path> python3 tools/mats/make_mats.py  ->  public/table/mats/<id>.svg, .webp and -thumb.webp"""
import math, os, pathlib, sys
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

def folded(im, ground):
    """The mat folded corner to corner like a cloth napkin, as it lies in the drawer: the fold along the bottom, soft
    creases, and the under layer slipping out along one side. The art stands the way it does on the table."""
    import numpy as np
    from PIL import ImageFilter
    W, H, K = 1120, 640, 2  # drawn large, saved at half
    turned = im.rotate(-45, resample=Image.BICUBIC, expand=True); T = turned.width
    src = np.asarray(turned.convert('RGB'), float); ground = np.array(ground, float)
    Y, X = np.mgrid[0:H, 0:W].astype(float)
    ax, ay, by, half = 560., 46., 566., 512.  # apex, fold line, half the width of the fold
    seg = lambda x0, y0, x1, y1, w, a: a * np.exp(-((((X - x0) * (y1 - y0) - (Y - y0) * (x1 - x0)) / np.hypot(x1 - x0, y1 - y0)) / w) ** 2)
    def layer(dx, dy, turn, seed):
        t = np.radians(turn)
        x, y = X - ax - dx, Y - by - dy
        x, y = x * np.cos(t) + y * np.sin(t), -x * np.sin(t) + y * np.cos(t)
        y = y - 9 * np.cos(x / half * 1.4) + 3 * np.sin(x / 90 + seed)                 # the fold sags a little in the middle
        u = np.abs(x) + 4 * np.sin(y / 58 + seed * 2) + 2.5 * np.sin(y / 23 + seed)      # and the sides are never quite straight
        up = -y / (by - ay)                                                        # 0 at the fold, 1 at the point
        side = ((1 - up) * half - u) * (by - ay) / np.hypot(half, by - ay)
        soft = 16.  # corners of cloth are round
        d = -np.logaddexp(-side / soft, -(up * (by - ay)) / soft) * soft
        cover = np.clip(d + .5, 0, 1)
        return x, y, up, side, d, cover
    def light(d, side, up, seed, creases):
        h = 13 * (1 - np.exp(-np.clip(up * (by - ay), 0, None) / 15)) + 5 * (1 - np.exp(-np.clip(side, 0, None) / 7))
        for c in creases: h = h + seg(*c)
        n = np.random.default_rng(seed).normal(0, 1, (H // 40 + 2, W // 40 + 2))
        soft = np.asarray(Image.fromarray(n.astype('float32')).resize((W, H), Image.BICUBIC), float)
        h = h + soft * 2.4
        gy, gx = np.gradient(h); return np.clip(1 + .62 * (gy * .9 + gx * .5) - .10 * np.exp(-np.clip(up * (by - ay), 0, None) / 26), .34, 1.32)
    out = np.zeros((H, W, 3)); alpha = np.zeros((H, W))
    def put(rgb, cover, d, shadow):
        nonlocal out, alpha
        if shadow is not None: out *= (1 - .55 * shadow * alpha)[..., None]
        out = out * (1 - cover[..., None]) + rgb * cover[..., None]; alpha = alpha + cover * (1 - alpha)
    blur = lambda a, r, dx=0, dy=0: np.roll(np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)), float) / 255, (dy, dx), (0, 1))
    thread = np.sin(X * 1.9 + Y * .5) * np.sin(Y * 1.9 - X * .5) * 3.5
    # what lies under: the thick roll of the fold, then the back half of the cloth, seen from its paler wrong side
    back = ground * .72 + np.array([150., 140, 128]) * .28
    for dx, dy, turn, seed, tone in ((6, 19, .3, 5, .62), (-3, 10, -.2, 7, .84), (17, -3, 2.1, 3, 1.)):
        x, y, up, side, d, cover = layer(dx, dy, turn, seed)
        hem = np.exp(-((side - 17) / 2.2) ** 2) * .28 + np.exp(-((side - 9) / 9) ** 2) * .06
        rgb = (back if seed == 3 else ground)[None, None] * (tone * (light(d, side, up, seed, ()) if seed == 3 else np.clip(1.02 + .03 * (up * (by - ay) + 6), .72, 1.1)) * (1 - hem))[..., None] + thread[..., None]
        put(rgb, cover, d, blur(cover, 7, 2, 4) if seed != 5 else None)
    x, y, up, side, d, cover = layer(0, 0, 0, 1)
    m = (T / 2 - 10) / half  # the upper half of the turned mat, point to point
    mx = np.clip(T / 2 + x * m, 0, T - 1.01); my = np.clip(T / 2 + y * (T / 2 - 10) / (by - ay), 0, T - 1.01)
    x0, y0 = mx.astype(int), my.astype(int); fx, fy = (mx - x0)[..., None], (my - y0)[..., None]
    rgb = (src[y0, x0] * (1 - fx) + src[y0, x0 + 1] * fx) * (1 - fy) + (src[y0 + 1, x0] * (1 - fx) + src[y0 + 1, x0 + 1] * fx) * fy
    outside = np.clip(1 - side / 6, 0, 1)[..., None]; rgb = rgb * (1 - outside) + ground * outside
    creases = [(ax, ay, ax - 24, by, 20, 7), (ax - half, by, ax + 40, by - 250, 26, 6), (ax + half, by, ax - 90, by - 170, 24, 5), (ax + 150, by, ax + 60, ay + 60, 30, -5), (ax - 210, by, ax - 60, ay + 90, 34, -4)]
    rgb = rgb * light(d, side, up, 1, creases)[..., None] + thread[..., None]
    put(rgb, cover, d, blur(cover, 9, 3, 5))
    a = np.dstack([np.clip(out / np.maximum(alpha, 1e-3)[..., None], 0, 255), alpha * 255]).astype('uint8')
    im2 = Image.fromarray(a, 'RGBA'); im2 = im2.crop(im2.getbbox())
    return im2.resize((im2.width // K, im2.height // K), Image.LANCZOS)

ART = pathlib.Path(__file__).parent / 'art'  # the mats in the app; the drawing scripts are in concepts/
GROUNDS = {'circle': (46, 24, 34), 'sunmoon': (222, 209, 180), 'deep': (132, 178, 174), 'palm': (126, 44, 30), 'sky': (34, 50, 96),
           'astrology': (70, 57, 138), 'greenwitch': (45, 96, 80), 'elements': (45, 93, 115), 'crow': (66, 72, 132),
           'flame': (93, 55, 135), 'water': (34, 97, 106), 'wind': (51, 74, 154), 'root': (48, 96, 72)}

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch(**({'executable_path': os.environ['CHROMIUM']} if os.environ.get('CHROMIUM') else {}))
        pg = b.new_page(viewport={'width': 2048, 'height': 2048})
        for k in (sys.argv[1:] or GROUNDS):
            pg.set_content(f'<body style="margin:0;background:transparent">{(ART / f"{k}.svg").read_text()}</body>'); pg.screenshot(path='/tmp/mat.png', omit_background=True)
            im = Image.open('/tmp/mat.png').convert('RGBA').resize((1200, 1200), Image.LANCZOS); im.save(OUT / f'{k}.webp', 'WEBP', quality=74, method=6)
            folded(im, GROUNDS[k]).save(OUT / f'{k}-folded.webp', 'WEBP', quality=88)
        b.close()

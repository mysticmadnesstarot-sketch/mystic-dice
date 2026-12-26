"""The Koson's Creatures card back (original MMTC design): the weeping blossoms of card 25, no animals.
The same spray hangs from the top right and, turned half way round, rises from the bottom left."""
import io, math, pathlib, random
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
W, H, cx, cy = 360, 690, 180, 345
PAPER, WARM, BARK, TWIG, PINK, DEEP, PALE, LEAF, GOLD = '#f4d9a8', '#e9bd83', '#2e2624', '#5a463a', '#e47f97', '#b9486a', '#f9c4cd', '#6f7560', '#a8813f'
def blossom(x, y, r, turn, open_=True):
    if not open_:  # bud
        return (f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{PINK}"/><path d="M{x-r:.1f},{y:.1f} q{r},{-r*1.8} {r*2},0" fill="{DEEP}" transform="rotate({turn:.0f} {x:.1f} {y:.1f})"/>')
    s = ''
    for k in range(5):
        a = math.radians(turn + k * 72)
        px, py = x + math.cos(a) * r * .56, y + math.sin(a) * r * .56
        s += f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{r*.56:.1f}" fill="{PINK if k % 2 else PALE}" stroke="{DEEP}" stroke-width=".7"/>'
    s += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r*.5:.1f}" fill="{PINK}"/>'
    for k in range(7):
        a = math.radians(turn + k * 51)
        ex, ey = x + math.cos(a) * r * .5, y + math.sin(a) * r * .5
        s += f'<path d="M{x:.1f},{y:.1f} L{ex:.1f},{ey:.1f}" stroke="{DEEP}" stroke-width=".7"/><circle cx="{ex:.1f}" cy="{ey:.1f}" r="1" fill="#fff3c4"/>'
    return s
def leaf(x, y, a, n):
    return (f'<g transform="translate({x:.1f} {y:.1f}) rotate({a:.0f})"><path d="M0,0 C{n*.3},{-n*.42} {n*.8},{-n*.34} {n},0 C{n*.8},{n*.34} {n*.3},{n*.42} 0,0Z" fill="{LEAF}"/>'
            f'<path d="M1,0 L{n*.85:.1f},0" stroke="{PAPER}" stroke-width=".6" opacity=".7"/></g>')
def bez(p, t):
    u = 1 - t
    return tuple(u**3 * p[0][i] + 3*u*u*t * p[1][i] + 3*u*t*t * p[2][i] + t**3 * p[3][i] for i in (0, 1))
def path(p, w, c):
    return f'<path d="M{p[0][0]},{p[0][1]} C{p[1][0]},{p[1][1]} {p[2][0]},{p[2][1]} {p[3][0]},{p[3][1]}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round"/>'
def spray():
    random.seed(25)
    s = path([(372, 66), (318, 92), (290, 34), (222, 50)], 11, BARK) + path([(222, 50), (176, 60), (150, 24), (96, 36)], 6, BARK)
    s += path([(330, 72), (326, 120), (298, 128), (296, 160)], 5, BARK) + path([(150, 40), (128, 62), (96, 56), (68, 84)], 3, BARK)
    strands = [[(318, 80), (330, 190), (292, 300), (318, 468)], [(270, 52), (290, 150), (236, 220), (252, 356)],
               [(208, 52), (214, 110), (176, 150), (186, 238)], [(68, 84), (48, 120), (62, 156), (44, 204)],
               [(297, 150), (262, 210), (286, 240), (268, 284)]]
    for i, st in enumerate(strands):
        s += path(st, 1.7, TWIG)
        for k in range(1, 15):
            t = k / 14.5
            x, y = bez(st, t)
            side = 1 if k % 2 else -1
            if k % 3 == 0:
                s += leaf(x, y, 90 + side * random.uniform(35, 70), random.uniform(13, 19))
            if t > .62 or k % 3 == 1:  # buds thinning toward the tip
                bx, by = x + side * random.uniform(4, 9), y + random.uniform(-3, 6)
                s += f'<path d="M{x:.1f},{y:.1f} L{bx:.1f},{by:.1f}" stroke="{TWIG}" stroke-width=".9"/>'
                s += blossom(bx, by, random.uniform(2.6, 4.4), random.uniform(-40, 40), False)
        x, y = bez(st, 1)
        s += blossom(x, y + 3, 5, 10, False)
    clusters = [(336, 62, 3), (284, 56, 4), (226, 46, 3), (162, 42, 3), (102, 36, 2), (68, 84, 2), (296, 160, 4), (318, 116, 2),
                (322, 196, 3), (252, 118, 3), (196, 124, 2), (312, 300, 2), (246, 250, 2), (44, 206, 1)]
    for x, y, n in clusters:
        for _ in range(n + 1):
            s += leaf(x, y, random.uniform(0, 360), random.uniform(14, 22))
        for k in range(n):
            a = k * 2.4 + x
            s += blossom(x + math.cos(a) * 13 * (k > 0), y + math.sin(a) * 11 * (k > 0), random.uniform(9, 14), random.uniform(0, 72))
    return s
def petals():
    random.seed(8); s = ''
    for x, y in ((70, 300), (118, 392), (150, 214), (96, 452), (132, 300), (210, 326), (56, 372)):
        for px, py in ((x, y), (W - x, H - y)):
            a = random.uniform(0, 360)
            s += f'<ellipse cx="{px}" cy="{py}" rx="5.5" ry="3.6" fill="{PINK}" opacity=".85" transform="rotate({a:.0f} {px} {py})"/>'
    return s
s = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">'
     f'<defs><radialGradient id="sky" cx="50%" cy="50%" r="68%"><stop offset="0" stop-color="{PAPER}"/><stop offset="1" stop-color="{WARM}"/></radialGradient></defs>'
     f'<rect width="{W}" height="{H}" fill="url(#sky)"/>')
s += petals() + spray() + f'<g transform="rotate(180 {cx} {cy})">{spray()}</g>'
s += (f'<rect x="6" y="6" width="{W-12}" height="{H-12}" fill="none" stroke="{BARK}" stroke-width="12"/>'
      f'<rect x="16" y="16" width="{W-32}" height="{H-32}" fill="none" stroke="{GOLD}" stroke-width="1.4"/></svg>')
D = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks/koson-animals'
(D / 'back-v4.svg').write_text(s)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome'); g = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=2)
    g.set_content('<body style="margin:0">' + s); png = g.screenshot(); b.close()
a = np.array(Image.open(io.BytesIO(png)).convert('RGB')).astype(np.float32)
a += np.random.default_rng(7).normal(0, 3, a.shape[:2])[..., None]
Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(D / 'back-v4.webp', 'WEBP', quality=88)

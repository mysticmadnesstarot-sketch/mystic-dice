"""Aesop's Fables back: Milo Winter's own fox (1919, public domain; cut from plate 05) under a drawn grapevine.
Half is composed and the same half turned 180°, so a reversed card can't be told from the back.
    python3 tools/decks/make_aesop_back.py
"""
import base64, io, math, os, pathlib, random
from PIL import Image, ImageChops, ImageEnhance, ImageFilter

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parents[1] / 'public/cards/decks/aesop-fables/back-winter-v1.webp'
W, H = 720, 1000
INK, CREAM, GROUND, RUST, OCHRE, OLIVE, PLUM = '#231a17', '#eadfc4', '#1f3a44', '#a4532f', '#c9953f', '#7d8448', '#6d3a62'
rng = random.Random(7)


def leaf(x, y, r, turn, fill):
    """A five-lobed grape leaf with its veins."""
    lobes = [(0, 1.0), (33, .55), (68, .92), (105, .52), (142, .7), (180, .16), (218, .7), (255, .52), (292, .92), (327, .55)]
    pts = [(math.sin(math.radians(a)) * r * k, -math.cos(math.radians(a)) * r * k) for a, k in lobes]
    d = f'M{pts[0][0]:.1f} {pts[0][1]:.1f}'
    for i in range(len(pts)):
        (ax, ay), (bx, by) = pts[i], pts[(i + 1) % len(pts)]
        d += f' Q{(ax + bx) * .58:.1f} {(ay + by) * .58:.1f} {bx:.1f} {by:.1f}'
    veins = ''.join(f'<path d="M0 {r * .12:.1f} Q{px * .3:.1f} {py * .5:.1f} {px * .78:.1f} {py * .78:.1f}"/>' for px, py in (pts[0], pts[2], pts[8], pts[4], pts[6]))
    return (f'<g transform="translate({x} {y}) rotate({turn})"><path d="{d}Z" fill="{fill}" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>'
            f'<g fill="none" stroke="{INK}" stroke-width="1.3" opacity=".7">{veins}</g></g>')


def grapes(x, y, r, rows=(3, 4, 3, 2, 1)):
    s = f'<path d="M{x} {y - r * 2.6} q4 {r} 0 {r * 2}" fill="none" stroke="{INK}" stroke-width="3"/>'
    for j, n in enumerate(rows):
        for i in range(n):
            gx = x + (i - (n - 1) / 2) * r * 1.65 + rng.uniform(-2, 2)
            gy = y + j * r * 1.45 + rng.uniform(-2, 2)
            s += (f'<circle cx="{gx:.1f}" cy="{gy:.1f}" r="{r}" fill="{PLUM}" stroke="{INK}" stroke-width="2.2"/>'
                  f'<path d="M{gx - r * .55:.1f} {gy - r * .1:.1f} q{r * .1} {-r * .5} {r * .55} {-r * .55}" fill="none" stroke="#c9a3c0" stroke-width="2.2" stroke-linecap="round"/>')
    return s


def curl(x, y, d, turn):
    return f'<path transform="translate({x} {y}) rotate({turn}) scale({d} 1)" d="M0 0 C18 -4 34 8 30 22 C26 34 10 30 14 20 C16 15 23 17 22 22" fill="none" stroke="{OLIVE}" stroke-width="2.6" stroke-linecap="round"/>'


def half():
    fox = Image.open(HERE / 'backs/aesop-fox.png').convert('RGBA')
    fox = fox.resize((fox.width * 2, fox.height * 2), Image.LANCZOS)
    alpha = fox.getchannel('A')
    fox = ImageEnhance.Color(ImageEnhance.Contrast(fox.convert('RGB')).enhance(1.18)).enhance(1.25).convert('RGBA')
    fox.putalpha(alpha)
    # an inked edge, as a block print would have, so the fox stands off the dark ground
    ink = Image.new('RGBA', fox.size, INK)
    ink.putalpha(alpha.filter(ImageFilter.MaxFilter(7)))
    ink.alpha_composite(fox)
    fox = ink
    fw = 446
    fh = round(fox.height * fw / fox.width)
    buf = io.BytesIO(); fox.save(buf, 'PNG')
    uri = 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()
    s = ''
    # the low rise the fox walks on, and its grass tufts
    s += f'<path d="M0 912 C150 868 300 906 430 890 C560 874 650 884 720 866 V1000 H0Z" fill="#2f5560" stroke="{OCHRE}" stroke-width="3"/>'
    for gx in (62, 118, 190, 262, 352, 452, 532, 610, 668):
        gy = 902 + rng.uniform(-8, 22)
        s += ''.join(f'<path d="M{gx} {gy:.0f} q{k * 3} -14 {k * 9} {-24 + abs(k) * 4}" fill="none" stroke="{OLIVE}" stroke-width="2.8" stroke-linecap="round"/>' for k in (-2, -1, 0, 1, 2))
    s += f'<image href="{uri}" x="104" y="{912 - fh}" width="{fw}" height="{fh}"/>'
    # a trunk climbing the side, as in Winter's plate, carrying the vine across the middle
    s += (f'<path d="M30 1000 C66 880 34 790 58 700 C76 630 40 570 70 520 C86 494 110 488 140 492 L140 508 C112 506 100 520 96 540 C82 600 112 650 96 724 C78 810 112 890 92 1000Z" fill="#8a7663" stroke="{INK}" stroke-width="3"/>'
          + ''.join(f'<path d="M{x} {y} q14 6 26 -2" fill="none" stroke="{INK}" stroke-width="1.8" opacity=".75"/>' for x, y in ((46, 948), (62, 900), (50, 838), (66, 770), (56, 706), (62, 640), (58, 590), (72, 546))))
    return s


def vine():
    """The vine and what hangs on it, laid over both halves unclipped so nothing is cut at the middle."""
    s = ''
    vine = 'M74 520 C170 440 262 560 360 500 C458 440 550 560 646 480'
    s += f'<path d="{vine}" fill="none" stroke="{INK}" stroke-width="15" stroke-linecap="round"/><path d="{vine}" fill="none" stroke="#8a6448" stroke-width="9" stroke-linecap="round"/>'
    s += curl(208, 512, 1, 40) + curl(470, 512, -1, -30) + curl(624, 500, 1, 20) + curl(92, 600, 1, -20)
    s += grapes(598, 526, 12.5) + grapes(262, 552, 11, (3, 2, 3, 2, 1))
    for x, y, r, t, c in ((138, 478, 46, -28, OCHRE), (214, 522, 38, 150, OLIVE), (470, 498, 44, 196, OLIVE),
                          (620, 512, 42, 112, RUST), (660, 456, 30, 52, OCHRE), (84, 574, 32, -100, OLIVE), (106, 690, 27, 96, RUST), (64, 780, 30, -80, OCHRE)):
        s += leaf(x, y, r, t, c)
    return s


def svg():
    h, v = half(), vine()
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">'
            f'<rect width="{W}" height="{H}" fill="{CREAM}"/><rect x="26" y="26" width="{W - 52}" height="{H - 52}" fill="{GROUND}"/><clipPath id="top"><rect x="26" y="500" width="{W - 52}" height="474"/></clipPath>'
            # the ground, trunk and fox are clipped at the middle; the vine goes over the join whole
            f'<g clip-path="url(#top)"><g id="h">{h}</g></g><g transform="rotate(180 360 500)"><g clip-path="url(#top)"><use href="#h"/></g></g>'
            f'<g id="v">{v}</g><use href="#v" transform="rotate(180 360 500)"/>'
            f'<g id="mid">{leaf(360, 500, 40, 45, OCHRE)}{leaf(360, 500, 40, 225, OCHRE)}</g>'
            f'<g fill="none"><rect x="13" y="13" width="{W - 26}" height="{H - 26}" rx="26" stroke="{CREAM}" stroke-width="26"/>'
            f'<rect x="33" y="33" width="{W - 66}" height="{H - 66}" rx="14" stroke="{INK}" stroke-width="4"/>'
            f'<rect x="42" y="42" width="{W - 84}" height="{H - 84}" rx="9" stroke="{OCHRE}" stroke-width="2.5"/></g></svg>')


def main():
    from playwright.sync_api import sync_playwright
    art = svg()
    with sync_playwright() as p:
        kw = {'executable_path': os.environ['CHROMIUM']} if os.environ.get('CHROMIUM') else {}
        browser = p.chromium.launch(**kw)
        page = browser.new_page(viewport={'width': W, 'height': H})
        page.set_content(f'<body style="margin:0">{art}</body>')
        page.wait_for_timeout(300)
        shot = page.screenshot()
        browser.close()
    im = Image.open(io.BytesIO(shot)).convert('RGB')
    # block-print wear: fine paper grain and a few thin patches, turned with the card so both ends match
    noise = random.Random(3)
    g = Image.frombytes('L', (W, H), bytes(noise.randrange(256) for _ in range(W * H))).filter(ImageFilter.GaussianBlur(.6))
    g = ImageChops.add(g, g.rotate(180), scale=2)
    im = Image.blend(im, ImageChops.overlay(im, Image.merge('RGB', (g, g, g))), .24)
    im.save(OUT, 'WEBP', quality=90)


if __name__ == '__main__':
    main()

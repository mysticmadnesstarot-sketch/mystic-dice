"""The Koson's Creatures card back (original MMTC design): two carp circling on a wave pattern."""
import io, math, pathlib
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
W, H, cx, cy = 360, 690, 180, 345
INK, LINE, CREAM, RED, GOLD = '#1c2a44', '#56739c', '#f2ead8', '#cf4a2c', '#c9a664'
def waves():  # seigaiha, drawn over the upper half; the lower half is this turned round
    s = ''
    R = 30
    for row in range(0, 28):
        y = row * R / 2
        for col in range(-1, 8):
            x = col * R * 2 + (R if row % 2 else 0)
            for k, r in enumerate((R, R * .72, R * .46, R * .2)):
                s += f'<circle cx="{x}" cy="{y}" r="{r}" fill="{INK}" stroke="{LINE}" stroke-width="{1.5 if k == 0 else 1}"/>'
    return s
def carp(body, patch):
    # swims clockwise round the middle, head to the right at the top
    def pt(a, r): return f'{cx + r * math.sin(math.radians(a)):.1f},{cy - r * math.cos(math.radians(a)):.1f}'
    N = 40
    width = lambda t: 30 * math.sin(math.pi * min(1, t * .8 + .2)) ** .9 * (1 - .55 * t ** 3)  # t: head to tail
    spine = [(62 - 190 * (i / N), 88) for i in range(N + 1)]
    outer = [pt(a, r + width(i / N)) for i, (a, r) in enumerate(spine)]
    inner = [pt(a, r - width(i / N)) for i, (a, r) in enumerate(spine)]
    outline = f'M{outer[0]} L' + ' L'.join(outer[1:]) + ' L' + ' L'.join(inner[::-1]) + f' Q{pt(75, 88)} {outer[0]}Z'
    a_end = spine[-1][0]
    s = (f'<path d="M{pt(a_end+4, 92)} C{pt(a_end-16, 126)} {pt(a_end-32, 134)} {pt(a_end-46, 122)} C{pt(a_end-28, 108)} {pt(a_end-22, 96)} {pt(a_end-24, 88)} '
         f'C{pt(a_end-30, 76)} {pt(a_end-40, 66)} {pt(a_end-50, 62)} C{pt(a_end-28, 52)} {pt(a_end-10, 66)} {pt(a_end+4, 84)}Z" fill="{patch}" stroke="{CREAM}" stroke-width="1.6"/>')
    for t, out in ((.22, 1), (.22, -1), (.62, 1)):
        a = 62 - 190 * t; base = 88 + out * (width(t) - 4)
        s += f'<path d="M{pt(a, base)} Q{pt(a-6, base+out*34)} {pt(a-30, base+out*30)} Q{pt(a-20, base+out*10)} {pt(a-18, base)}Z" fill="{patch}" stroke="{CREAM}" stroke-width="1.4"/>'
    s += f'<path d="{outline}" fill="{body}" stroke="{CREAM}" stroke-width="2"/>'
    for a, r, rad in ((30, 90, 17), (-28, 80, 14), (-70, 92, 11)):
        x, y = pt(a, r).split(','); s += f'<circle cx="{x}" cy="{y}" r="{rad}" fill="{patch}"/>'
    for i in range(10, N - 6, 4):  # scales
        a = spine[i][0]
        for dr in (-13, 0, 13):
            if abs(dr) < width(i / N) - 8:
                s += f'<path d="M{pt(a+3, 88+dr-7)} Q{pt(a-6, 88+dr)} {pt(a+3, 88+dr+7)}" fill="none" stroke="{INK}" stroke-width="1" opacity=".45"/>'
    for r in (73, 103):
        x, y = pt(51, r).split(','); s += f'<circle cx="{x}" cy="{y}" r="5" fill="{CREAM}" stroke="{INK}" stroke-width="1.2"/><circle cx="{x}" cy="{y}" r="2.4" fill="{INK}"/>'
    for r, k in ((70, -1), (106, 1)):
        s += f'<path d="M{pt(64, 88+k*9)} Q{pt(78, r+k*8)} {pt(76, r+k*24)}" fill="none" stroke="{CREAM}" stroke-width="1.5"/>'
    return s
def blossom(x, y, r):
    s = f'<g transform="translate({x},{y})">'
    for i in range(5):
        s += f'<path transform="rotate({i*72})" d="M0,0 C{-r*.8},{-r*.45} {-r*.55},{-r*1.15} {-r*.14},{-r} L0,{-r*.82} L{r*.14},{-r} C{r*.55},{-r*1.15} {r*.8},{-r*.45} 0,0Z" fill="{CREAM}"/>'
    return s + f'<circle r="{r*.22}" fill="{RED}"/></g>'
s = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">'
     f'<defs><clipPath id="top"><rect width="{W}" height="{cy}"/></clipPath></defs><rect width="{W}" height="{H}" fill="{INK}"/>'
     f'<g clip-path="url(#top)">{waves()}</g><g transform="rotate(180 {cx} {cy})"><g clip-path="url(#top)">{waves()}</g></g>'
     f'<circle cx="{cx}" cy="{cy}" r="142" fill="{INK}" stroke="{GOLD}" stroke-width="3"/><circle cx="{cx}" cy="{cy}" r="134" fill="none" stroke="{GOLD}" stroke-width="1"/>'
     f'<circle cx="{cx}" cy="{cy}" r="40" fill="{GOLD}" opacity=".92"/>')
s += carp(CREAM, RED) + f'<g transform="rotate(180 {cx} {cy})">{carp(RED, CREAM)}</g>'
# the first head goes back over the second tail, so the pair interlock the same way at both ends
s += f'<clipPath id="head"><rect x="{cx+20}" y="{cy-110}" width="110" height="112"/></clipPath><g clip-path="url(#head)">{carp(CREAM, RED)}</g>'
for x, y, r in ((62, 92, 24), (104, 128, 13), (298, 96, 16)):
    s += blossom(x, y, r) + blossom(W - x, H - y, r)
s += f'<rect x="12" y="12" width="{W-24}" height="{H-24}" fill="none" stroke="{CREAM}" stroke-width="2.5"/><rect x="19" y="19" width="{W-38}" height="{H-38}" fill="none" stroke="{GOLD}" stroke-width="1"/></svg>'
D = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks/koson-animals'
(D / 'back-v2.svg').write_text(s)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome'); g = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=2)
    g.set_content('<body style="margin:0">' + s); png = g.screenshot(); b.close()
a = np.array(Image.open(io.BytesIO(png)).convert('RGB')).astype(np.float32)
a += np.random.default_rng(7).normal(0, 3, a.shape[:2])[..., None]
Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(D / 'back-v2.webp', 'WEBP', quality=88)

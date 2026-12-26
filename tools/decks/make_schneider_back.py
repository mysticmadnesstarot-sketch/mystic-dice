"""The Sascha Schneider card back (original MMTC design). Run from anywhere."""
import io, math, pathlib
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
W, H, cx, cy = 500, 800, 250, 400
GOLD, PALE, DIM, INK = '#d3ae68', '#f1e2b6', '#8d7442', '#0b1719'
def feather(x, y, ang, length, width, fill):
    return (f'<g transform="translate({x:.1f},{y:.1f}) rotate({ang:.1f})"><path d="M0,0 C{length*.25},{-width} {length*.8},{-width*.8} {length},0 '
            f'C{length*.8},{width*.55} {length*.25},{width*.6} 0,0Z" fill="{fill}" stroke="{GOLD}" stroke-width="1.3"/>'
            f'<path d="M{length*.08},0 L{length*.9},0" stroke="{GOLD}" stroke-width=".7" opacity=".7"/></g>')
def wing():  # the right wing of the upper pair; mirrored for the left
    s = ''
    for i in range(13):  # long flight feathers
        t = i / 12
        s += feather(cx + 34 + 128 * t, cy - 112 - 112 * math.sin(t * 1.9) * .8, 96 - 78 * t, 92 + 62 * math.sin(t * 2.6), 15, '#143035')
    for i in range(11):
        t = i / 10
        s += feather(cx + 28 + 122 * t, cy - 120 - 112 * math.sin(t * 1.9) * .8, 92 - 74 * t, 58 + 30 * math.sin(t * 2.6), 12, '#1d4247')
    for i in range(10):
        t = i / 9
        s += feather(cx + 22 + 112 * t, cy - 126 - 112 * math.sin(t * 1.9) * .8, 86 - 66 * t, 32 + 12 * math.sin(t * 2.6), 9, '#2a585c')
    bone = f'M{cx+14},{cy-112} C{cx+50},{cy-190} {cx+110},{cy-250} {cx+182},{cy-224}'
    return s + f'<path d="{bone}" fill="none" stroke="{GOLD}" stroke-width="7" stroke-linecap="round"/><path d="{bone}" fill="none" stroke="{INK}" stroke-width="1.5"/>'
s = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">'
     f'<defs><radialGradient id="bg" cx="50%" cy="50%" r="65%"><stop offset="0" stop-color="#2f5a5c"/><stop offset=".5" stop-color="#152e32"/><stop offset="1" stop-color="{INK}"/></radialGradient>'
     f'<radialGradient id="glow"><stop offset="0" stop-color="#fff4cf" stop-opacity=".95"/><stop offset=".35" stop-color="#e9c77d" stop-opacity=".55"/><stop offset="1" stop-color="#e9c77d" stop-opacity="0"/></radialGradient>'
     f'<clipPath id="in"><rect x="30" y="30" width="440" height="740"/></clipPath></defs>'
     f'<rect width="{W}" height="{H}" fill="{INK}"/><rect x="14" y="14" width="472" height="772" fill="url(#bg)" stroke="{GOLD}" stroke-width="3"/>'
     f'<rect x="30" y="30" width="440" height="740" fill="none" stroke="{GOLD}" stroke-width="1.2"/><g clip-path="url(#in)">')
for i in range(96):
    a = math.radians(i * 3.75)
    r0, r1 = 80, 430 if i % 4 == 0 else (300 if i % 2 == 0 else 210)
    s += f'<line x1="{cx+r0*math.sin(a):.1f}" y1="{cy-r0*math.cos(a):.1f}" x2="{cx+r1*math.sin(a):.1f}" y2="{cy-r1*math.cos(a):.1f}" stroke="{GOLD}" stroke-width="{1.4 if i%4==0 else .7}" opacity="{.42 if i%4==0 else .25}"/>'
s += f'</g><circle cx="{cx}" cy="{cy}" r="190" fill="url(#glow)"/>'
half = wing() + f'<g transform="translate({2*cx},0) scale(-1,1)">{wing()}</g>'
half = f'<g transform="translate({cx},{cy}) scale(.79) translate({-cx},{-cy})">{half}</g>'
s += half + f'<g transform="rotate(180 {cx} {cy})">{half}</g>'
# laurel ring round a star
s += f'<circle cx="{cx}" cy="{cy}" r="82" fill="{INK}" stroke="{GOLD}" stroke-width="3"/><circle cx="{cx}" cy="{cy}" r="56" fill="none" stroke="{DIM}" stroke-width="1.2"/>'
for i in range(32):
    a = i * 11.25
    for off, rad in ((-30, 61), (30, 76)):
        t = math.radians(a + (0 if off < 0 else 5.6))
        x, y = cx + rad * math.sin(t), cy - rad * math.cos(t)
        s += feather(x, y, math.degrees(t) + off, 15, 6, '#3d6a50' if off < 0 else '#2f5540')
for n, r1, r0, col in ((8, 52, 14, GOLD), (8, 34, 11, PALE)):
    off = 0 if col == GOLD else 22.5
    pts = []
    for i in range(n * 2):
        t = math.radians(i * 180 / n + off); r = r1 if i % 2 == 0 else r0
        pts.append(f'{cx+r*math.sin(t):.1f},{cy-r*math.cos(t):.1f}')
    s += f'<polygon points="{" ".join(pts)}" fill="{col}" stroke="{INK}" stroke-width="1"/>'
s += f'<circle cx="{cx}" cy="{cy}" r="10" fill="{INK}" stroke="{PALE}" stroke-width="2.5"/>'
# small flames top and bottom, and square-spiral corners after the painted frames of 1900
flame = f'<g transform="translate({cx},98)"><path d="M0,-44 C24,-16 20,6 0,18 C-20,6 -24,-16 0,-44Z" fill="{GOLD}"/><path d="M0,-22 C11,-8 9,5 0,11 C-9,5 -11,-8 0,-22Z" fill="{PALE}"/><path d="M-34,24 Q0,44 34,24" fill="none" stroke="{GOLD}" stroke-width="4"/></g>'
s += flame + f'<g transform="rotate(180 {cx} {cy})">{flame}</g>'
corner = f'<path d="M42,104 V42 H104 V54 H54 V92 H92 V66 H66 V80 H80" fill="none" stroke="{GOLD}" stroke-width="3"/>'
for tr in ('', f'translate({W},0) scale(-1,1)', f'translate(0,{H}) scale(1,-1)', f'translate({W},{H}) scale(-1,-1)'):
    s += f'<g transform="{tr}">{corner}</g>'
for y in range(130, 671, 27):
    for x in (22, 478):
        s += f'<rect x="{x-3}" y="{y-3}" width="6" height="6" fill="{GOLD}" transform="rotate(45 {x} {y})"/>'
s += '</svg>'
D = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks/sascha-schneider'
(D / 'back-v2.svg').write_text(s)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome'); g = b.new_page(viewport={'width': W, 'height': H})
    g.set_content('<body style="margin:0">' + s); png = g.screenshot(); b.close()
a = np.array(Image.open(io.BytesIO(png)).convert('RGB')).astype(np.float32)
a += np.random.default_rng(5).normal(0, 2.6, a.shape[:2])[..., None]
Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(D / 'back-v2.webp', 'WEBP', quality=90)

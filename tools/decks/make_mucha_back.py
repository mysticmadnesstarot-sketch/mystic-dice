"""The Mucha's Muses card back (original MMTC design in the art nouveau manner)."""
import io, math, pathlib, random
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
W, H, cx, cy = 500, 900, 250, 450
GROUND, CREAM, GOLD, BRONZE, SAGE, TEAL, RUST, ROSE = '#2b2417', '#efe2c2', '#cda45a', '#8c6a32', '#8f9a6b', '#3f6b63', '#a94f2d', '#cf8a6a'
def P(a, r): return f'{cx + r * math.sin(math.radians(a)):.1f},{cy - r * math.cos(math.radians(a)):.1f}'
def dot(a, r, rad, fill, line=GROUND):
    x, y = P(a, r).split(','); return f'<circle cx="{x}" cy="{y}" r="{rad}" fill="{fill}" stroke="{line}" stroke-width="1"/>'
def ring(r, w, col): return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{col}" stroke-width="{w}"/>'
def petal(a, r0, r1, spread, fill, line=GOLD):
    return f'<path d="M{P(a, r0)} C{P(a-spread, r0+(r1-r0)*.45)} {P(a-spread*.75, r1*.96)} {P(a, r1)} C{P(a+spread*.75, r1*.96)} {P(a+spread, r0+(r1-r0)*.45)} {P(a, r0)}Z" fill="{fill}" stroke="{line}" stroke-width="1.4"/>'
def lash(d, w, col):  # a whiplash line with a dark edge
    return f'<path d="{d}" fill="none" stroke="{GROUND}" stroke-width="{w+3}" stroke-linecap="round"/><path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round"/>'
def poppy(x, y, r, turn):
    s = f'<g transform="translate({x},{y}) rotate({turn})">'
    for i in range(5):
        s += f'<path transform="rotate({i*72})" d="M0,0 C{-r*.95},{-r*.35} {-r*.85},{-r*1.2} 0,{-r} C{r*.85},{-r*1.2} {r*.95},{-r*.35} 0,0Z" fill="{RUST if i % 2 else ROSE}" stroke="{CREAM}" stroke-width="1.4"/>'
    s += f'<circle r="{r*.34}" fill="{GROUND}" stroke="{GOLD}" stroke-width="1.5"/>'
    for i in range(9):
        a = math.radians(i * 40); s += f'<circle cx="{r*.22*math.sin(a):.1f}" cy="{r*.22*math.cos(a):.1f}" r="{r*.055}" fill="{GOLD}"/>'
    return s + '</g>'
def leaf(x, y, ang, L, fill):
    return (f'<g transform="translate({x},{y}) rotate({ang})"><path d="M0,0 C{L*.3},{-L*.28} {L*.75},{-L*.2} {L},0 C{L*.7},{L*.12} {L*.3},{L*.2} 0,0Z" fill="{fill}" stroke="{GOLD}" stroke-width="1"/>'
            f'<path d="M2,0 Q{L*.5},{-L*.07} {L*.9},0" fill="none" stroke="{GOLD}" stroke-width=".8"/></g>')
def spray():  # everything above the halo; repeated turned round below it
    s = ''
    for k in (-1, 1):
        X = lambda v: cx + k * v
        s += lash(f'M{X(4)},{cy-190} C{X(30)},{cy-300} {X(190)},{cy-270} {X(188)},{cy-360} C{X(186)},{cy-420} {X(112)},{cy-420} {X(118)},{cy-376} C{X(122)},{cy-350} {X(154)},{cy-354} {X(150)},{cy-378}', 9, SAGE)
        s += lash(f'M{X(2)},{cy-188} C{X(90)},{cy-224} {X(96)},{cy-330} {X(34)},{cy-372} C{X(4)},{cy-394} {X(34)},{cy-424} {X(58)},{cy-404}', 5, GOLD)
        s += lash(f'M{X(60)},{cy-182} C{X(150)},{cy-190} {X(236)},{cy-220} {X(200)},{cy-290}', 4, BRONZE)
        for x, y, ang, L, f in ((76, -262, -60, 56, TEAL), (132, -280, -20, 52, SAGE), (188, -346, -100, 46, TEAL), (60, -336, -128, 44, SAGE), (196, -262, -75, 44, TEAL)):
            s += leaf(X(x), cy + y, ang if k == 1 else 180 - ang, L, f)
        s += poppy(X(140), cy - 236, 30, 14 * k) + poppy(X(178), cy - 314, 17, -20 * k)
    return s + poppy(cx, cy - 318, 38, 0)
s = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><rect width="{W}" height="{H}" fill="{GROUND}"/>'
random.seed(4)
for row in range(0, 57):  # quiet gold mosaic ground
    for col in range(0, 33):
        s += f'<circle cx="{col*16 + (8 if row % 2 else 0)}" cy="{row*16}" r="{random.choice((1.4, 1.9, 2.4))}" fill="{BRONZE}" opacity="{random.uniform(.18,.45):.2f}"/>'
s += spray() + f'<g transform="rotate(180 {cx} {cy})">{spray()}</g>'
# the halo
s += f'<circle cx="{cx}" cy="{cy}" r="196" fill="{GROUND}"/>' + ring(194, 3, GOLD) + ring(184, 14, TEAL) + ring(174, 2, GOLD)
for i in range(48): s += dot(i * 7.5, 184, 4.6, CREAM if i % 2 == 0 else GOLD)
s += f'<circle cx="{cx}" cy="{cy}" r="166" fill="{CREAM}"/>' + ring(166, 3, BRONZE)
for i in range(24): s += dot(i * 15 + 7.5, 148, 15, RUST if i % 2 else TEAL, BRONZE) + dot(i * 15 + 7.5, 148, 6.5, GOLD, BRONZE)
for i in range(24): s += dot(i * 15, 156, 4, BRONZE)
s += ring(128, 3, BRONZE) + f'<circle cx="{cx}" cy="{cy}" r="124" fill="{GROUND}"/>'
for i in range(16): s += petal(i * 22.5 + 11.25, 40, 120, 15, SAGE)
for i in range(16): s += petal(i * 22.5, 30, 100, 17, ROSE)
for i in range(12): s += petal(i * 30 + 15, 20, 72, 21, CREAM, BRONZE)
for i in range(12): s += petal(i * 30, 14, 52, 22, RUST)
s += f'<circle cx="{cx}" cy="{cy}" r="27" fill="{GOLD}" stroke="{GROUND}" stroke-width="3"/>' + ring(18, 2, GROUND)
for i in range(10): s += dot(i * 36, 10, 2.8, GROUND)
s += (f'<rect x="12" y="12" width="{W-24}" height="{H-24}" rx="18" fill="none" stroke="{GOLD}" stroke-width="4"/>'
      f'<rect x="21" y="21" width="{W-42}" height="{H-42}" rx="11" fill="none" stroke="{GOLD}" stroke-width="1.2"/></svg>')
D = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks/mucha-panels'
(D / 'back-v2.svg').write_text(s)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome'); g = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=1.5)
    g.set_content('<body style="margin:0">' + s); png = g.screenshot(); b.close()
a = np.array(Image.open(io.BytesIO(png)).convert('RGB')).astype(np.float32)
a += np.random.default_rng(9).normal(0, 3, a.shape[:2])[..., None]
Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(D / 'back-v2.webp', 'WEBP', quality=88)

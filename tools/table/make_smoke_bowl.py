"""The Twelve Nights' table object: an incense pan seen from above. Original MMTC drawing.
    python3 tools/table/make_smoke_bowl.py
"""
import io, math, os, pathlib, random
from PIL import Image

OUT = pathlib.Path(__file__).resolve().parents[2] / 'public/table/events/smoke-bowl.webp'
rng = random.Random(12)


def svg():
    s = ('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><defs>'
         '<radialGradient id="rim" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#e7c98a"/><stop offset=".55" stop-color="#9a7336"/><stop offset="1" stop-color="#4a3418"/></radialGradient>'
         '<radialGradient id="well" cx=".5" cy=".5" r=".55"><stop offset="0" stop-color="#3a2116"/><stop offset="1" stop-color="#140c09"/></radialGradient>'
         '<radialGradient id="glow"><stop offset="0" stop-color="#ffd27a"/><stop offset=".4" stop-color="#e8661f"/><stop offset="1" stop-color="#e8661f" stop-opacity="0"/></radialGradient>'
         '<filter id="soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7"/></filter></defs>')
    # shadow, handle, then the pan
    s += '<ellipse cx="196" cy="222" rx="140" ry="136" fill="#000" opacity=".4" filter="url(#soft)"/>'
    s += '<g transform="rotate(38 190 206)"><rect x="300" y="192" width="86" height="28" rx="14" fill="url(#rim)" stroke="#2c1e0d" stroke-width="4"/><circle cx="366" cy="206" r="7" fill="#2c1e0d"/></g>'
    s += '<circle cx="190" cy="206" r="132" fill="url(#rim)" stroke="#2c1e0d" stroke-width="5"/><circle cx="190" cy="206" r="106" fill="url(#well)" stroke="#e7c98a" stroke-width="3"/>'
    for i in range(28):
        a = i * math.tau / 28
        s += f'<circle cx="{190 + 119 * math.cos(a):.1f}" cy="{206 + 119 * math.sin(a):.1f}" r="4" fill="#3b2912"/>'
    # charcoal, each piece with an ember under it
    for x, y, r in ((170, 225, 40), (215, 205, 36), (185, 185, 30), (220, 245, 28), (150, 190, 24)):
        s += f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#glow)" opacity=".85"/>'
        pts = ' '.join(f'{x + r * .66 * math.cos(k) * rng.uniform(.7, 1.1):.0f},{y + r * .66 * math.sin(k) * rng.uniform(.7, 1.1):.0f}' for k in (j * math.tau / 7 for j in range(7)))
        s += f'<polygon points="{pts}" fill="#241a17" stroke="#ff8a3a" stroke-width="2" stroke-opacity=".75" stroke-linejoin="round"/>'
    for _ in range(11):
        x, y = rng.uniform(150, 240), rng.uniform(175, 255)
        s += f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{rng.uniform(5, 10):.1f}" fill="#d9a441" stroke="#6d4a14" stroke-width="1.5"/><circle cx="{x - 2:.0f}" cy="{y - 2:.0f}" r="2" fill="#fff0c4"/>'
    # a juniper sprig laid across the rim
    s += '<path d="M62 262 C100 262 128 282 168 292" fill="none" stroke="#5d452c" stroke-width="6" stroke-linecap="round"/>'
    for i in range(11):
        t = i / 10
        x, y = 66 + 100 * t, 262 + 30 * t * t
        for d in (-1, 1):
            s += f'<path d="M{x:.0f} {y:.0f} l{14 + rng.uniform(-3, 3):.0f} {d * (17 + rng.uniform(-3, 3)):.0f}" stroke="#6f8f63" stroke-width="5" stroke-linecap="round"/>'
    for x, y in ((98, 270), (124, 276), (146, 296)):
        s += f'<circle cx="{x}" cy="{y}" r="8" fill="#4c5a86" stroke="#232a45" stroke-width="2"/>'
    # smoke curling up and off
    for d, w, o in (('M185 190 C150 150 220 130 190 88 C170 60 200 40 220 26', 16, .5), ('M212 205 C250 170 215 140 250 110 C275 90 262 66 280 52', 11, .38)):
        s += f'<path d="{d}" fill="none" stroke="#efe9dc" stroke-width="{w}" stroke-linecap="round" opacity="{o}" filter="url(#soft)"/>'
    return s + '</svg>'


def main():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        kw = {'executable_path': os.environ['CHROMIUM']} if os.environ.get('CHROMIUM') else {}
        browser = p.chromium.launch(**kw)
        page = browser.new_page(viewport={'width': 400, 'height': 400})
        page.set_content(f'<body style="margin:0;background:transparent">{svg()}</body>')
        shot = page.screenshot(omit_background=True)
        browser.close()
    Image.open(io.BytesIO(shot)).save(OUT, 'WEBP', quality=92)


if __name__ == '__main__':
    main()

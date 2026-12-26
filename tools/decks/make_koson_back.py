"""The Koson's Creatures card back (original MMTC design): two red-crowned cranes round a full moon,
with silver grass. Both come from the deck (cards 14, 41, 42 and the moon prints)."""
import io, math, pathlib, random
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
W, H, cx, cy = 360, 690, 180, 345
NIGHT, DEEP, CREAM, WHITE, BLACK, RED, GOLD, REED = '#2c3f63', '#152036', '#f3e8c9', '#fbf8ef', '#1b1b22', '#cf4a2c', '#c9a664', '#9fb0c4'
def feathers(root, tips, width, fill, line):
    s = ''
    for (bx, by), (tx, ty) in zip(root, tips):
        dx, dy = tx - bx, ty - by; L = math.hypot(dx, dy); nx, ny = -dy / L * width, dx / L * width
        s += (f'<path d="M{bx:.1f},{by:.1f} C{bx+dx*.3+nx:.1f},{by+dy*.3+ny:.1f} {bx+dx*.85+nx*.8:.1f},{by+dy*.85+ny*.8:.1f} {tx:.1f},{ty:.1f} '
              f'C{bx+dx*.85-nx*.5:.1f},{by+dy*.85-ny*.5:.1f} {bx+dx*.3-nx*.7:.1f},{by+dy*.3-ny*.7:.1f} {bx:.1f},{by:.1f}Z" fill="{fill}" stroke="{line}" stroke-width=".9"/>')
    return s
def wing(sx, sy, tip_x, tip_y, far):
    """a raised wing: white along the arm, black flight feathers trailing by the body"""
    n = 11
    arm = lambda t: (sx + (tip_x - sx) * t + 26 * math.sin(math.pi * t), sy + (tip_y - sy) * t - 6 * math.sin(math.pi * t))
    root = [arm(i / n * .92) for i in range(n + 1)]
    tips = [(x - 62 + 44 * (i / n) ** 1.5, y + 46 - 112 * (i / n) ** 1.7) for i, (x, y) in enumerate(root)]
    body = WHITE if not far else '#d9d8d2'
    s = feathers(root[:6], tips[:6], 8.5, BLACK, '#6c7890') + feathers(root[5:], tips[5:], 8, body, '#8e96a6')
    cover = [(x - 27, y + 19) for x, y in root[:11]]
    s += feathers(root[:11], cover, 9, body, '#9aa1ae')
    d = f'M{sx},{sy} ' + ' '.join(f'L{x:.1f},{y:.1f}' for x, y in (arm(i / 20) for i in range(21)))
    return s + f'<path d="{d}" fill="none" stroke="{body}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'
def crane():  # upper bird, flying to the right
    s = wing(190, 232, 250, 78, True)
    for off in (0, 9):  # trailing legs
        s += f'<path d="M140,{244+off*.3} Q100,{262+off} 52,{268+off*1.6} m0,0 l-14,-3 m14,3 l-13,6" fill="none" stroke="{BLACK}" stroke-width="3" stroke-linecap="round"/>'
    s += feathers([(142, 232), (142, 238), (144, 244)], [(92, 228), (90, 244), (100, 258)], 9, WHITE, '#8e96a6')
    s += f'<path d="M126,240 C142,214 188,212 222,226 C236,236 232,250 212,254 C182,262 146,256 126,240Z" fill="{WHITE}" stroke="#8e96a6" stroke-width="1"/>'
    neck = 'M214,238 C248,240 256,212 292,218'
    s += f'<path d="{neck}" fill="none" stroke="{WHITE}" stroke-width="13" stroke-linecap="round"/><path d="M230,241 C252,236 260,216 288,219" fill="none" stroke="{BLACK}" stroke-width="5" stroke-linecap="round"/>'
    s += f'<ellipse cx="295" cy="219" rx="11" ry="8" fill="{WHITE}"/><path d="M287,213 Q296,207 304,214 Q296,216 287,213Z" fill="{RED}"/>'
    s += f'<path d="M303,216 L343,229 L302,224Z" fill="{GOLD}"/><circle cx="297" cy="218" r="1.9" fill="{BLACK}"/>'
    return s + wing(172, 234, 130, 56, False)
def grass():  # silver grass from the lower left corner
    random.seed(3); s = ''
    for i in range(9):
        x, ex, ey = 8 + i * 7, 20 + i * 15 + random.uniform(-10, 10), 520 + random.uniform(-10, 75)
        s += f'<path d="M{x},700 Q{x-6},{(700+ey)/2} {ex},{ey}" fill="none" stroke="{REED}" stroke-width="1.3" opacity=".8"/>'
        if i % 2 == 0:
            for k in range(15):
                t = k / 14
                s += f'<path d="M{ex+t*14},{ey+t*t*14} q{10},{4} {13+random.uniform(0,8)},{20-6*t}" fill="none" stroke="{CREAM}" stroke-width=".9" opacity=".8"/>'
    return s
s = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">'
     f'<defs><radialGradient id="sky" cx="50%" cy="50%" r="62%"><stop offset="0" stop-color="{NIGHT}"/><stop offset="1" stop-color="{DEEP}"/></radialGradient>'
     f'<radialGradient id="halo"><stop offset=".55" stop-color="{CREAM}" stop-opacity=".35"/><stop offset="1" stop-color="{CREAM}" stop-opacity="0"/></radialGradient></defs>'
     f'<rect width="{W}" height="{H}" fill="url(#sky)"/>')
random.seed(11)
for _ in range(150):  # falling snow
    s += f'<circle cx="{random.uniform(0,W):.0f}" cy="{random.uniform(0,H):.0f}" r="{random.choice((.7,1,1.6))}" fill="{CREAM}" opacity="{random.uniform(.25,.6):.2f}"/>'
s += f'<circle cx="{cx}" cy="{cy}" r="150" fill="url(#halo)"/><circle cx="{cx}" cy="{cy}" r="84" fill="{CREAM}"/>'
s += grass() + f'<g transform="rotate(180 {cx} {cy})">{grass()}</g>'
s += crane() + f'<g transform="rotate(180 {cx} {cy})">{crane()}</g>'
s += f'<rect x="12" y="12" width="{W-24}" height="{H-24}" fill="none" stroke="{CREAM}" stroke-width="2.5"/><rect x="19" y="19" width="{W-38}" height="{H-38}" fill="none" stroke="{GOLD}" stroke-width="1"/></svg>'
D = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks/koson-animals'
(D / 'back-v3.svg').write_text(s)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome'); g = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=2)
    g.set_content('<body style="margin:0">' + s); png = g.screenshot(); b.close()
a = np.array(Image.open(io.BytesIO(png)).convert('RGB')).astype(np.float32)
a += np.random.default_rng(7).normal(0, 3, a.shape[:2])[..., None]
Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(D / 'back-v3.webp', 'WEBP', quality=88)

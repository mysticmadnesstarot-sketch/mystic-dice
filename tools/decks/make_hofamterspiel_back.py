"""Block-print card back for the Courtly Household Cards: the four realms' own shields, cut from the scans.
Upper pair upright, lower pair turned, so the back reads the same either way up.
"""
import math, pathlib, random
from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageChops
ROOT = pathlib.Path(__file__).resolve().parents[2]
D = ROOT / 'public/cards/decks/hofamterspiel-1455'
S = 2; W, H = 500 * S, 692 * S
RED, DARK, CREAM = (104, 30, 24), (70, 17, 14), (232, 214, 174)
SHIELDS = {'france': ('hof-france-03', (30, 51, 149, 192)), 'bohemia': ('hof-bohemia-01', (351, 56, 470, 182)),
           'germany': ('hof-germany-01', (40, 87, 162, 222)), 'hungary': ('hof-hungary-02', (363, 29, 480, 160))}


def heater(w, h):
    pts = [(0, 0), (w, 0), (w, h * .5)]
    pts += [(w / 2 + (w / 2) * math.cos(t), h * .5 + h * .5 * math.sin(t) ** .9) for t in [i * math.pi / 40 for i in range(1, 20)]]
    pts += [(w / 2, h)] + [(w / 2 - (w / 2) * math.cos(t), h * .5 + h * .5 * math.sin(t) ** .9) for t in [i * math.pi / 40 for i in range(19, 0, -1)]]
    return pts + [(0, h * .5)]


def shield(card, box, w, h):
    art = ImageOps.fit(Image.open(D / 'cards' / f'{card}.webp').convert('RGB').crop(box), (w, h), Image.Resampling.LANCZOS)
    pad = 14 * S
    out = Image.new('RGBA', (w + 2 * pad, h + 2 * pad))
    d = ImageDraw.Draw(out)
    pts = [(x + pad, y + pad) for x, y in heater(w, h)]
    d.line(pts + pts[:2], fill=CREAM, width=12 * S, joint='curve'); d.line(pts + pts[:2], fill=DARK, width=4 * S, joint='curve')
    m = Image.new('L', (w, h)); ImageDraw.Draw(m).polygon(heater(w, h), fill=255)
    out.paste(art, (pad, pad), m)
    return out


def main():
    im = Image.new('RGB', (W, H), RED); d = ImageDraw.Draw(im)
    step = 58 * S
    for k in range(-20, 30):
        d.line([(k * step, 0), (k * step + H * .72, H)], fill=DARK, width=3 * S)
        d.line([(k * step, 0), (k * step - H * .72, H)], fill=DARK, width=3 * S)
    rowh = step / .72 / 2
    for j in range(int(H / rowh) + 1):
        for i in range(int(W / step) + 2):
            x, y = i * step + (step / 2 if j % 2 else 0), j * rowh
            d.ellipse([x - 4 * S, y - 4 * S, x + 4 * S, y + 4 * S], fill=(176, 122, 82))
    for inset, width in ((14, 10), (32, 3)):
        d.rounded_rectangle([inset * S, inset * S, W - inset * S, H - inset * S], radius=26 * S, outline=CREAM, width=width * S)
    # central roundel: a ring and eight points, joining the four courts
    cx, cy = W / 2, H / 2
    d.ellipse([cx - 82 * S, cy - 82 * S, cx + 82 * S, cy + 82 * S], fill=DARK, outline=CREAM, width=7 * S)
    for k in range(8):
        a = k * math.pi / 4; L = (66 if k % 2 == 0 else 42) * S
        p = lambda r, t: (cx + r * math.cos(t), cy + r * math.sin(t))
        d.polygon([p(L, a), p(17 * S, a + .5), p(17 * S, a - .5)], fill=CREAM)
    d.ellipse([cx - 14 * S, cy - 14 * S, cx + 14 * S, cy + 14 * S], fill=RED, outline=CREAM, width=4 * S)
    sw, sh = 138 * S, 162 * S
    for realm, (x, y), turned in (('france', (135, 160), False), ('bohemia', (365, 160), False),
                                  ('hungary', (135, 532), True), ('germany', (365, 532), True)):
        s = shield(*SHIELDS[realm], sw, sh)
        if turned:
            s = s.rotate(180)
        im.paste(s, (x * S - s.width // 2, y * S - s.height // 2), s)
    for y, turn in ((60, False), (632, True)):
        tile = Image.new('RGBA', (60 * S, 60 * S)); ImageDraw.Draw(tile).polygon([(30 * S, 12 * S), (44 * S, 30 * S), (30 * S, 48 * S), (16 * S, 30 * S)], fill=CREAM)
        if turn:
            tile = tile.rotate(180)
        im.paste(tile, (W // 2 - 30 * S, y * S - 30 * S), tile)
    # worn block-print: speckled ink loss
    rnd = random.Random(1455)
    noise = Image.frombytes('L', (W // 4, H // 4), bytes(rnd.getrandbits(8) for _ in range((W // 4) * (H // 4))))
    noise = noise.resize((W, H), Image.Resampling.BILINEAR).filter(ImageFilter.GaussianBlur(1))
    wear = noise.point(lambda v: 70 if v > 196 else 0)
    im = Image.composite(Image.new('RGB', (W, H), (214, 190, 150)), im, wear)
    im.resize((500, 692), Image.Resampling.LANCZOS).save(D / 'back.webp', 'WEBP', quality=88)


if __name__ == '__main__':
    main()

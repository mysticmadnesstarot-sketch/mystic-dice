#!/usr/bin/env python3
"""Reversible Water Margin back: Kuniyoshi's dragon (from the Gongsun Sheng print) twice, circling a pearl.
Usage: make_kuni_back.py <source dir>. The waves, pearl and frame are MMTC drawing."""
import json, pathlib, sys
from PIL import Image, ImageDraw, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parents[2]
DECK = ROOT / 'public/cards/decks/kuniyoshi-heroes'
W, H, S = 500, 737, 3
BLUE, DEEP, FOAM, CREAM, RED = '#1d4470', '#142f50', '#7d9fbc', '#efe4c8', '#b23a2a'
# outline of the dragon on the 900px-wide working crop
CUT = [(598,205),(640,170),(668,148),(700,150),(730,137),(764,162),(778,188),(788,208),(752,212),(722,208),(746,240),(752,290),(734,345),(770,328),(806,316),(826,340),(818,378),(792,415),(752,450),(700,462),(660,490),(622,530),(615,562),(588,612),(540,662),(480,706),(400,730),(300,736),(225,716),(150,676),(90,608),(50,510),(24,400),(14,290),(14,200),(20,120),(26,70),(44,130),(82,215),(108,300),(122,390),(150,470),(195,528),(255,568),(330,586),(400,566),(460,532),(452,505),(468,470),(498,432),(497,385),(510,330),(530,290),(550,237),(575,212)]


def smooth(pts, n=8):
    out = []
    for i in range(len(pts)):
        p0, p1, p2, p3 = (pts[(i + k - 1) % len(pts)] for k in range(4))
        for j in range(n):
            t = j / n
            out.append(tuple(.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t
                                   + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t ** 3) for c in (0, 1)))
    return out


def dragon(src):
    found = {x['title']: x['file'] for x in json.loads((src / 'manifest.json').read_text())['items']}
    title = next(x['title'] for x in json.loads((ROOT / 'tools/decks/meanings/kuniyoshi-heroes-all.json').read_text()) if x['id'] == 'sk-12')
    im = Image.open(src / found[title]).convert('RGB')
    w, h = im.size
    im = im.crop((0, int(h * .52), int(w * .75), h)).resize((900, int(900 * h * .48 / (w * .75))), Image.Resampling.LANCZOS)
    m = Image.new('L', (im.width * S, im.height * S), 0)
    ImageDraw.Draw(m).polygon([(x * S, y * S) for x, y in smooth(CUT)], fill=255)
    m = m.resize(im.size, Image.Resampling.LANCZOS)
    d = im.convert('RGBA'); d.putalpha(m)
    return d.crop(m.getbbox())


def waves():
    im = Image.new('RGB', (W * S, H * S), BLUE)
    d = ImageDraw.Draw(im)
    step, r = 70 * S, 34 * S
    cx, cy = W * S // 2, H * S // 2
    for row in range(-14, 15):
        for col in range(-5, 6):
            x, y = cx + col * step + (row % 2) * step // 2, cy + row * 30 * S
            for k, rr in enumerate((r, r * 2 // 3, r // 3)):
                d.pieslice((x - rr, y - rr, x + rr, y + rr), 180, 360, fill=DEEP if k % 2 == 0 else BLUE, outline=FOAM, width=S)
    im = Image.blend(Image.new('RGB', im.size, BLUE), im, .55)
    # the scales only read one way up, so mirror the top half into the bottom
    top = im.crop((0, 0, W * S, H * S // 2))
    im.paste(top.rotate(180), (0, H * S - top.height))
    return im


def main(src):
    dr = dragon(pathlib.Path(src))
    dw = 414 * S
    dr = dr.resize((dw, round(dr.height * dw / dr.width)), Image.Resampling.LANCZOS)
    card = waves()
    cx, cy = W * S // 2, H * S // 2

    def place(img, x, y):
        a = img.getchannel('A')
        pad = Image.new('L', (img.width + 40 * S, img.height + 40 * S), 0)
        pad.paste(a, (20 * S, 20 * S))
        halo = pad.filter(ImageFilter.MaxFilter(7 * S // 2 * 2 + 1))
        card.paste(Image.new('RGB', pad.size, CREAM), (x - 20 * S, y - 20 * S), halo)
        card.paste(img, (x, y), a)

    x, y = cx - dw // 2, cy + 4 * S
    place(dr, x, y)
    place(dr.rotate(180), W * S - x - dw, H * S - y - dr.height)
    d = ImageDraw.Draw(card)
    flame = Image.new('RGBA', card.size)
    fd = ImageDraw.Draw(flame)
    tongue = [(-50, -8), (-44, -44), (-16, -62), (-30, -40), (2, -52), (34, -84), (28, -54), (52, -62), (40, -36), (50, -8), (0, 0)]
    fd.polygon([(cx + x * S, cy + y * S) for x, y in smooth(tongue)], fill=RED, outline=CREAM, width=3 * S)
    flame.alpha_composite(flame.rotate(180, center=(cx, cy)))
    card.paste(flame, (0, 0), flame)
    d = ImageDraw.Draw(card)
    for r, fill in ((43, DEEP), (38, CREAM)):
        d.ellipse((cx - r * S, cy - r * S, cx + r * S, cy + r * S), fill=fill)
    for r, start in ((27, 0), (15, 180)):   # the swirl on the pearl
        d.arc((cx - r * S, cy - r * S, cx + r * S, cy + r * S), start, start + 270, fill=BLUE, width=5 * S)
    for inset, width, col in ((0, 20, DEEP), (20, 4, CREAM), (30, 2, CREAM)):
        d.rectangle((inset * S, inset * S, W * S - inset * S - 1, H * S - inset * S - 1), outline=col, width=width * S)
    card.resize((W, H), Image.Resampling.LANCZOS).save(DECK / 'back-v2.webp', 'WEBP', quality=88)


if __name__ == '__main__':
    main(sys.argv[1])

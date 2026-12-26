#!/usr/bin/env python3
"""Reversible Codex Borbonicus back, from page 16 (card cb-14): its water frame, its paper,
its spiked eye glyph (twice, head to tail) and its sun shield, redrawn large."""
import math, pathlib, random
import cv2
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageStat

DECK = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks/borbonicus'
W, H, K = 700, 742, 4
INK, OCHRE, RED, BLUE, CREAM = (38, 28, 20), (205, 143, 48), (146, 46, 28), (104, 127, 134), (226, 210, 178)


def bare_paper(page):
    """The plainest 24px square inside the frame: the page's own paper and grain."""
    grey = page.convert('L')
    spots = [(x, y) for x in range(70, 500, 4) for y in range(90, 540, 4)]
    x, y = min(spots, key=lambda p: ImageStat.Stat(grey.crop((*p, p[0] + 24, p[1] + 24))).stddev[0])
    return page.crop((x, y, x + 24, y + 24))


def paper_sheet(page):
    patch = bare_paper(page)
    random.seed(1)
    sheet = Image.new('RGB', (W + 40, H + 40))
    soft = Image.new('L', patch.size)
    ImageDraw.Draw(soft).ellipse((2, 2, 21, 21), fill=255)
    soft = soft.filter(ImageFilter.GaussianBlur(3))
    sheet.paste(tuple(ImageStat.Stat(patch).median), (0, 0, *sheet.size))
    for x in range(0, W + 40, 9):  # scattered, turned dabs so no repeat shows
        for y in range(0, H + 40, 9):
            sheet.paste(patch.transpose(random.randrange(7)), (x + random.randrange(-4, 5), y + random.randrange(-4, 5)), soft)
    sheet = sheet.crop((20, 20, W + 20, H + 20))
    return Image.blend(sheet, sheet.rotate(180), .5)


def brushed(size):
    """Uneven wash, like hand-laid pigment; the same either way up."""
    random.seed(2)
    layers = []
    for cells, low in ((14, 188), (64, 196)):
        small = Image.new('L', (cells, cells))
        small.putdata([random.randrange(low, 256) for _ in range(cells * cells)])
        layers.append(small.resize(size, Image.Resampling.BICUBIC))
    wash = ImageChops.multiply(*layers)
    return Image.blend(wash, wash.rotate(180), .5).point(lambda v: min(255, v + 22))


def wobble(im, amount=1.3, cells=20):
    """Bend the ruled lines as a hand would; opposite points move oppositely, so it stays reversible."""
    w, h = im.size
    random.seed(5)
    field = []
    for _ in range(2):
        small = np.array([random.uniform(-1, 1) for _ in range(cells * cells)], np.float32).reshape(cells, cells)
        big = cv2.resize(small, (w, h), interpolation=cv2.INTER_CUBIC)
        field.append((big - big[::-1, ::-1]) * amount * .8)
    xs, ys = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    return Image.fromarray(cv2.remap(np.array(im), xs + field[0], ys + field[1], cv2.INTER_LINEAR))


def corner(page, t):
    """A painted square holding one of the frame's own spirals."""
    blue = tuple(ImageStat.Stat(page.crop((90, 590, 100, 600))).median)
    spiral = page.crop((118, 587, 145, 615)).resize((t - 14, t - 14), Image.Resampling.LANCZOS)
    ink = spiral.convert('L').point(lambda v: max(0, min(255, (85 - v) * 8)))
    tile = Image.new('RGB', (t, t), blue)
    tile.paste(spiral, (7, 7), ink)
    ImageDraw.Draw(tile).rectangle((1, 1, t - 2, t - 2), outline=INK, width=4)
    return wobble(tile, 1.2, 7)


def sun(diameter):
    n = diameter * K
    im = Image.new('RGBA', (n, n))
    d = ImageDraw.Draw(im)
    c = n / 2
    R = n / 2 - 2 * K

    def ring(f, fill, width=3):
        d.ellipse((c - R * f, c - R * f, c + R * f, c + R * f), fill=fill, outline=INK, width=width * K)

    def at(angle, f):
        a = math.radians(angle)
        return (c + R * f * math.cos(a), c + R * f * math.sin(a))

    def point(angle, inner, outer, half, a_fill, b_fill):
        for side, fill in ((-half, a_fill), (half, b_fill)):
            d.polygon([at(angle + side, inner), at(angle, outer), at(angle, inner)], fill=fill)
        d.line([at(angle - half, inner), at(angle, outer), at(angle + half, inner)], fill=INK, width=3 * K, joint='curve')
        d.line([at(angle, inner), at(angle, outer)], fill=INK, width=2 * K)

    ring(.99, OCHRE, 4)
    ring(.93, OCHRE, 2)
    for a in (45, 135, 225, 315):
        point(a, .5, .9, 11, RED, RED)
    for a in (0, 90, 180, 270):
        point(a, .5, .99, 11, BLUE, RED)
    ring(.6, CREAM, 4)
    for i in range(32):
        x, y = at(i * 11.25, .535)
        r = R * .032
        d.ellipse((x - r, y - r, x + r, y + r), fill=CREAM, outline=INK, width=2 * K)
    ring(.47, RED, 3)
    ring(.36, CREAM, 3)
    for i in range(40):
        d.line([at(i * 9, .29), at(i * 9, .355)], fill=INK, width=2 * K)
    ring(.29, OCHRE, 3)
    ring(.18, RED, 4)
    return wobble(im.resize((diameter, diameter), Image.Resampling.LANCZOS))


def largest(mask):
    work, best = mask.point(lambda v: 255 if v else 0), (0, None)
    for y in range(work.height):
        for x in range(work.width):
            if work.getpixel((x, y)) == 255:
                ImageDraw.floodfill(work, (x, y), 100)
                part = work.point(lambda v: 255 if v == 100 else 0)
                area = part.histogram()[255]
                best = max(best, (area, part), key=lambda t: t[0])
                ImageDraw.floodfill(work, (x, y), 50)
    return best[1]


def glyph(page, width):
    art = page.crop((188, 248, 318, 398))
    paper = tuple(ImageStat.Stat(bare_paper(page)).median)
    diff = ImageChops.difference(art, Image.new('RGB', art.size, paper)).convert('L')
    solid = diff.point(lambda v: 255 if v > 42 else 0).filter(ImageFilter.MaxFilter(3))
    edge = Image.new('L', (art.width + 2, art.height + 2))
    edge.paste(solid, (1, 1))
    ImageDraw.floodfill(edge, (0, 0), 128)
    mask = edge.crop((1, 1, art.width + 1, art.height + 1)).point(lambda v: 0 if v == 128 else 255)
    mask = largest(mask)
    box = mask.getbbox()
    art, mask = art.crop(box), mask.crop(box).filter(ImageFilter.GaussianBlur(.6))
    size = (width, round(art.height * width / art.width))
    return art.resize(size, Image.Resampling.LANCZOS), mask.resize(size, Image.Resampling.LANCZOS)


# (page card number, box on that card, centre on the upper half); each is printed again turned 180
GLYPHS = [
    (15, (190, 525, 282, 611), (120, 128)),
    (6, (158, 390, 233, 468), (232, 114)),
    (15, (353, 9, 452, 63), (468, 114)),
    (9, (291, 330, 399, 436), (580, 128)),
    (5, (276, 487, 379, 578), (120, 250)),
    (15, (487, 508, 580, 617), (580, 250)),
    (16, (16, 21, 92, 130), (120, 371)),
]


def cut(n, box):
    page = Image.open(DECK / f'cards/cb-{n:02d}.webp').convert('RGB')
    paper = tuple(ImageStat.Stat(bare_paper(page)).median)
    art = page.crop(box)
    diff = ImageChops.difference(art, Image.new('RGB', art.size, paper))
    r, g, b = diff.split()
    solid = ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda v: 255 if v > 48 else 0)
    solid = solid.filter(ImageFilter.MaxFilter(3))
    edge = Image.new('L', (art.width + 2, art.height + 2))
    edge.paste(solid, (1, 1))
    ImageDraw.floodfill(edge, (0, 0), 128)
    mask = edge.crop((1, 1, art.width + 1, art.height + 1)).point(lambda v: 0 if v == 128 else 255)
    mask = largest(mask.filter(ImageFilter.MinFilter(3))).filter(ImageFilter.GaussianBlur(.6))
    scale = min(1.1, 100 / max(art.size))
    size = (round(art.width * scale), round(art.height * scale))
    return art.resize(size, Image.Resampling.LANCZOS), mask.resize(size, Image.Resampling.LANCZOS)


def main():
    page = Image.open(DECK / 'cards/cb-14.webp').convert('RGB')
    card = paper_sheet(page)
    disc = sun(320)
    box = (190, 211, 510, 531)
    tint = ImageChops.multiply(disc.convert('RGB'), Image.merge('RGB', [brushed(disc.size)] * 3))
    tint = ImageChops.multiply(tint, Image.blend(Image.new('RGB', disc.size, 'white'), card.crop(box), .45))
    card.paste(tint, box[:2], disc.getchannel('A'))
    art, mask = glyph(page, 120)
    one = Image.new('RGB', (W, H))
    alpha = Image.new('L', (W, H))
    one.paste(art, ((W - art.width) // 2, 66))
    alpha.paste(mask, ((W - art.width) // 2, 66))
    for n, seed, at in GLYPHS:
        art, mask = cut(n, seed)
        xy = (at[0] - art.width // 2, at[1] - art.height // 2)
        one.paste(art, xy)
        alpha.paste(mask, xy)
    for turn in (0, 180):
        card.paste(one.rotate(turn), (0, 0), alpha.rotate(turn))

    strip = page.crop((6, 572, 586, 631))  # the clean bottom run of the water frame; top edge is inside
    t = strip.height
    sides = [
        (strip.resize((W, t), Image.Resampling.LANCZOS), (0, H - t), [(0, H), (W, H), (W - t, H - t), (t, H - t)]),
        (strip.resize((W, t), Image.Resampling.LANCZOS).rotate(180), (0, 0), [(0, 0), (W, 0), (W - t, t), (t, t)]),
        (strip.resize((H, t), Image.Resampling.LANCZOS).rotate(-90, expand=True), (0, 0), [(0, 0), (0, H), (t, H - t), (t, t)]),
        (strip.resize((H, t), Image.Resampling.LANCZOS).rotate(90, expand=True), (W - t, 0), [(W, 0), (W, H), (W - t, H - t), (W - t, t)]),
    ]
    for art, at, shape in sides:
        layer = card.copy()
        layer.paste(art, at)
        mitre = Image.new('L', (W, H))
        ImageDraw.Draw(mitre).polygon(shape, fill=255)
        card.paste(layer, (0, 0), mitre)
    tile = corner(page, t)
    for at, turn in (((0, 0), 0), ((W - t, H - t), 180), ((W - t, 0), 0), ((0, H - t), 180)):
        card.paste(tile.rotate(turn), at)
    card.save(DECK / 'back-v2.webp', 'WEBP', quality=93)


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""Dance of Death back-v3, all from Holbein's Coat of Arms of Death (card dd-30): his bony arms
raising a stone over the hourglass, and his skull, head to tail on fine rays inside a ruled block."""
import math, pathlib
from PIL import Image, ImageDraw, ImageFilter

DECK = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks/dance-of-death'
W, H, K = 500, 700, 4
# traced on the card shown at 1000 x 1400
SKULL = [(478, 848), (516, 856), (540, 880), (549, 915), (545, 946), (528, 966), (522, 998), (506, 1022), (476, 1029),
         (446, 1017), (429, 992), (421, 966), (405, 944), (404, 908), (416, 876), (444, 854)]
ROCK = [(428, 296), (447, 281), (478, 284), (508, 312), (536, 322), (548, 346), (534, 362), (520, 376), (505, 403),
        (486, 398), (470, 372), (444, 362), (428, 340)]
ARMS = [[(443, 345), (429, 362), (408, 420), (378, 470), (372, 490)], [(372, 490), (392, 522), (420, 560), (444, 580)],
        [(530, 345), (548, 372), (566, 430), (590, 472), (592, 492)], [(592, 492), (568, 520), (540, 556), (516, 580)]]
GLASS = [(438, 424), (450, 408), (508, 408), (522, 424), (516, 438), (516, 560), (524, 574), (512, 584), (446, 584),
         (436, 572), (444, 558), (444, 438)]
BASE = [(396, 586), (430, 566), (470, 578), (512, 568), (566, 584), (556, 604), (508, 612), (470, 604), (428, 616)]


def cut(page, polygons=(), lines=()):
    mask = Image.new('L', (page.width * 2, page.height * 2))
    d = ImageDraw.Draw(mask)
    for shape in polygons:
        d.polygon([(x * 2, y * 2) for x, y in shape], fill=255)
    for line in lines:
        pts = [(x * 2, y * 2) for x, y in line]
        d.line(pts, fill=255, width=44, joint='curve')
        for x, y in pts:
            d.ellipse((x - 22, y - 22, x + 22, y + 22), fill=255)
    mask = mask.resize(page.size, Image.Resampling.LANCZOS)
    box = mask.getbbox()
    piece = page.crop(box).convert('RGBA')
    piece.putalpha(mask.crop(box))
    return piece


def main():
    card30 = Image.open(DECK / 'cards/dd-30.webp').convert('RGB')
    paper = card30.getpixel((6, 6))
    page = card30.resize((1000, 1400), Image.Resampling.LANCZOS).filter(ImageFilter.UnsharpMask(2, 80, 2))
    # lift the block's grey ground to the same paper as the margin
    ramp = [max(0, min(1, (v - 28) / 185)) for v in range(256)]
    grey = page.convert('L')
    page = Image.merge('RGB', [grey.point([round(i + (p - i) * t) for t in ramp]) for i, p in zip((38, 32, 26), paper)])
    ink = (38, 32, 26)
    card = Image.new('RGB', (W * K, H * K), paper)
    d = ImageDraw.Draw(card)
    cx, cy = W * K / 2, H * K / 2
    for n in range(180):  # hairline rays, as Holbein cuts his suns
        a, r0 = n * math.pi / 90, (96 if n % 2 == 0 else 150) * K
        d.polygon([(cx + r0 * math.cos(a), cy + r0 * math.sin(a)),
                   (cx + 600 * K * math.cos(a - .0042), cy + 600 * K * math.sin(a - .0042)),
                   (cx + 600 * K * math.cos(a + .0042), cy + 600 * K * math.sin(a + .0042))], fill=ink)

    half = Image.new('RGBA', card.size)
    for piece, width, top in ((cut(page, (ROCK, GLASS, BASE), ARMS), 180, 40), (cut(page, (SKULL,)), 94, 218)):
        size = (width * K, round(piece.height * width / piece.width) * K)
        top_px = top * K if top < 100 else H * K // 2 - size[1] + 3 * K  # the two skulls meet at the chin
        half.alpha_composite(piece.resize(size, Image.Resampling.LANCZOS), ((W * K - size[0]) // 2, top_px))
    for layer in (half, half.rotate(180)):
        halo = layer.getchannel('A').resize((W, H)).filter(ImageFilter.MaxFilter(9)).resize(card.size, Image.Resampling.BICUBIC)
        card.paste(Image.new('RGB', card.size, paper), (0, 0), halo)
        card.paste(layer, (0, 0), layer)

    box = [30 * K, 34 * K, (W - 30) * K, (H - 34) * K]
    window = Image.new('L', card.size)
    ImageDraw.Draw(window).rectangle(box, fill=255)
    card = Image.composite(card, Image.new('RGB', card.size, paper), window)
    ImageDraw.Draw(card).rectangle(box, outline=ink, width=5 * K)
    card.resize((W, H), Image.Resampling.LANCZOS).save(DECK / 'back-v3.webp', 'WEBP', quality=94)


if __name__ == '__main__':
    main()

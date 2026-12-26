#!/usr/bin/env python3
"""Reversible Infernal Dictionary back: Le Breton's Beelzebub (card di-02) twice, head to tail,
on an engraved burst. His linework is untouched; burst, red disc and frame are MMTC drawing."""
import math, pathlib
from PIL import Image, ImageChops, ImageDraw, ImageFilter

DECK = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks/infernal-dictionary'
W, H, K = 1000, 1200, 3
INK, RED = (28, 23, 19), (164, 46, 34)


def fly():
    art = Image.open(DECK / 'cards/di-02.webp').convert('RGB')
    paper = art.getpixel((5, 5))
    d = ImageDraw.Draw(art)
    d.rectangle((0, 505, 82, 600), fill=paper)     # engraver's and artist's signatures
    d.rectangle((345, 520, 500, 600), fill=paper)
    art = art.resize((1000, 1200), Image.Resampling.LANCZOS)
    solid = art.convert('L').point(lambda v: 255 if v < 190 else 0).filter(ImageFilter.MaxFilter(11))
    ImageDraw.floodfill(solid, (0, 0), 128)
    mask = solid.point(lambda v: 0 if v == 128 else 255).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
    # trim the thin dangling legs: where the two flies meet they only tangle
    low = (340, 850, 1000, 1200)
    mask.paste(mask.crop(low).filter(ImageFilter.MinFilter(31)).filter(ImageFilter.MaxFilter(31)), low[:2])
    box = mask.getbbox()
    return art.crop(box), mask.crop(box), paper


def main():
    art, mask, paper = fly()
    size = (W * K, H * K)
    card = Image.new('RGB', size, paper)
    d = ImageDraw.Draw(card)
    cx, cy = W * K / 2, H * K / 2
    for n in range(144):  # burin lines bursting from the middle
        a = n * math.pi / 72
        wide = .0085 if n % 2 == 0 else .0035
        d.polygon([(cx + 150 * K * math.cos(a), cy + 150 * K * math.sin(a)),
                   (cx + 900 * K * math.cos(a - wide), cy + 900 * K * math.sin(a - wide)),
                   (cx + 900 * K * math.cos(a + wide), cy + 900 * K * math.sin(a + wide))], fill=INK)

    scale = 545 * K / art.width
    art = art.resize((round(art.width * scale), round(art.height * scale)), Image.Resampling.LANCZOS)
    mask = mask.resize(art.size, Image.Resampling.LANCZOS)
    at = (round(cx - art.width * .53), 62 * K)
    for turn in (0, 180):
        layer, alpha = Image.new('RGB', size, paper), Image.new('L', size)
        layer.paste(art, at)
        alpha.paste(mask, at)
        layer, alpha = layer.rotate(turn), alpha.rotate(turn)
        halo = alpha.resize((W, H)).filter(ImageFilter.MaxFilter(11)).resize(size, Image.Resampling.BICUBIC)
        card.paste(Image.new('RGB', size, paper), (0, 0), halo)
        card.paste(layer, (0, 0), alpha)

    r = 92 * K  # a red disc printed over the middle, as a second colour would be
    disc = Image.new('L', size)
    ImageDraw.Draw(disc).ellipse((cx - r, cy - r, cx + r, cy + r), fill=255)
    card = Image.composite(ImageChops.multiply(card, Image.new('RGB', size, (214, 70, 52))), card, disc)
    ImageDraw.Draw(card).ellipse((cx - r, cy - r, cx + r, cy + r), outline=INK, width=5 * K)
    window = Image.new('L', size)
    box = (40 * K, 40 * K, (W - 40) * K, (H - 40) * K)
    ImageDraw.Draw(window).rounded_rectangle(box, radius=40 * K, fill=255)
    card = Image.composite(card, Image.new('RGB', size, paper), window)
    d = ImageDraw.Draw(card)
    d.rounded_rectangle(box, radius=40 * K, outline=INK, width=8 * K)
    d.rounded_rectangle((24 * K, 24 * K, (W - 24) * K, (H - 24) * K), radius=52 * K, outline=INK, width=3 * K)
    card.resize((500, 600), Image.Resampling.LANCZOS).save(DECK / 'back-v2.webp', 'WEBP', quality=93)


if __name__ == '__main__':
    main()

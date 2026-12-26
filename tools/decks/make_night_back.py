#!/usr/bin/env python3
"""Reversible Night Parade back: Sekien's wandering flame, Furaribi (card np-19), twice, circling a red moon.
His lines are printed in ivory on night blue with a fire glow. Moon and frame are MMTC drawing."""
import pathlib
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

DECK = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks/night-parade'
W, H = 1000, 1360
NIGHT, DEEP, IVORY, EMBER, MOON = (22, 30, 58), (12, 17, 36), (244, 232, 204), (232, 118, 44), (178, 58, 42)


def lines():
    g = Image.open(DECK / 'cards/np-19.webp').convert('L').crop((27, 68, 336, 308))
    paper = g.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(9))
    ink = np.clip((np.asarray(paper, float) - np.asarray(g, float) - 22) * 2.2, 0, 255)
    a = Image.fromarray(ink.astype(np.uint8)).resize((309 * 3, 240 * 3), Image.Resampling.BICUBIC)
    return a.filter(ImageFilter.GaussianBlur(.6)).point(lambda v: max(0, min(255, (v - 60) * 2)))


def main():
    y = np.linspace(-1, 1, H)[:, None]; x = np.linspace(-1, 1, W)[None, :]
    t = np.clip(np.hypot(x * .9, y), 0, 1)[..., None]
    card = Image.fromarray((np.array(NIGHT) * (1 - t) + np.array(DEEP) * t).astype(np.uint8)).convert('RGBA')

    def paint(colour, alpha):
        layer = Image.new('RGBA', (W, H), colour + (0,)); layer.putalpha(alpha); card.alpha_composite(layer)

    both = lambda m: ImageChops.lighter(m, m.rotate(180))
    cx, cy = W // 2, H // 2
    moon = Image.new('L', (W * 3, H * 3)); d = ImageDraw.Draw(moon)
    d.ellipse([3 * v for v in (cx - 225, cy - 225, cx + 225, cy + 225)], fill=255)
    moon = moon.resize((W, H), Image.Resampling.LANCZOS)
    paint(MOON, moon.filter(ImageFilter.GaussianBlur(46)).point(lambda v: v * 7 // 10))
    paint(MOON, moon)

    one = Image.new('L', (W, H)); a = lines()
    a = a.resize((round(a.width * .86), round(a.height * .86)), Image.Resampling.LANCZOS)
    one.paste(a, (cx - a.width // 2 + 6, 70))
    fire = both(one)
    paint(EMBER, fire.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(13)).point(lambda v: min(255, v * 2)))
    paint(DEEP, fire.filter(ImageFilter.MaxFilter(5)).point(lambda v: min(255, v * 2)))
    paint(IVORY, fire)

    d = ImageDraw.Draw(card)
    d.rectangle((0, 0, W - 1, H - 1), outline=DEEP, width=36)
    d.rectangle((36, 36, W - 37, H - 37), outline=IVORY, width=7)
    d.rectangle((54, 54, W - 55, H - 55), outline=IVORY, width=3)
    card.convert('RGB').resize((500, 680), Image.Resampling.LANCZOS).save(DECK / 'back-v2.webp', 'WEBP', quality=90)


if __name__ == '__main__':
    main()

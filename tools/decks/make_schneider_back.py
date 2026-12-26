#!/usr/bin/env python3
"""Sascha Schneider back-v6: the gilt frieze he painted round A Vision (card ss-22), bent into
two rings on near-black, with eight-point stars. The same either way up."""
import math, pathlib
import cv2
import numpy as np
from PIL import Image, ImageDraw

DECK = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks/sascha-schneider'
W, H, S = 500, 800, 4
GROUND, GOLD, PALE = (22, 22, 16), (190, 166, 88), (226, 214, 160)


def frieze():
    page = Image.open(DECK / 'cards/ss-22.webp').convert('RGB').resize((W, H), Image.Resampling.LANCZOS)
    return np.array(page.crop((6, 5, 494, 87)))


def ring(card, band, r0, r1):
    yy, xx = np.mgrid[0:H * S, 0:W * S].astype(np.float32)
    dx, dy = (xx + .5) / S - W / 2, (yy + .5) / S - H / 2
    r, t = np.hypot(dx, dy), (np.arctan2(dy, dx) / (2 * np.pi)) % 1
    # run half the frieze out and back over each quarter turn, so there is no join
    mx = (1 - np.abs(((t * 2 + .25) % 1) * 2 - 1)) * (band.shape[1] * .52)
    my = (r1 - r) / (r1 - r0) * (band.shape[0] - 1)
    warp = cv2.remap(band, mx.astype(np.float32), my.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    mask = ((r >= r0) & (r <= r1)).astype(np.uint8) * 255
    card.paste(Image.fromarray(warp), (0, 0), Image.fromarray(mask))
    d = ImageDraw.Draw(card)
    for radius in (r0, r1):
        d.ellipse([(W / 2 - radius) * S, (H / 2 - radius) * S, (W / 2 + radius) * S, (H / 2 + radius) * S], outline=GOLD, width=2 * S)


def star(card, cy, radius):
    d = ImageDraw.Draw(card)
    points = []
    for i in range(16):
        reach, a = radius if i % 2 == 0 else radius * .28, i * math.pi / 8 - math.pi / 2
        points.append(((W / 2 + reach * math.cos(a)) * S, (cy + reach * math.sin(a)) * S))
    d.polygon(points, fill=PALE)
    dot = radius * .16
    d.ellipse([(W / 2 - dot) * S, (cy - dot) * S, (W / 2 + dot) * S, (cy + dot) * S], fill=GROUND)


def main():
    card = Image.new('RGB', (W * S, H * S), GROUND)
    d = ImageDraw.Draw(card)
    d.rounded_rectangle([13 * S, 13 * S, (W - 13) * S, (H - 13) * S], 24 * S, outline=GOLD, width=2 * S)
    d.rectangle([30 * S, 30 * S, (W - 30) * S, (H - 30) * S], outline=GOLD, width=S)
    band = frieze()
    ring(card, band, 128, 206)
    ring(card, band, 56, 112)
    for cy, radius in ((H / 2, 44), (108, 40), (H - 108, 40)):
        star(card, cy, radius)
    card.resize((W, H), Image.Resampling.LANCZOS).save(DECK / 'back-v6.webp', 'WEBP', quality=93)


if __name__ == '__main__':
    main()

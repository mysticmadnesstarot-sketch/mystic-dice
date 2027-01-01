#!/usr/bin/env python3
"""Sola Busca back (v11): the two laurel medallions of the deck's Two of Coins, linked by a rosette
from its Three of Coins. A modern MMTC arrangement of the public-domain engravings, the same either
way up. Not a historical back. Picked by Matthew 2027-01-01."""
from pathlib import Path
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFilter
DECK = Path(__file__).resolve().parents[2] / 'public/cards/decks/sola-busca'
W, H = 1000, 1840
CREAM, INK, NAVY = (233, 220, 192), (40, 26, 20), (38, 45, 84)

def circle(name, cx, cy, r, size):
    im = Image.open(DECK / 'cards' / f'{name}.webp').convert('RGBA')
    mask = Image.new('L', (im.width * 4, im.height * 4), 0)
    ImageDraw.Draw(mask).ellipse([(cx - r) * 4, (cy - r) * 4, (cx + r) * 4, (cy + r) * 4], fill=255)
    im.putalpha(mask.resize(im.size, Image.LANCZOS))
    im = im.crop((cx - r, cy - r, cx + r, cy + r)).resize((size, size), Image.LANCZOS)
    rgb = im.convert('RGB').filter(ImageFilter.UnsharpMask(1.6, 90, 2))
    rgb.putalpha(im.getchannel('A'))
    return rgb

rng = np.random.default_rng(7)
grain = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 1.1) * 11
blot = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 40) * 190
card = Image.fromarray(np.clip(np.array(NAVY, np.float32) + (grain + blot)[..., None], 0, 255).astype(np.uint8)).convert('RGBA')

art = Image.new('RGBA', (W, H))
medallion = circle('pentacles-02-two', 190, 226, 143, 672)
art.alpha_composite(medallion, ((W - 672) // 2, H // 2 - 678))
pair = art.rotate(180)
pair.alpha_composite(art)
rosette = circle('pentacles-03-three', 201, 101, 52, 230)
pair.alpha_composite(rosette, ((W - 230) // 2, (H - 230) // 2))

shadow = Image.new('RGBA', (W, H), (10, 6, 8, 0))
shadow.putalpha(pair.getchannel('A').filter(ImageFilter.GaussianBlur(14)).point(lambda v: v * 6 // 10))
card.alpha_composite(shadow, (0, 10))
card.alpha_composite(pair)
d = ImageDraw.Draw(card)
d.rectangle([0, 0, W - 1, H - 1], outline=CREAM, width=34)
d.rectangle([34, 34, W - 35, H - 35], outline=INK, width=9)
d.rectangle([60, 60, W - 61, H - 61], outline=CREAM, width=4)
out = DECK / 'back-v11.webp'
card.convert('RGB').resize((500, 920), Image.LANCZOS).save(out, quality=90, method=6)
print(out)

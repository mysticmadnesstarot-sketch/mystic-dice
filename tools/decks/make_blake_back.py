"""Reversible back for Blake's Dante: his whirlwind spiral (The Circle of the Lustful), top and turned.
Usage: python3 tools/decks/make_blake_back.py <source dir with manifest.json>
"""
import json, pathlib, sys
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance
ROOT = pathlib.Path(__file__).resolve().parents[2]
W, H = 720, 1008
def main(src):
    src = pathlib.Path(src)
    f = next(x for x in json.loads((src / 'manifest.json').read_text())['items'] if x['title'].startswith('7:'))['file']
    im = Image.open(src / f).convert('RGB')
    w, h = im.size
    half = im.crop((int(w * .02), int(h * .03), int(w * .62), int(h * .9)))  # the spiral alone, without his inscription
    k = max(W / half.width, (H * .58) / half.height)
    half = half.resize((round(half.width * k), round(half.height * k)), Image.Resampling.LANCZOS)
    half = half.crop(((half.width - W) // 2, 0, (half.width - W) // 2 + W, round(H * .58)))
    half = ImageEnhance.Color(half).enhance(1.15)
    top = np.zeros((H, W, 3), np.float32); top[:half.height] = np.asarray(half)
    y = np.arange(H, dtype=np.float32)[:, None, None]
    a = np.clip((H * .58 - y) / (H * .16), 0, 1)  # one half fades into the other across the middle
    out = (top * a + top[::-1, ::-1] * (1 - a)).clip(0, 255).astype(np.uint8)
    card = Image.fromarray(out)
    d = ImageDraw.Draw(card)
    d.rectangle((0, 0, W - 1, H - 1), outline=(20, 22, 40), width=28)
    d.rectangle((30, 30, W - 31, H - 31), outline=(214, 196, 150), width=3)
    card.save(ROOT / 'public/cards/decks/blake-dante/back-v2.webp', 'WEBP', quality=88)
main(sys.argv[1])

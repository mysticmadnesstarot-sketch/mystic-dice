#!/usr/bin/env python3
"""Trim each Water Margin print to its printed edge and fill the card. Usage: make_kuni_faces.py <source dir>.
Rerun after build_art_oracle.py kuniyoshi-heroes."""
import json, pathlib, sys
import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
DECK = ROOT / 'public/cards/decks/kuniyoshi-heroes'
W, H = 500, 737
LIMIT = .12   # never take more than this from one side while looking for the edge
# card id -> extra (left, top, right, bottom) fractions, for margins the detector cannot see
EXTRA = {}


def margins(im):
    a = np.asarray(im).astype(np.int16)
    lum, spread = a.mean(axis=2), a.max(axis=2) - a.min(axis=2)
    paper = ((lum > 185) & (spread < 50)) | (lum < 35)   # bare paper or scanner black
    out = []
    for axis, rev in ((0, False), (1, False), (0, True), (1, True)):   # left, top, right, bottom
        line = paper.mean(axis=axis)   # share of paper per column (axis 0) or row (axis 1)
        if rev:
            line = line[::-1]
        n, lim = 0, int(len(line) * LIMIT)
        while n < lim and line[n] > .82:
            n += 1
        out.append(n)
    return out


def face(path, extra):
    im = Image.open(path).convert('RGB')
    l, t, r, b = margins(im)
    w, h = im.size
    pad = max(2, round(w * .006))   # the ragged line where ink meets paper
    l, t, r, b = (l + pad + round(extra[0] * w), t + pad + round(extra[1] * h),
                  r + pad + round(extra[2] * w), b + pad + round(extra[3] * h))
    im = im.crop((l, t, w - r, h - b))
    k = max(W / im.width, H / im.height)
    lost = 1 - min(W / (im.width * k), H / (im.height * k))
    im = im.resize((max(W, round(im.width * k)), max(H, round(im.height * k))), Image.Resampling.LANCZOS)
    x, y = (im.width - W) // 2, (im.height - H) // 2
    return im.crop((x, y, x + W, y + H)), lost


def main(src):
    src = pathlib.Path(src)
    found = {x['title']: x['file'] for x in json.loads((src / 'manifest.json').read_text())['items']}
    for x in json.loads((ROOT / 'tools/decks/meanings/kuniyoshi-heroes-all.json').read_text()):
        im, lost = face(src / found[x['title']], EXTRA.get(x['id'], (0, 0, 0, 0)))
        im.save(DECK / 'cards' / f"{x['id']}.webp", 'WEBP', quality=82)
        if lost > .06:
            print(x['id'], f'fill trims {lost:.0%}')


if __name__ == '__main__':
    main(sys.argv[1])

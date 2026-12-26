"""The Koson's Creatures card back, reversible, built from Koson's own "Cherry on a Moonlit Night" (1932,
public domain), which is not one of the deck's faces: his moon in the middle, his branches lifted off the sky
and hung from the top and, turned half way round, from the bottom.
Usage: python3 tools/decks/make_koson_back.py <source dir with manifest.json>
"""
import json, pathlib, sys
import cv2, numpy as np
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parents[2]
W, H = 720, 1380
def main(src):
    src = pathlib.Path(src)
    it = next(x for x in json.loads((src / 'manifest.json').read_text())['items'] if 'cherry-on-a-moonlit-night' in x['title'])
    a = np.array(Image.open(src / it['file']).convert('RGB'))
    h, w = a.shape[:2]
    a = a[int(h * .03):int(h * .97), int(w * .03):int(w * .97)]
    a = cv2.resize(a, None, fx=3.2, fy=3.2, interpolation=cv2.INTER_LANCZOS4)
    a = cv2.addWeighted(a, 1.5, cv2.GaussianBlur(a, (0, 0), 2.2), -.5, 0)
    h, w = a.shape[:2]
    lum = cv2.cvtColor(a, cv2.COLOR_RGB2GRAY).astype(np.float32)
    # the moon: the biggest very pale, round patch
    pale = cv2.morphologyEx((lum > 195).astype(np.uint8), cv2.MORPH_OPEN, np.ones((15, 15), np.uint8))
    cs, _ = cv2.findContours(pale, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    (mx, my), mr = cv2.minEnclosingCircle(max(cs, key=cv2.contourArea))
    # the sky, row by row, from the pixels that are neither moon nor foliage
    sky_lum = np.percentile(lum, 62)
    open_sky = (np.abs(lum - sky_lum) < 14)
    rows = np.array([np.median(a[y][open_sky[y]], axis=0) if open_sky[y].sum() > 40 else [np.nan] * 3 for y in range(h)])
    for c in range(3):
        ok = ~np.isnan(rows[:, c]); rows[:, c] = np.interp(np.arange(h), np.where(ok)[0], rows[ok, c])
    mid = np.median(rows, axis=0)
    edge = mid * .80
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.clip(np.hypot((xx - W / 2) / (W * .75), (yy - H / 2) / (H * .6)), 0, 1)[..., None]
    card = (mid * 1.06 * (1 - d) + edge * d).clip(0, 255).astype(np.float32)
    # foliage: whatever is darker than the sky in its row
    row_lum = rows @ [.299, .587, .114]
    alpha = np.clip((row_lum[:, None] - lum - 22) / 20, 0, 1)
    top = int(h * .54)
    leaves, al = a[:top].astype(np.float32), alpha[:top].copy()
    al *= np.clip((top - np.arange(top)) / (top * .16), 0, 1)[:, None]  # fade the lower edge
    k = W / (w * .86)
    size = (round(w * k), round(top * k))
    leaves = cv2.resize(leaves, size, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC)
    al = cv2.resize(al.astype(np.float32), size)
    leaves, al = leaves[:H // 2, -W:], al[:H // 2, -W:, None]
    lh, lw = al.shape[:2]
    layer, cover = np.zeros((H, W, 3), np.float32), np.zeros((H, W, 1), np.float32)
    layer[:lh, -lw:] = leaves; cover[:lh, -lw:] = al
    # his moon, centred
    r = int(mr * .97)
    moon = a[int(my) - r:int(my) + r, int(mx) - r:int(mx) + r]
    R = 168
    moon = cv2.resize(moon, (2 * R, 2 * R), interpolation=cv2.INTER_CUBIC).astype(np.float32)
    # leaves cross his moon, so only its colour is kept, with a soft paper grain that reads the same turned over
    mlum = moon @ [.299, .587, .114]
    face = np.median(moon[mlum > 190], axis=0)
    grain = cv2.GaussianBlur(np.random.default_rng(3).normal(0, 1, (2 * R, 2 * R)).astype(np.float32), (0, 0), 9)
    grain = (grain + grain[::-1, ::-1]) / (2 * grain.std())
    moon = np.clip(face + grain[..., None] * 3.5, 0, 255).astype(np.float32)
    disc = np.zeros((2 * R, 2 * R), np.float32); cv2.circle(disc, (R, R), R - 2, 1, -1, cv2.LINE_AA)
    disc = disc[..., None]
    for lay, cov in ((layer, cover), (layer[::-1, ::-1], cover[::-1, ::-1])):
        card = card * (1 - cov) + lay * cov
    # the moon sits in front of the branches, with a soft halo
    glow = np.clip(1 - (np.hypot(xx - W / 2, yy - H / 2) - R) / 70, 0, 1)[..., None] ** 2 * .45
    card = card * (1 - glow) + face * glow
    ys, xs = H // 2 - R, W // 2 - R
    card[ys:ys + 2 * R, xs:xs + 2 * R] = card[ys:ys + 2 * R, xs:xs + 2 * R] * (1 - disc) + moon * disc
    card += cv2.GaussianBlur(np.random.default_rng(7).normal(0, 5, card.shape[:2]).astype(np.float32), (0, 0), .8)[..., None]
    out = card.clip(0, 255).astype(np.uint8)
    cv2.rectangle(out, (0, 0), (W - 1, H - 1), (20, 35, 63), 52)
    cv2.rectangle(out, (30, 30), (W - 31, H - 31), (216, 189, 124), 4)
    Image.fromarray(out).save(ROOT / 'public/cards/decks/koson-animals/back-v6.webp', 'WEBP', quality=90)
main(sys.argv[1])

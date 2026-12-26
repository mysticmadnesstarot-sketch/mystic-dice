"""Thought-Forms: lift each painted shape off its plate, set it on a colour for its suit, at one visual size.
Usage: python3 tools/decks/make_thought_faces.py <build source dir with manifest.json>
Run after build_art_oracle.py, which would otherwise put the plain plates back.
"""
import json, pathlib, sys
import cv2, numpy as np
from PIL import Image, ImageDraw
ROOT = pathlib.Path(__file__).resolve().parents[2]
W, H = 500, 660
GROUND = {'heart': (74, 27, 58), 'spirit': (24, 36, 78), 'mind': (14, 58, 66), 'storm': (38, 52, 66),
          'life': (50, 34, 80), 'med': (58, 30, 68), 'help': (16, 62, 52), 'music': (24, 24, 34)}
SCENES = {45, 46, 47}          # whole paintings: fill the card
FILL_HOLES = {25}              # painted black centres that belong to the shape
def backdrop(rgb):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.sqrt(((xx - W / 2) / W) ** 2 + ((yy - H / 2) / H) ** 2)
    return np.clip(np.array(rgb, np.float32) * (1.28 - .72 * d)[..., None], 0, 255)
def plate(im):
    """the painted plate, without the card mat around it"""
    a = np.asarray(im).astype(np.int16)
    paint = np.abs(a - a[1, 1]).sum(axis=2) > 14  # the mat colour is whatever sits in the corner
    ys, xs = np.where(paint.mean(axis=1) > .25)[0], np.where(paint.mean(axis=0) > .25)[0]
    return im.crop((int(xs.min()) + 3, int(ys.min()) + 3, int(xs.max()) - 2, int(ys.max()) - 2))
# cards on a textured ground need a firmer edge: (where the paint starts, how soft)
TEXTURED = {15: (34, 30), 38: (30, 40), 39: (30, 40), 40: (38, 30), 41: (34, 36), 42: (32, 36), 43: (36, 30)}
def cut(art, n):
    a = np.asarray(art).astype(np.float32)
    k = 6
    edge = np.concatenate([a[:k].reshape(-1, 3), a[-k:].reshape(-1, 3), a[:, :k].reshape(-1, 3), a[:, -k:].reshape(-1, 3)])
    old = np.median(edge, axis=0)
    dist = np.sqrt(((cv2.GaussianBlur(a, (0, 0), 2.0 if n in TEXTURED else .8) - old) ** 2).sum(axis=2))
    lo, ramp = TEXTURED.get(n) or (min(max(np.percentile(np.sqrt(((edge - old) ** 2).sum(axis=1)), 75) + 6, 16), 40), 34)
    alpha = np.clip((dist - lo) / ramp, 0, 1)
    core = (alpha > .12).astype(np.uint8)
    num, lab, stat, _ = cv2.connectedComponentsWithStats(core, 8)
    h, w = core.shape
    sat = cv2.cvtColor(a.astype(np.uint8), cv2.COLOR_RGB2HSV)[..., 1]
    for i in range(1, num):  # drop dust, and the plate numbers printed round the edges
        x, y, cw, ch, area = stat[i]
        small = cw < w * .13 and ch < h * .12
        edgeward = y > h * .86 or (y > h * .5 and (x < w * .16 or x + cw > w * .84)) or (y < h * .12 and (x < w * .13 or x + cw > w * .87))
        if area < 14 or (small and edgeward and np.median(sat[lab == i]) < 130):
            alpha[cv2.dilate((lab == i).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0] = 0
    if n in FILL_HOLES:
        solid = (alpha > .35).astype(np.uint8)
        cs, _ = cv2.findContours(solid, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        filled = np.zeros_like(solid); cv2.drawContours(filled, cs, -1, 1, -1); alpha = np.maximum(alpha, filled.astype(np.float32))
    return a, old, alpha.astype(np.float32)
def face(art, n, suit):
    a, old, alpha = cut(art, n)
    ys, xs = np.where(alpha > .35)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    bw, bh = x1 - x0, y1 - y0
    s = min(432 / bw, 540 / bh, 360 / np.sqrt(bw * bh), 1.7)
    M = np.float32([[s, 0, W / 2 - s * (x0 + x1) / 2], [0, s, H / 2 - s * (y0 + y1) / 2]])
    move = lambda img: cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_CUBIC, borderValue=0)
    al = np.clip(move(alpha), 0, 1)[..., None]
    near = cv2.dilate((alpha > .1).astype(np.float32), np.ones((13, 13), np.uint8))
    paint = move((a - old) * cv2.GaussianBlur(near, (0, 0), 4)[..., None])  # soft edges carry over, the old plate does not
    ground = backdrop(GROUND[suit])
    on_ground = np.clip(ground + paint, 0, 255)
    true_colour = np.clip(move(a), 0, 255)
    return Image.fromarray(np.clip(on_ground * (1 - al ** 2) + true_colour * al ** 2, 0, 255).astype(np.uint8))
FIELDS = {10, 15, 31, 38, 39, 40, 41, 42, 43}  # the ground is part of the painting: run it to the card's edge
def field(art):
    a = np.asarray(art).copy()
    h, w = a.shape[:2]
    grey = cv2.cvtColor(a, cv2.COLOR_RGB2GRAY).astype(np.int16)
    mark = (grey - cv2.medianBlur(grey.astype(np.uint8), 31).astype(np.int16) > 28).astype(np.uint8)
    keep = np.zeros_like(mark); keep[int(h * .9):, :int(w * .2)] = 1  # the printed plate number
    a = cv2.inpaint(a, cv2.dilate(mark * keep, np.ones((5, 5), np.uint8)), 5, cv2.INPAINT_TELEA)
    if abs((w / h) / (W / H) - 1) > .03:  # carry the ground on rather than cut the figures
        px, py = max(0, (round(h * W / H) - w) // 2), max(0, (round(w * H / W) - h) // 2)
        rng = np.random.default_rng(h * w)
        ring = np.concatenate([a[:10].reshape(-1, 3), a[-10:].reshape(-1, 3), a[:, :10].reshape(-1, 3), a[:, -10:].reshape(-1, 3)])
        # the ground's own colour, drifting gently as it does along the plate's edge, with matching grain
        low = cv2.copyMakeBorder(a, py, py, px, px, cv2.BORDER_REPLICATE).astype(np.float32)
        low = cv2.GaussianBlur(low, (0, 0), 28)
        low = low * .55 + np.median(ring, axis=0).astype(np.float32) * .45
        flat = a[:, :max(12, w // 12)].astype(np.float32)
        std = float(1.48 * np.median(np.abs(flat - cv2.GaussianBlur(flat, (0, 0), 6))))  # ignores any shape in the strip
        grain = sum(cv2.GaussianBlur(rng.normal(0, 1, low.shape[:2]).astype(np.float32), (0, 0), r) * r for r in (.7, 2.5, 6))
        ground = np.clip(low + (grain / grain.std() * std * 1.1)[..., None], 0, 255)
        inside = np.zeros(low.shape[:2], np.float32)
        fx, fy = (12 if px else 0), (12 if py else 0)
        inside[py + fy:py + h - fy, px + fx:px + w - fx] = 1
        inside = cv2.GaussianBlur(inside, (0, 0), 5)
        whole = np.zeros((*low.shape[:2], 3), np.float32); whole[py:py + h, px:px + w] = a
        hard = np.zeros(low.shape[:2], np.float32); hard[py:py + h, px:px + w] = 1
        inside = (inside * hard)[..., None]
        a = (whole * inside + ground * (1 - inside)).astype(np.uint8)
    im = Image.fromarray(a)
    k = max(W / im.width, H / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.Resampling.LANCZOS)
    x, y = (im.width - W) // 2, (im.height - H) // 2
    return im.crop((x, y, x + W, y + H))
def main(src):
    src = pathlib.Path(src)
    files = {x['title']: x['file'] for x in json.loads((src / 'manifest.json').read_text())['items']}
    entries = json.loads((ROOT / 'tools/decks/meanings/thought-forms-all.json').read_text())
    for n, e in enumerate(entries, 1):
        art = Image.open(src / files[e['title']]).convert('RGB')
        if n in FIELDS | SCENES:  # the cut-out cards need no trim: their ground is dropped anyway
            art = plate(art)
        if n in SCENES:
            k = max(W / art.width, H / art.height)
            p = art.resize((round(art.width * k), round(art.height * k)), Image.Resampling.LANCZOS)
            x, y = (p.width - W) // 2, (p.height - H) // 2
            out = p.crop((x, y, x + W, y + H))
        elif n in FIELDS:
            out = field(art)
        else:
            out = face(art, n, e['suit'])
        ImageDraw.Draw(out).rectangle([14, 14, W - 15, H - 15], outline=(205, 170, 108) if n not in SCENES else (120, 92, 50), width=2)
        out.save(ROOT / f'public/cards/decks/thought-forms/cards/{e["id"]}.webp', 'WEBP', quality=88)
main(sys.argv[1])

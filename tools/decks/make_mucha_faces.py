"""Mucha's Muses: each poster or panel lifted off its paper and photo margins, levelled, and set on one
shared ground with the same gold keyline. Nothing of the artwork is cut.
Usage: python3 tools/decks/make_mucha_faces.py <source dir> [<source dir> ...]   (each has manifest.json)
Run after build_art_oracle.py, which would otherwise put the unmounted scans back.
"""
import json, pathlib, sys
import cv2, numpy as np
from PIL import Image, ImageDraw
ROOT = pathlib.Path(__file__).resolve().parents[2]
W, H, S = 500, 900, 2
# hand-measured printed area (left, top, right, bottom in %) where edge detection keeps paper
BOX = {1: (5.5, 2, 94, 95.5), 2: (4, 2.5, 97, 97.8), 7: (1.2, 2, 99, 97.5), 15: (3.5, 2, 40.6, 98),
       16: (2.2, 2, 40.8, 98), 21: (7.8, 6.5, 92, 95.7), 31: (3.6, 2, 96, 97), 32: (4, 2, 96, 97),
       34: (4.4, 2, 95.6, 97), 46: (5.3, 4, 94.7, 93.8), 47: (5.6, 2.8, 94.7, 91.5)}
SHAPED = {43, 44}  # round: cut along the outline, not to a rectangle
ARCHED = {6}       # round topped
TILTED = {3, 4, 5, 13, 14, 19, 23, 24, 26, 27, 42}  # photographed askew on black: square them up

def detect(a):
    """bounding box of whatever differs from the colour round the edge of the photo"""
    lab = cv2.cvtColor(a, cv2.COLOR_RGB2LAB).astype(np.float32)
    edge = np.concatenate([lab[:3].reshape(-1, 3), lab[-3:].reshape(-1, 3), lab[:, :3].reshape(-1, 3), lab[:, -3:].reshape(-1, 3)])
    m = (np.linalg.norm(lab - np.median(edge, axis=0), axis=2) > 14).astype(np.uint8)
    k = np.ones((max(3, a.shape[1] // 80),) * 2, np.uint8)
    m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_CLOSE, k), cv2.MORPH_OPEN, k)
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    return cv2.boundingRect(max(cs, key=cv2.contourArea))

def shape(a):
    """outline of a non rectangular piece: GrabCut seeded just inside the photo"""
    h, w = a.shape[:2]
    m = np.zeros((h, w), np.uint8)
    cv2.grabCut(a, m, (int(w * .03), int(h * .015), int(w * .94), int(h * .97)), np.zeros((1, 65)), np.zeros((1, 65)), 8, cv2.GC_INIT_WITH_RECT)
    fg = np.isin(m, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8) * 255
    cs, _ = cv2.findContours(fg, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    out = np.zeros_like(fg)
    cv2.drawContours(out, [max(cs, key=cv2.contourArea)], -1, 255, -1)
    return cv2.GaussianBlur(cv2.erode(out, np.ones((3, 3), np.uint8)), (3, 3), 0)

def straighten(a):
    """fit a line to each side where the black surround ends, then warp the four corners square"""
    lit = cv2.morphologyEx((cv2.cvtColor(a, cv2.COLOR_RGB2GRAY) > 48).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    def side(m):  # m: rows run along the side; returns (slope, offset) of the first lit pixel
        t = np.arange(int(len(m) * .04), int(len(m) * .96))
        u = np.array([np.argmax(m[i]) for i in t], np.float64)
        keep = np.ones(len(t), bool)
        for tol in (12, 6, 3, 2):
            k, c = np.polyfit(t[keep], u[keep], 1)
            keep = np.abs(u - (k * t + c) - np.median((u - (k * t + c))[keep])) < tol
        return np.polyfit(t[keep], u[keep], 1)
    h, w = lit.shape
    L, R = side(lit), side(lit[:, ::-1]); T, B = side(lit.T), side(lit.T[:, ::-1])
    left, right = lambda y: L[0] * y + L[1], lambda y: w - 1 - (R[0] * y + R[1])
    top, bottom = lambda x: T[0] * x + T[1], lambda x: h - 1 - (B[0] * x + B[1])
    def cross(vert, horiz, x, y):
        for _ in range(6):
            x = vert(y); y = horiz(x)
        return [x, y]
    q = np.float32([cross(left, top, 0, 0), cross(right, top, w, 0), cross(right, bottom, w, h), cross(left, bottom, 0, h)])
    ww = int(round((np.linalg.norm(q[1] - q[0]) + np.linalg.norm(q[2] - q[3])) / 2))
    hh = int(round((np.linalg.norm(q[3] - q[0]) + np.linalg.norm(q[2] - q[1])) / 2))
    M = cv2.getPerspectiveTransform(q, np.float32([[0, 0], [ww, 0], [ww, hh], [0, hh]]))
    return cv2.warpPerspective(a, M, (ww, hh), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)

def level(a, mask):
    """even out faded and grey scans without shifting hue"""
    y = cv2.cvtColor(a, cv2.COLOR_RGB2GRAY)[mask > 128]
    lo, hi = np.percentile(y, (.6, 99.4))
    g = min(1.35, 228 / max(1, hi - lo))
    lo2 = max(0, lo - 16 / g)
    return np.clip((a.astype(np.float32) - lo2) * g, 0, 255).astype(np.uint8)

def ground():
    c = Image.new('RGB', (W * S, H * S), '#2b2417')
    d = ImageDraw.Draw(c)
    for row in range(H // 14 + 1):
        for col in range(W // 14 + 1):
            x, y = (col * 14 + (7 if row % 2 else 0)) * S, row * 14 * S
            d.ellipse([x - 3, y - 3, x + 3, y + 3], fill='#4a3b22')
    d.rounded_rectangle([20, 20, W * S - 21, H * S - 21], 36, outline='#cda45a', width=8)
    for cx, cy in ((40, 40), (W * S - 40, 40), (40, H * S - 40), (W * S - 40, H * S - 40)):
        d.ellipse([cx - 18, cy - 18, cx + 18, cy + 18], fill='#cda45a')
        d.ellipse([cx - 8, cy - 8, cx + 8, cy + 8], fill='#3f6b63')
    return np.array(c)

def mount(art, mask):
    k = min(444 * S / art.shape[1], 844 * S / art.shape[0])
    size = (round(art.shape[1] * k), round(art.shape[0] * k))
    art = cv2.resize(art, size, interpolation=cv2.INTER_LANCZOS4)
    mask = cv2.resize(mask, size, interpolation=cv2.INTER_LINEAR)
    c = ground()
    full = np.zeros(c.shape[:2], np.uint8)
    x, y = (W * S - size[0]) // 2, (H * S - size[1]) // 2
    full[y:y + size[1], x:x + size[0]] = mask
    hard = (full > 127).astype(np.uint8)
    ring = lambda r: cv2.dilate(hard, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2)) > 0
    c[ring(14)] = (205, 164, 90)   # gold keyline
    c[ring(8)] = (43, 36, 23)      # dark gap
    alpha = full[y:y + size[1], x:x + size[0], None] / 255
    c[y:y + size[1], x:x + size[0]] = (art * alpha + c[y:y + size[1], x:x + size[0]] * (1 - alpha)).astype(np.uint8)
    return Image.fromarray(c).resize((W, H), Image.Resampling.LANCZOS)

def main(dirs):
    files = {x['title']: pathlib.Path(d) / x['file'] for d in dirs for x in json.loads((pathlib.Path(d) / 'manifest.json').read_text())['items']}
    for n, e in enumerate(json.loads((ROOT / 'tools/decks/meanings/mucha-panels-all.json').read_text()), 1):
        a = np.array(Image.open(files[e['title']]).convert('RGB'))
        h, w = a.shape[:2]
        if n in SHAPED:
            mask = shape(a)
            x, y, bw, bh = cv2.boundingRect(mask)
            a, mask = a[y:y + bh, x:x + bw], mask[y:y + bh, x:x + bw]
        elif n in ARCHED:
            x, y, bw, bh = detect(a)
            a = a[y + 2:y + bh - 2, x + 2:x + bw - 2]
            h, w = a.shape[:2]
            mask = np.zeros((h, w), np.uint8)
            cv2.ellipse(mask, (w // 2, w // 2), (w // 2, w // 2), 0, 180, 360, 255, -1, cv2.LINE_AA)
            mask[w // 2:] = 255
        else:
            if n in BOX:
                l, t, r, b = BOX[n]
                a = a[round(h * t / 100):round(h * b / 100), round(w * l / 100):round(w * r / 100)]
            else:
                x, y, bw, bh = detect(a)
                a = a[y:y + bh, x:x + bw]
            if n in TILTED:
                a = straighten(a)
            k = max(2, round(a.shape[1] * .007))  # shave the last sliver of paper
            a = a[k:-k, k:-k]
            mask = np.full(a.shape[:2], 255, np.uint8)
        mount(level(a, mask), mask).save(ROOT / f'public/cards/decks/mucha-panels/cards/{e["id"]}.webp', 'WEBP', quality=88)
main(sys.argv[1:])

#!/usr/bin/env python3
"""The Merian back: her own butterflies and leaves, cut from the deck's plates and set out the same either way up."""
import base64, io, pathlib
import cv2, numpy as np
from PIL import Image, ImageDraw

DECK = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks/merian-insects'
W, H = 1000, 1380
PAPER = np.array((239, 229, 205), np.float32)
GREEN = (47, 74, 52)


def cut(plate, box_min=1200, pick=0):
    """One figure from a plate, its paper matched to the back's paper."""
    a = np.array(Image.open(DECK / f'cards/mi-{plate:02d}.webp').convert('RGB'))
    h, w = a.shape[:2]
    bg = cv2.resize(cv2.GaussianBlur(cv2.dilate(cv2.resize(a, (w // 4, h // 4)), np.ones((15, 15), np.uint8)), (31, 31), 0), (w, h))
    m = ((np.abs(a.astype(int) - bg.astype(int)).sum(2) > 70) * 255).astype(np.uint8)
    m[:12] = 0; m[-12:] = 0; m[:, :20] = 0; m[:, -20:] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    i = sorted(range(1, n), key=lambda i: -st[i, 4])[pick]
    x, y, bw, bh, _ = st[i]
    rgb = a[y:y + bh, x:x + bw].astype(np.float32)
    mask = (lab[y:y + bh, x:x + bw] == i).astype(np.uint8) * 255
    paper = np.median(bg[y:y + bh, x:x + bw].reshape(-1, 3), axis=0)
    rgb = np.clip(rgb * (PAPER / paper), 0, 255)
    # pixels that are still nearly paper go see-through, so no pale fringe shows where figures overlap
    near = np.abs(rgb - PAPER).sum(2)
    alpha = np.clip((near - 18) / 40, 0, 1) * cv2.dilate(mask, np.ones((3, 3), np.uint8)) / 255
    return Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), 'RGBA')


def main():
    plates = {p: cut(p, pick=k) for p, k in ((9, 1), (5, 0))}
    morpho, branch = plates[9], plates[5]
    half = Image.new('RGBA', (W, H), (0, 0, 0, 0))

    def put(img, width, cx, cy, turn=0):
        img = img.resize((width, round(img.height * width / img.width)), Image.Resampling.LANCZOS)
        img = img.rotate(turn, Image.Resampling.BICUBIC, expand=True)
        half.alpha_composite(img, (round(cx - img.width / 2), round(cy - img.height / 2)))

    put(branch, 350, 260, 640, 24)
    put(morpho, 540, 515, 330, -8)
    out = Image.new('RGBA', (W, H), tuple(int(v) for v in PAPER) + (255,))
    out.alpha_composite(half)
    out.alpha_composite(half.rotate(180))
    d = ImageDraw.Draw(out)
    d.rounded_rectangle((30, 30, W - 30, H - 30), radius=26, outline=GREEN, width=10)
    d.rounded_rectangle((52, 52, W - 52, H - 52), radius=14, outline=GREEN, width=3)
    final = out.convert('RGB').resize((700, 966), Image.Resampling.LANCZOS)
    final.save(DECK / 'back-v1.webp', 'WEBP', quality=90)
    jpg = io.BytesIO(); final.save(jpg, 'JPEG', quality=86)
    (DECK / 'back-v1.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" width="500" height="690" viewBox="0 0 500 690">'
                                      f'<image width="500" height="690" href="data:image/jpeg;base64,{base64.b64encode(jpg.getvalue()).decode()}"/></svg>')


if __name__ == '__main__':
    main()

"""Les Roses: every plate on one paper. Each scan's own paper (colour and uneven light) is evened out
to the same cream, and carried to the card edges, so there are no bands.
Usage: python3 tools/decks/make_rose_faces.py <source dir with manifest.json>   (after build_art_oracle.py)
"""
import json, pathlib, sys
import cv2, numpy as np
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parents[2]
D = ROOT / 'public/cards/decks/redoute-roses'
W, H = 500, 700
PAPER = np.float32([240, 232, 212])
def flat_paper(a):
    """the plate with its paper turned into PAPER"""
    h, w = a.shape[:2]
    s = cv2.resize(a, (w // 4, h // 4), interpolation=cv2.INTER_AREA).astype(np.float32)
    # paper is what remains once thin lines and leaves are closed over
    lab = cv2.cvtColor(s.astype(np.uint8), cv2.COLOR_RGB2LAB).astype(np.float32)
    edge = np.concatenate([lab[2:8].reshape(-1, 3), lab[-8:-2].reshape(-1, 3), lab[:, 2:8].reshape(-1, 3), lab[:, -8:-2].reshape(-1, 3)])
    ref = np.median(edge, axis=0)
    near = (np.abs(lab[..., 0] - ref[0]) < 30) & (np.hypot(lab[..., 1] - ref[1], lab[..., 2] - ref[2]) < 9)
    near = cv2.erode(near.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(np.float32)
    sig = s.shape[1] / 14
    num = cv2.GaussianBlur(s * near[..., None], (0, 0), sig)
    den = cv2.GaussianBlur(near, (0, 0), sig)[..., None]
    base = np.median(s[near > 0], axis=0)
    field = np.where(den > .02, num / np.maximum(den, 1e-6), base)
    field = cv2.resize(field.astype(np.float32), (w, h))
    out = a.astype(np.float32) * (PAPER / np.maximum(field, 1))
    # whatever is almost paper becomes exactly paper (keeps grain faint, hides scan seams)
    d = np.abs(out - PAPER).max(axis=2)
    t = np.clip((d - 6) / 14, 0, 1)[..., None]
    return (PAPER * (1 - t) + out * t).clip(0, 255).astype(np.uint8)
def main(src):
    src = pathlib.Path(src)
    files = {x['title']: x['file'] for x in json.loads((src / 'manifest.json').read_text())['items']}
    es = json.loads((ROOT / 'tools/decks/meanings/redoute-roses-all.json').read_text())
    for e in es:
        a = np.asarray(Image.open(src / files[e['title']]).convert('RGB'))
        h, w = a.shape[:2]
        a = a[int(h * .012):int(h * .988), int(w * .016):int(w * .984)]  # scanner and page edges
        a = flat_paper(a)
        im = Image.fromarray(a)
        k = min(W / im.width, H / im.height)
        im = im.resize((round(im.width * k), round(im.height * k)), Image.Resampling.LANCZOS)
        card = Image.new('RGB', (W, H), tuple(int(c) for c in PAPER))
        fade = np.ones((im.height, im.width), np.float32)
        for n in range(14):  # soften the join into the card's paper
            v = n / 14
            fade[n] *= v; fade[-1 - n] *= v; fade[:, n] *= v; fade[:, -1 - n] *= v
        card.paste(im, ((W - im.width) // 2, (H - im.height) // 2), Image.fromarray((fade * 255).astype(np.uint8)))
        card.save(D / f'cards/{e["id"]}.webp', 'WEBP', quality=86)
    print(len(es), 'faces')
main(sys.argv[1])

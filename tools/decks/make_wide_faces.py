"""Faces that fill the card: wide pictures are laid sideways (as on a real card), paper margins come off.
A picture that would lose more than LIMIT of itself to fill the card is shown whole on the deck's ground.
Usage: python3 tools/decks/make_wide_faces.py <deck id> <source dir with manifest.json>
Run after build_art_oracle.py.
"""
import glob, json, pathlib, sys
import cv2, numpy as np
from PIL import Image, ImageFilter
ROOT = pathlib.Path(__file__).resolve().parents[2]
#      ground, loss allowed, margin when shown whole
DECKS = {'halloween-cards': ('#1d1410', .16, 14), 'dore-comedy': ('#14120f', .3, 16),
         'fearsome-creatures': ('#ebe3cd', .06, 18), 'bamberg-apocalypse': ('#3a2018', .13, 14),
         'lambspring': ('#e6dcc2', 0, 22), 'blake-dante': ('#14141c', .16, 14), 'rackham-tales': ('#1c2418', .34, 16)}
# (top, bottom) kept, for the few plates whose printed caption survives the automatic cut
CUT = {('lambspring', 2): (.055, .94), ('lambspring', 11): (.045, .955), ('dore-comedy', 29): (0, .9),
       ('rackham-tales', 14): (0, .925), ('rackham-tales', 15): (0, .925)}
def trim(im):
    a = np.asarray(im).astype(np.float32)
    t, b, l, r = 0, a.shape[0], 0, a.shape[1]
    flat = lambda s: s.std(axis=0).mean() < 9 and s.mean() > 165
    moved = True
    while moved and b - t > a.shape[0] * .5 and r - l > a.shape[1] * .5:
        moved = False
        if flat(a[t, l:r]): t += 1; moved = True
        if flat(a[b - 1, l:r]): b -= 1; moved = True
        if flat(a[t:b, l]): l += 1; moved = True
        if flat(a[t:b, r - 1]): r -= 1; moved = True
    return im.crop((l, t, r, b))
def engraving(im):
    """the picture alone on a printed page: the rows and columns where ink is nearly continuous"""
    g = np.asarray(im.convert('L')).astype(np.float32)
    paper = np.percentile(g, 85)
    k = max(9, im.width // 25) | 1
    dense = (cv2.blur((g < paper - 28).astype(np.float32), (k, k)) > .22).astype(np.uint8)
    dense = cv2.morphologyEx(dense, cv2.MORPH_OPEN, np.ones((k * 2, k * 2), np.uint8))
    cs, _ = cv2.findContours(dense, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    x, y, w, h = cv2.boundingRect(max(cs, key=cv2.contourArea))
    return im.crop((x, y, x + w, y + h)), (w * h) / (im.width * im.height)
def ruled(im):
    """tighten to the engraved border: the outermost long straight dark lines"""
    g = np.asarray(im.convert('L')).astype(np.float32)
    dark = (g < np.percentile(g, 85) - 40).astype(np.uint8)
    h, w = dark.shape
    rows = cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((1, w // 4), np.uint8)).sum(axis=1)
    cols = cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((h // 4, 1), np.uint8)).sum(axis=0)
    ys, xs = np.where(rows > w * .45)[0], np.where(cols > h * .4)[0]
    t, b = (ys[0], ys[-1] + 1) if len(ys) and ys[-1] - ys[0] > h * .6 else (0, h)
    l, r = (xs[0], xs[-1] + 1) if len(xs) and xs[-1] - xs[0] > w * .6 else (0, w)
    return im.crop((int(l), int(t), int(r), int(b)))
def uncaption(im):
    """cut the printed caption and page margin from a plate, and give every plate the same tone"""
    g = np.asarray(im.convert('L')).astype(np.float32)
    h, w = g.shape
    paper = (g > 205).mean(axis=1) > .7
    y = int(h * .75)
    cut = next((i for i in range(y, h - 4) if paper[i:i + 4].all()), h)
    g = g[:cut]
    edge = lambda s: s.std() < 14
    t, b, l, r = 0, g.shape[0], 0, w
    while b - t > h * .6 and edge(g[t, l:r]): t += 1
    while b - t > h * .6 and edge(g[b - 1, l:r]): b -= 1
    while r - l > w * .6 and edge(g[t:b, l]): l += 1
    while r - l > w * .6 and edge(g[t:b, r - 1]): r -= 1
    g = g[t:b, l:r]
    lo, hi = np.percentile(g, (.8, 99.2))
    g = np.clip((g - lo) / max(1, hi - lo), 0, 1)[..., None]
    return Image.fromarray((np.float32([14, 12, 11]) + g * np.float32([228, 220, 204])).astype(np.uint8))
def main(deck, src):
    ground, limit, margin = DECKS[deck]
    src = pathlib.Path(src)
    files = {x['title']: src / x['file'] for x in json.loads((src / 'manifest.json').read_text())['items']}
    g = ROOT / f'tools/decks/meanings/{deck}-all.json'
    es = json.loads((g if g.exists() else ROOT / f'tools/decks/meanings/{deck}.json').read_text())
    es = es if isinstance(es, list) else es['cards']
    D = ROOT / 'public/cards/decks' / deck
    man = json.loads((D / 'manifest.json').read_text())
    W, H = Image.open(sorted(glob.glob(str(D / 'cards/*.webp')))[0]).size
    for i, (e, card) in enumerate(zip(es, man['cards'])):
        im = Image.open(files[e['title']]).convert('RGB')
        if deck == 'lambspring':
            im, part = engraving(im)
            assert .12 < part < .8, (e['title'], part)
            im = ruled(im)
        elif deck == 'dore-comedy':
            im = uncaption(im)
            dx, dy = round(im.width * .016), round(im.height * .016)  # slivers of page left at the edges
            im = im.crop((dx, dy, im.width - dx, im.height - dy))
        else:
            im = trim(im)
        if (deck, i) in CUT:
            t, b = CUT[deck, i]
            im = im.crop((0, int(im.height * t), im.width, int(im.height * b)))
        side = im.width > im.height * 1.12 and deck != 'lambspring'  # its engravings are square
        if side:
            im = im.transpose(Image.Transpose.ROTATE_90)
            card['sideways'] = True
        else:
            card.pop('sideways', None)
        ratio = (im.width / im.height) / (W / H)
        if 1 - min(ratio, 1 / ratio) <= limit:
            k = max(W / im.width, H / im.height)
            p = im.resize((max(W, round(im.width * k)), max(H, round(im.height * k))), Image.Resampling.LANCZOS)
            face = p.crop(((p.width - W) // 2, (p.height - H) // 2, (p.width - W) // 2 + W, (p.height - H) // 2 + H))
        else:
            k = min((W - 2 * margin) / im.width, (H - 2 * margin) / im.height)
            p = im.resize((round(im.width * k), round(im.height * k)), Image.Resampling.LANCZOS)
            face = Image.new('RGB', (W, H), ground)
            face.paste(p, ((W - p.width) // 2, (H - p.height) // 2))
        face.filter(ImageFilter.UnsharpMask(1, 40, 2)).save(D / f'cards/{e["id"]}.webp', 'WEBP', quality=87)
    (D / 'manifest.json').write_text(json.dumps(man, indent=1, ensure_ascii=False) + '\n')
    print(deck, sum(c.get('sideways', False) for c in man['cards']), 'sideways')
main(*sys.argv[1:])

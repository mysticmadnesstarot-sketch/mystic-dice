"""Dulac's Tales: one frame for every card, the engraved border Dulac's Rubáiyát plates came in.
Usage: python3 tools/decks/make_dulac_faces.py <build source dir with manifest.json>
Run after build_art_oracle.py, which would otherwise put the unframed plates back.
"""
import json, pathlib, sys
import numpy as np
from PIL import Image, ImageFilter
ROOT = pathlib.Path(__file__).resolve().parents[2]
W, H = 500, 680
# the frame plate (The Dawn's Call): outer edge and window, as fractions of the scan
OUTER, WINDOW = (.02, .011, .982, .992), (.141, .106, .859, .898)
# where to hold the crop (x, y), for pictures wider than the window
FOCUS = {1: (.25, .5), 3: (.6, .5), 4: (.65, .5), 5: (.55, .5), 7: (.35, .5), 8: (.5, .5), 9: (.55, .5),
         10: (.4, .5), 14: (.45, .5), 15: (.7, .5), 16: (.4, .5)}
def part(im, box): return im.crop((round(box[0] * im.width), round(box[1] * im.height), round(box[2] * im.width), round(box[3] * im.height)))
def trim(im):
    """peel off flat paper or screen margins"""
    a = np.asarray(im).astype(np.float32)
    t, b, l, r = 0, a.shape[0], 0, a.shape[1]
    paper = lambda s: s.std(axis=0).mean() < 11 and s.mean() > 150
    moved = True
    while moved and b - t > a.shape[0] * .5 and r - l > a.shape[1] * .5:
        moved = False
        if paper(a[t, l:r]): t += 1; moved = True
        if paper(a[b - 1, l:r]): b -= 1; moved = True
        if paper(a[t:b, l]): l += 1; moved = True
        if paper(a[t:b, r - 1]): r -= 1; moved = True
    k = max(3, round(a.shape[1] * .008))
    return im.crop((l + k, t + k, r - k, b - k))
def main(src):
    src = pathlib.Path(src)
    files = {x['title']: x['file'] for x in json.loads((src / 'manifest.json').read_text())['items']}
    entries = json.loads((ROOT / 'tools/decks/meanings/dulac-tales-all.json').read_text())
    scan = lambda e: Image.open(src / files[e['title']]).convert('RGB')
    frame = part(scan(entries[16]), OUTER).resize((W, H), Image.Resampling.LANCZOS)
    ow, oh = OUTER[2] - OUTER[0], OUTER[3] - OUTER[1]
    x0, y0 = round((WINDOW[0] - OUTER[0]) / ow * W), round((WINDOW[1] - OUTER[1]) / oh * H)
    x1, y1 = round((WINDOW[2] - OUTER[0]) / ow * W), round((WINDOW[3] - OUTER[1]) / oh * H)
    ww, wh = x1 - x0, y1 - y0
    for n, e in enumerate(entries, 1):
        im = scan(e)
        art = part(im, (.147, .112, .853, .892)) if n >= 17 else trim(im)  # inside its own border, or off its paper
        cw, ch = min(art.width, round(art.height * ww / wh)), min(art.height, round(art.width * wh / ww))
        fx, fy = FOCUS.get(n, (.5, .5))
        x, y = round((art.width - cw) * fx), round((art.height - ch) * fy)
        card = frame.copy()
        card.paste(art.crop((x, y, x + cw, y + ch)).resize((ww, wh), Image.Resampling.LANCZOS), (x0, y0))
        card.save(ROOT / f'public/cards/decks/dulac-tales/cards/{e["id"]}.webp', 'WEBP', quality=88)
    print('window', ww, wh)
main(sys.argv[1])

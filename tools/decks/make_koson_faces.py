"""Crop Koson's prints to the printed area and fill each card with it.
Usage: python3 tools/decks/make_koson_faces.py <build source dir with manifest.json>
Run after build_art_oracle.py, which would otherwise put the paper margins back.
"""
import json, pathlib, sys
from PIL import Image, ImageFilter
ROOT = pathlib.Path(__file__).resolve().parents[2]
W, H = 360, 690
# printed area of each scan in percent: left, top, right, bottom
BOX = '''0,5.6,100,99.5|.5,5,99.5,100|0,4,99.5,100|0,.3,99,99.5|2.5,4.8,100,99.5|0,5.5,99.5,100|0,5.2,100,99.5|0,4.8,100,100
0,0,97,100|0,0,99.5,100|2,6.5,100,100|0,4.5,100,100|.5,4.5,99.5,99.5|.5,6.2,98.5,100|2,6.2,99,100|0,4.8,100,100
2,4.8,100,100|.5,3.8,99.5,99.5|11,1.2,89,99|0,4.8,99,100|1.5,5.5,100,100|0,5,99.5,100|7.5,7,93.5,95.5|0,0,100,100
1.5,4.7,100,100|3.4,.6,97.5,99|0,0,100,100|9.8,7,98.5,99|0,4,100,100|0,5.8,99.5,99.5|0,4.4,100,100|.5,5,100,99.5
1,4.6,100,100|1,.5,98.5,98.8|1.2,.5,98.8,99|0,0,95.5,99.5|0,4.6,100,100|0,4.6,99,99.5|2.5,.3,99.5,99.5|1.5,4.8,100,100
0,5,99.5,99|.5,4.6,99.5,99.5|1,4.3,99,99|0,4.6,100,99.5'''.replace('\n', '|').split('|')
# where to hold the crop when a print is wider or taller than the card: x, y (0 to 1)
FOCUS = {19: (.5, 0), 24: (.25, .5), 27: (.5, .6), 28: (.55, .5), 35: (.35, .5), 36: (.5, 0)}
files = {x['title']: x['file'] for x in json.loads((pathlib.Path(sys.argv[1]) / 'manifest.json').read_text())['items']}
entries = json.loads((ROOT / 'tools/decks/meanings/koson-animals-all.json').read_text())
assert len(entries) == len(BOX)
for n, (entry, box) in enumerate(zip(entries, BOX), 1):
    im = Image.open(pathlib.Path(sys.argv[1]) / files[entry['title']]).convert('RGB')
    l, t, r, b = (float(v) / 100 for v in box.split(','))
    im = im.crop((round(l * im.width), round(t * im.height), round(r * im.width), round(b * im.height)))
    fx, fy = FOCUS.get(n, (.5, .5))
    cw, ch = min(im.width, round(im.height * W / H)), min(im.height, round(im.width * H / W))
    x, y = round((im.width - cw) * fx), round((im.height - ch) * fy)
    face = im.crop((x, y, x + cw, y + ch)).resize((W, H), Image.Resampling.LANCZOS).filter(ImageFilter.UnsharpMask(.8, 45, 2))
    face.save(ROOT / f'public/cards/decks/koson-animals/cards/{entry["id"]}.webp', 'WEBP', quality=88)

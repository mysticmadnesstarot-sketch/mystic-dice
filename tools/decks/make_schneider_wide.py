"""Set Sascha Schneider's wide pictures sideways, edge to edge.
Usage: python3 tools/decks/make_schneider_wide.py /dir/of/original/scans [/more/dirs]
"""
import glob, json, pathlib, sys
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks/sascha-schneider'
# card: (file name part, left, right, top) as fractions of the scan; height follows the 8:5 card
CROPS = {'ss-01': ('Der_Mammon_und_sein', .01, .99, .065), 'ss-07': ('Tod_und_Krieger', 0, 1, .14),
         'ss-09': ('Siegfried_und_Hagen', 0, 1, .155), 'ss-13': ('achilles-and-hercules', 0, 1, .05),
         'ss-20': ('Hohes_Sinnen', .044, 1, 0), 'ss-22': ('Eine_Vision', 0, 1, .12),
         'ss-23': ('Es_ist_vollbracht', 0, 1, .045), 'ss-24': ('Der_Chodem', .028, .972, .03)}
man = json.loads((ROOT / 'manifest.json').read_text())
for card in man['cards']:
    if card['id'] not in CROPS:
        continue
    part, l, r, t = CROPS[card['id']]
    path = next(f for d in sys.argv[1:] for f in sorted(glob.glob(f'{d}/*{part}*')))
    im = Image.open(path).convert('RGB')
    w, h = im.size
    cw = round((r - l) * w); ch = min(round(cw / 1.6), h); cw = round(ch * 1.6)
    x = round(l * w); y = min(round(t * h), h - ch)
    face = im.crop((x, y, x + cw, y + ch)).resize((800, 500), Image.Resampling.LANCZOS)
    face.transpose(Image.Transpose.ROTATE_90).save(ROOT / card['image'], 'WEBP', quality=86)
    card['sideways'] = True
    print(card['id'], path.rsplit('/', 1)[-1][:40], f'{cw}x{ch} of {w}x{h}')
(ROOT / 'manifest.json').write_text(json.dumps(man, ensure_ascii=False, indent=1) + '\n')

"""Rackham in Ink: every drawing on the same paper, at the same margin, inside the same hairline frame.
Wide drawings are laid sideways. Also draws the reversible back from his vine and fox.
Usage: python3 tools/decks/make_rackham_ink.py <source dir with manifest.json>   (after build_art_oracle.py)
"""
import json, pathlib, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
ROOT = pathlib.Path(__file__).resolve().parents[2]
D = ROOT / 'public/cards/decks/rackham-ink'
W, H = 500, 700
PAPER, INK = np.float32([240, 231, 208]), np.float32([28, 24, 20])
def drawing(path):
    """ink strength 0..1, cropped to the drawn area"""
    g = np.asarray(Image.open(path).convert('L')).astype(np.float32)
    lo, hi = np.percentile(g, 1), np.percentile(g, 72)
    a = np.clip((hi - 6 - g) / max(1, hi - 6 - lo), 0, 1)
    ys, xs = np.where((a > .35).sum(axis=1) > 1)[0], np.where((a > .35).sum(axis=0) > 1)[0]
    return Image.fromarray((a[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1] * 255).astype(np.uint8))
def paint(alpha, fg, bg):
    a = np.asarray(alpha).astype(np.float32)[..., None] / 255
    return Image.fromarray((bg * (1 - a) + fg * a).astype(np.uint8))
def back(src, files):
    vine, fox = drawing(src / files['vine']), drawing(src / files['fox'])
    W2, H2 = 720, 1008
    layer = Image.new('L', (W2, H2), 0)
    top = Image.new('L', (W2, H2), 0)
    v = vine.resize((620, round(vine.height * 620 / vine.width)), Image.Resampling.LANCZOS)
    top.paste(v, ((W2 - v.width) // 2, 70))
    f = fox.resize((round(fox.width * 250 / fox.height), 250), Image.Resampling.LANCZOS)
    top.paste(f, ((W2 - f.width) // 2, 70 + v.height + 2))
    layer = Image.fromarray(np.maximum(np.asarray(top), np.asarray(top)[::-1, ::-1]))
    card = paint(layer, np.float32([232, 222, 196]), np.float32([34, 48, 31]))
    d = ImageDraw.Draw(card)
    d.rectangle((26, 26, W2 - 27, H2 - 27), outline=(232, 222, 196), width=3)
    card.save(D / 'back-v1.webp', 'WEBP', quality=88)
def main(src):
    src = pathlib.Path(src)
    files = {x['title']: x['file'] for x in json.loads((src / 'manifest.json').read_text())['items']}
    es = json.loads((ROOT / 'tools/decks/meanings/rackham-ink-all.json').read_text())
    man = json.loads((D / 'manifest.json').read_text())
    for e, card in zip(es, man['cards']):
        a = drawing(src / files[e['title']])
        if a.width > a.height * 1.12:
            a = a.transpose(Image.Transpose.ROTATE_90); card['sideways'] = True
        k = min(430 / a.width, 630 / a.height)
        a = a.resize((round(a.width * k), round(a.height * k)), Image.Resampling.LANCZOS)
        page = Image.new('L', (W, H), 0)
        page.paste(a, ((W - a.width) // 2, (H - a.height) // 2))
        face = paint(page, INK, PAPER)
        ImageDraw.Draw(face).rectangle((18, 18, W - 19, H - 19), outline=(92, 78, 58), width=2)
        face.filter(ImageFilter.UnsharpMask(1, 40, 2)).save(D / f'cards/{e["id"]}.webp', 'WEBP', quality=88)
    (D / 'manifest.json').write_text(json.dumps(man, indent=1, ensure_ascii=False) + '\n')
    back(src, json.loads((src / 'back.json').read_text()))
    print('rackham-ink', len(es))
main(sys.argv[1])

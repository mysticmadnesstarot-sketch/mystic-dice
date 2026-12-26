"""The Koson's Creatures card back: Koson's own "Cherry on a Moonlit Night" (1932, public domain), which is not
one of the deck's faces, in a narrow indigo border.
Usage: python3 tools/decks/make_koson_back.py <source dir with manifest.json>
"""
import json, pathlib, sys
from PIL import Image, ImageDraw, ImageFilter
ROOT = pathlib.Path(__file__).resolve().parents[2]
W, H, S = 360, 690, 2
def main(src):
    src = pathlib.Path(src)
    it = next(x for x in json.loads((src / 'manifest.json').read_text())['items'] if 'cherry-on-a-moonlit-night' in x['title'])
    im = Image.open(src / it['file']).convert('RGB')
    im = im.crop((int(im.width * .03), int(im.height * .03), int(im.width * .97), int(im.height * .97)))
    iw, ih = (W - 28) * S, (H - 28) * S
    k = max(iw / im.width, ih / im.height)
    p = im.resize((round(im.width * k), round(im.height * k)), Image.Resampling.LANCZOS).filter(ImageFilter.UnsharpMask(1.6, 60, 2))
    x, y = (p.width - iw) // 2, (p.height - ih) // 2
    c = Image.new('RGB', (W * S, H * S), '#14233f')
    c.paste(p.crop((x, y, x + iw, y + ih)), (14 * S, 14 * S))
    ImageDraw.Draw(c).rectangle([14 * S - 5, 14 * S - 5, (W - 14) * S + 4, (H - 14) * S + 4], outline='#d8bd7c', width=4)
    c.save(ROOT / 'public/cards/decks/koson-animals/back-v5.webp', 'WEBP', quality=90)
main(sys.argv[1])

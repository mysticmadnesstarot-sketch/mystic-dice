"""Import The Cloisters Playing Cards (South Netherlandish, c. 1475-80; Met CC0 photos via Wikimedia Commons).
Usage: python3 tools/decks/build_cloisters.py /dir/from/the/zip   (files named Rank-Suit-DPnumber.jpg)
The back is drawn by make_art_backs.py.
"""
import json, sys, pathlib, urllib.parse
from PIL import Image, ImageDraw, ImageFilter
ROOT = pathlib.Path(__file__).resolve().parents[2]
DID = 'cloisters-1475'
OUT = ROOT / 'public/cards/decks' / DID
RIGHTS = 'Historical artwork; Met photograph released CC0, via Wikimedia Commons.'
CREDIT = 'The Cloisters Playing Cards, South Netherlandish, c. 1475-80. The Metropolitan Museum of Art, The Cloisters Collection (CC0).'
SUITS = ['Collars', 'Horns', 'Nooses', 'Tethers']
RANKS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Knave', 'Queen', 'King']
NAMES = ['Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Knave', 'Queen', 'King']
W, H = 500, 940
MAT = (58, 40, 30)


def outline(im):
    """The card is an oval on black cloth: keep its largest light region."""
    small = im.convert('L').point(lambda v: 255 if v > 55 else 0).filter(ImageFilter.MedianFilter(5))
    fill = small.copy()
    for x, y in [(0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1), (im.width // 2, 0), (0, im.height // 2), (im.width - 1, im.height // 2), (im.width // 2, im.height - 1)]:
        if fill.getpixel((x, y)) == 0:
            ImageDraw.floodfill(fill, (x, y), 128)
    mask = fill.point(lambda v: 0 if v == 128 else 255).filter(ImageFilter.MinFilter(3))
    return mask, mask.getbbox()


def face(path):
    im = Image.open(path).convert('RGB')
    mask, box = outline(im)
    im, mask = im.crop(box), mask.crop(box)
    out = Image.new('RGB', im.size, MAT)
    out.paste(im, (0, 0), mask.filter(ImageFilter.GaussianBlur(.8)))
    canvas = Image.new('RGB', (W, H), MAT)
    out = out.resize((W - 16, H - 16), Image.Resampling.LANCZOS)
    canvas.paste(out, (8, 8))
    return canvas


def main(src):
    src = pathlib.Path(src)
    meanings = json.loads((ROOT / 'tools/decks/meanings' / f'{DID}-all.json').read_text())
    sources = json.loads((ROOT / 'tools/decks/cloisters-sources.json').read_text())
    urls = {name: url for name, url in sources}
    (OUT / 'cards').mkdir(parents=True, exist_ok=True)
    cards = []
    for suit in SUITS:
        for n, rank in enumerate(RANKS, 1):
            found = sorted(src.glob(f'{rank}-{suit}-*.jpg'))
            path = found[0]  # the lower DP number is the face; the higher is the blank verso
            cid = f'cl-{suit.lower()}-{n:02d}'
            face(path).save(OUT / 'cards' / f'{cid}.webp', 'WEBP', quality=84)
            thumb = urls[path.name]
            title = urllib.parse.unquote(thumb.rsplit('/', 1)[1].removeprefix('500px-'))
            cards.append(dict(id=cid, name=f'{NAMES[n - 1]} of {suit}', arcana='oracle', suit=suit.lower(), suitName=suit, rank=n,
                              shortLabel={1: 'A', 11: 'Kn', 12: 'Q', 13: 'K'}.get(n, str(n)), image=f'cards/{cid}.webp', rights=RIGHTS,
                              source='https://commons.wikimedia.org/wiki/File:' + urllib.parse.quote(title), meaning=meanings[cid]))
    assert len(cards) == 52
    manifest = dict(schemaVersion=1, id=DID, name='The Cloisters Playing Cards', subtitle='South Netherlandish · c. 1475 · 52 cards',
                    creator='Unknown, South Netherlandish workshop', description='A 15th-century hunting deck: collars, horns, nooses and tethers.',
                    cardCount=52, dimensionsMm=dict(width=70, height=132, thickness=.5), edgeColor='#d9c7a3', artworkLicense=RIGHTS, credit=CREDIT,
                    back=dict(image='back-v3.webp', rights='Original MMTC design, not an archival back'),
                    about=dict(byline='South Netherlandish · c. 1475-80', history=[
                        'These 52 oval cards, now at The Met Cloisters, are regarded as the oldest complete deck of ordinary playing cards known. Their four suits are pieces of hunting gear: dog collars, hunting horns, game nooses and dog tethers.',
                        'They were made as playing cards. When used for divination, the suit sets the arena and the rank shows how much is at play, which makes a spread quick to read. The original versos are blank; the patterned back is an MMTC design.']),
                    cards=cards)
    (OUT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n')
    print(DID, len(cards))


if __name__ == '__main__':
    main(sys.argv[1])

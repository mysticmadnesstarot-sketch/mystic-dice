"""Import The Cloisters Playing Cards (South Netherlandish, c. 1475-80; Met CC0 photos via Wikimedia Commons).
Usage: python3 tools/decks/build_cloisters.py /dir/from/the/zip   (files named Rank-Suit-DPnumber.jpg)
Also draws the back: an original block print using the four suit emblems cut from the aces.
"""
import json, sys, pathlib, random, urllib.parse
from PIL import Image, ImageDraw, ImageFilter, ImageChops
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


def emblem(path):
    """Cut the single pip from an ace: everything clearly darker or redder than the paper."""
    im = Image.open(path).convert('RGB')
    w, h = im.size
    mid = im.crop((int(w * .27), int(h * .25), int(w * .73), int(h * .75)))
    paper = Image.new('RGB', mid.size, tuple(sorted(c)[len(c) // 2] for c in zip(*mid.resize((40, 40)).getdata())))
    diff = ImageChops.difference(mid, paper).convert('L').point(lambda v: 255 if v > 30 else 0).filter(ImageFilter.MedianFilter(5))
    box = diff.getbbox()
    art = mid.crop(box).convert('RGBA')
    art.putalpha(diff.crop(box).filter(ImageFilter.GaussianBlur(.7)))
    return art


def back(src, aces):
    S = 2
    bw, bh = W * S, H * S
    blue, deep, cream, red = (32, 55, 74), (20, 36, 50), (232, 214, 176), (156, 58, 40)
    im = Image.new('RGB', (bw, bh), blue); d = ImageDraw.Draw(im)
    step = 62 * S
    for k in range(-30, 40):
        d.line([(k * step, 0), (k * step + bh * .58, bh)], fill=deep, width=3 * S)
        d.line([(k * step, 0), (k * step - bh * .58, bh)], fill=deep, width=3 * S)
    for j in range(20):
        for i in range(10):
            x, y = i * step + (step / 2 if j % 2 else 0), j * step / .58 / 2
            d.ellipse([x - 4 * S, y - 4 * S, x + 4 * S, y + 4 * S], fill=(108, 128, 138))
    d.rounded_rectangle([16 * S, 16 * S, bw - 16 * S, bh - 16 * S], radius=150 * S, outline=cream, width=9 * S)
    d.rounded_rectangle([34 * S, 34 * S, bw - 34 * S, bh - 34 * S], radius=134 * S, outline=red, width=5 * S)
    for (x, y, turned, path) in [(250, 215, False, aces[0]), (135, 470, False, aces[1]), (365, 470, True, aces[2]), (250, 725, True, aces[3])]:
        x, y, r = x * S, y * S, 100 * S
        d.ellipse([x - r, y - r, x + r, y + r], fill=cream, outline=red, width=8 * S)
        d.ellipse([x - r + 14 * S, y - r + 14 * S, x + r - 14 * S, y + r - 14 * S], outline=deep, width=3 * S)
        art = emblem(path)
        k = 130 * S / max(art.size)
        art = art.resize((round(art.width * k), round(art.height * k)), Image.Resampling.LANCZOS)
        if turned:
            art = art.rotate(180)
        im.paste(art, (x - art.width // 2, y - art.height // 2), art)
    rnd = random.Random(1475)
    noise = Image.frombytes('L', (bw // 4, bh // 4), bytes(rnd.getrandbits(8) for _ in range((bw // 4) * (bh // 4))))
    wear = noise.resize((bw, bh), Image.Resampling.BILINEAR).point(lambda v: 60 if v > 200 else 0)
    im = Image.composite(Image.new('RGB', (bw, bh), (205, 188, 155)), im, wear)
    im.resize((W, H), Image.Resampling.LANCZOS).save(OUT / 'back.webp', 'WEBP', quality=88)


def main(src):
    src = pathlib.Path(src)
    meanings = json.loads((ROOT / 'tools/decks/meanings' / f'{DID}-all.json').read_text())
    sources = json.loads((ROOT / 'tools/decks/cloisters-sources.json').read_text())
    urls = {name: url for name, url in sources}
    (OUT / 'cards').mkdir(parents=True, exist_ok=True)
    cards, aces = [], []
    for suit in SUITS:
        for n, rank in enumerate(RANKS, 1):
            found = sorted(src.glob(f'{rank}-{suit}-*.jpg'))
            path = found[0]  # the lower DP number is the face; the higher is the blank verso
            if n == 1:
                aces.append(path)
            cid = f'cl-{suit.lower()}-{n:02d}'
            face(path).save(OUT / 'cards' / f'{cid}.webp', 'WEBP', quality=84)
            thumb = urls[path.name]
            title = urllib.parse.unquote(thumb.rsplit('/', 1)[1].removeprefix('500px-'))
            cards.append(dict(id=cid, name=f'{NAMES[n - 1]} of {suit}', arcana='oracle', suit=suit.lower(), suitName=suit, rank=n,
                              shortLabel={1: 'A', 11: 'Kn', 12: 'Q', 13: 'K'}.get(n, str(n)), image=f'cards/{cid}.webp', rights=RIGHTS,
                              source='https://commons.wikimedia.org/wiki/File:' + urllib.parse.quote(title), meaning=meanings[cid]))
    assert len(cards) == 52
    back(src, aces)
    manifest = dict(schemaVersion=1, id=DID, name='The Cloisters Playing Cards', subtitle='South Netherlandish · c. 1475 · 52 cards',
                    creator='Unknown, South Netherlandish workshop', description='A 15th-century hunting deck: collars, horns, nooses and tethers.',
                    cardCount=52, dimensionsMm=dict(width=70, height=132, thickness=.5), edgeColor='#d9c7a3', artworkLicense=RIGHTS, credit=CREDIT,
                    back=dict(image='back.webp', rights="Original MMTC design using the deck's suit emblems, not an archival back"),
                    about=dict(byline='South Netherlandish · c. 1475-80', history=[
                        'These 52 oval cards, now at The Met Cloisters, are regarded as the oldest complete deck of ordinary playing cards known. Their four suits are pieces of hunting gear: dog collars, hunting horns, game nooses and dog tethers.',
                        'They were made as playing cards, not for divination. The readings here are contemporary reflection prompts built on each suit and rank. The original versos are blank; the patterned back is an MMTC design.']),
                    cards=cards)
    (OUT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n')
    print(DID, len(cards))


if __name__ == '__main__':
    main(sys.argv[1])

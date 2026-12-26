"""Build an oracle from the plates of a public domain book.
Usage: python3 tools/decks/build_plates.py <deck-id> /dir/with/page/images
Reads tools/decks/meanings/<deck-id>.json (deck details and, per book page, the image file
and crop box) and <deck-id>.txt (one card per line). Wide pictures are printed sideways.
The page images are downloads and are not kept in the repo.
"""
import json, pathlib, sys
from PIL import Image, ImageStat
Image.MAX_IMAGE_PIXELS = None
ROOT = pathlib.Path(__file__).resolve().parents[2]
DATA = ROOT / 'tools/decks/meanings'


def face(src, plate):
    im = Image.open(src / plate['file']).convert('RGB').crop(plate['box'])
    if plate.get('turn') == 'cw':  # a wide plate bound sideways in the book
        im = im.transpose(Image.Transpose.ROTATE_270)
    w, h = im.size
    edge = Image.new('RGB', (w, 8))
    edge.paste(im.crop((0, 0, w, 4)), (0, 0)); edge.paste(im.crop((0, h - 4, w, h)), (0, 4))
    mat = tuple(ImageStat.Stat(edge).median)
    wide = w > h * 1.15
    W, H = (800, 600) if wide else (600, 800)
    s = min((W - 30) / w, (H - 30) / h)
    im = im.resize((round(w * s), round(h * s)), Image.Resampling.LANCZOS)
    card = Image.new('RGB', (W, H), mat)
    card.paste(im, ((W - im.width) // 2, (H - im.height) // 2))
    return (card.transpose(Image.Transpose.ROTATE_90) if wide else card), wide


def main(deck, src):
    meta = json.loads((DATA / f'{deck}.json').read_text())
    out = ROOT / 'public/cards/decks' / deck
    (out / 'cards').mkdir(parents=True, exist_ok=True)
    cards, suit, suit_name, rank, suits = [], None, None, 0, 0
    for line in (DATA / f'{deck}.txt').read_text().splitlines():
        if not line.strip() or line.startswith('#'):
            continue
        if line.startswith('='):
            suits += 1
            suit, suit_name, rank = f's{suits:02d}', line[1:].strip(), 0
            continue
        page, name, up, rev, context, upright, reversed_ = line.split('|')
        rank += 1
        n = len(cards) + 1
        cid = f"{meta['prefix']}-{n:02d}"
        im, wide = face(pathlib.Path(src), meta['plates'][page])
        im.save(out / 'cards' / f'{cid}.webp', 'WEBP', quality=80)
        card = dict(id=cid, name=name, arcana='oracle', suit=suit, suitName=suit_name, rank=rank, shortLabel=str(n),
                    image=f'cards/{cid}.webp', rights=meta['rights'], source=meta['source'],
                    meaning=dict(context=context, keywordsUp=up.split(';'), keywordsRev=rev.split(';'),
                                 upright=upright, reversed=reversed_))
        if wide:
            card['sideways'] = True
        cards.append(card)
    keys = ('name', 'creator', 'description', 'edgeColor', 'credit', 'about')
    manifest = dict(schemaVersion=1, id=deck, **{k: meta[k] for k in keys}, subtitle=meta['subtitle'].format(n=len(cards)),
                    cardCount=len(cards), dimensionsMm=dict(width=70, height=93, thickness=.5),
                    artworkLicense='Public domain historical artwork.',
                    back=dict(image='back-v2.webp' if (out / 'back-v2.webp').exists() else 'back-v1.webp', rights='Original MMTC design, not an archival back'), cards=cards)
    (out / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n')
    print(deck, 'cards', len(cards), 'sideways', sum(1 for c in cards if c.get('sideways')))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])

"""Build the Seals & Spirits oracle from two public domain sources.
Usage: python3 tools/decks/build_seals.py /dir/with/the/source/pages
Pages: magus-pNN.jpg (Science History Institute scan, page image NN) and cyp-*.png
(Wellcome MS 2000 page images). Wide pictures are printed sideways on the card.
"""
import json, pathlib, sys
from PIL import Image, ImageDraw, ImageStat
Image.MAX_IMAGE_PIXELS = None
ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/cards/decks/seals-and-spirits'
MAGUS = ('https://digital.sciencehistory.org/works/mnmbdim', 'Public Domain Mark (Science History Institute scan of 1801 engravings).')
CYP = ('https://wellcomecollection.org/works/u3hfe4m2', 'Public Domain Mark (Wellcome Collection, late 18th-century manuscript).')
SUITS = {'spirits': 'Spirits', 'kings': 'The Four Kings', 'key': 'The Key', 'planets': 'Planetary Seals', 'work': 'The Work'}
# Box coordinates are in pixels of the page scaled to this width: magus 800, cyp 900, kings 2000.
# Each entry holds id, suit, name, page, width, box, meaning and optionally erase and sideways.
CARDS = json.loads((ROOT / 'tools/decks/meanings/seals-and-spirits.json').read_text())


def face(src, c):
    im = Image.open(src / c['page']).convert('RGB')
    k = im.width / c['width']
    box = [round(v * k) for v in c['box']]
    draw = ImageDraw.Draw(im)
    for e in c.get('erase', []):  # a neighbouring caption that falls inside the crop
        r = [round(v * k) for v in e]
        ring = im.crop((r[0], r[3], r[2], r[3] + 12))
        draw.rectangle(r, fill=tuple(ImageStat.Stat(ring).median))
    im = im.crop(box)
    w, h = im.size
    edge = Image.new('RGB', (w, 16))
    edge.paste(im.crop((0, 0, w, 8)), (0, 0)); edge.paste(im.crop((0, h - 8, w, h)), (0, 8))
    mat = tuple(ImageStat.Stat(edge).median)
    W, H = (800, 600) if c.get('sideways') else (600, 800)
    s = min((W - 36) / w, (H - 36) / h)
    im = im.resize((round(w * s), round(h * s)), Image.Resampling.LANCZOS)
    card = Image.new('RGB', (W, H), mat)
    card.paste(im, ((W - im.width) // 2, (H - im.height) // 2))
    return card.transpose(Image.Transpose.ROTATE_90) if c.get('sideways') else card


def main(src):
    (OUT / 'cards').mkdir(parents=True, exist_ok=True)
    cards, rank = [], {}
    for n, c in enumerate(CARDS, 1):
        face(pathlib.Path(src), c).save(OUT / 'cards' / f"{c['id']}.webp", 'WEBP', quality=84)
        rank[c['suit']] = rank.get(c['suit'], 0) + 1
        source, rights = MAGUS if c['page'].startswith('magus') else CYP
        entry = dict(id=c['id'], name=c['name'], arcana='oracle', suit=c['suit'], suitName=SUITS[c['suit']], rank=rank[c['suit']],
                     shortLabel=str(n), image=f"cards/{c['id']}.webp", rights=rights, source=source, meaning=c['meaning'])
        if c.get('sideways'):
            entry['sideways'] = True
        cards.append(entry)
    manifest = dict(schemaVersion=1, id='seals-and-spirits', name='Seals & Spirits', subtitle=f'Old grimoires · {len(cards)} cards',
                    creator='Francis Barrett, and the painter of a Cyprianus manuscript',
                    description='Protective seals and old spirits from two books of magic.', cardCount=len(cards),
                    dimensionsMm=dict(width=70, height=93, thickness=.5), edgeColor='#3a2430',
                    artworkLicense='Public domain historical artwork.',
                    credit='Francis Barrett, The Magus, 1801 (courtesy of Science History Institute) and Clavis Inferni, late 18th century (Wellcome Collection). Public domain.',
                    back=dict(image='back-v1.webp', rights='Original MMTC design, not an archival back'),
                    about=dict(byline='The Magus, 1801 · Clavis Inferni, late 1700s', history=[
                        'Two books meet here. In 1801 Francis Barrett published The Magus in London, gathering older Renaissance magic, much of it from Cornelius Agrippa, and adding colored heads of fallen spirits that he drew himself.',
                        'The other is a small hand-painted manuscript called Clavis Inferni, the Key of Hell, signed with the name of Cyprian, a legendary sorcerer who became a saint. It mixes Latin, Hebrew and secret alphabets, with seals and four spirit kings.',
                        'Most of this was made for protection as much as for calling anything up: circles to stand inside, names to lean on, metals and days to choose with care. We read each spirit as a habit you can name and handle, and each seal as something that steadies you. The readings are ours.']),
                    cards=cards)
    (OUT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n')
    print('cards', len(cards))


if __name__ == '__main__':
    main(sys.argv[1])

"""Import plates from Ernst Haeckel's Kunstformen der Natur (1899-1904; public domain, via Wikimedia Commons).
Usage: python3 tools/decks/build_haeckel.py /dir/from/the/zip
The back is drawn by make_art_backs.py.
"""
import json, sys, pathlib, urllib.parse
from PIL import Image, ImageStat
ROOT = pathlib.Path(__file__).resolve().parents[2]
DID = 'haeckel-forms'
OUT = ROOT / 'public/cards/decks' / DID
RIGHTS = 'Public domain plate by Ernst Haeckel (died 1919), 1899-1904; scan via Wikimedia Commons.'
CREDIT = 'Ernst Haeckel, Kunstformen der Natur, 1899-1904. Public domain, via Wikimedia Commons.'
SUITS = {'drifters': 'Drifters', 'reef': 'Reef', 'lights': 'Small Lights', 'grove': 'Grove'}
W, H = 500, 710
# The book-page scans carry a paper margin and caption: keep only the printed plate (fractions of the page).
CROP = {'tafel-28.jpg': (.07, .092, .89, .892), 'tafel-37.jpg': (.062, .08, .887, .89), 'tafel-46.jpg': (.06, .082, .89, .892),
        'tafel-98.jpg': (.064, .09, .895, .89), 'tafel-99.jpg': (.07, .082, .897, .888)}


def face(path):
    im = Image.open(path).convert('RGB')
    if path.name in CROP:
        l, t, r, b = CROP[path.name]
        im = im.crop((round(l * im.width), round(t * im.height), round(r * im.width), round(b * im.height)))
    edge = Image.new('RGB', (im.width * 2, 2))
    edge.paste(im.crop((0, 1, im.width, 3)), (0, 0)); edge.paste(im.crop((0, im.height - 3, im.width, im.height - 1)), (im.width, 0))
    mat = tuple(ImageStat.Stat(edge).median)
    k = min(W / im.width, H / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.Resampling.LANCZOS)
    canvas = Image.new('RGB', (W, H), mat)
    canvas.paste(im, ((W - im.width) // 2, (H - im.height) // 2))
    return canvas


def main(src):
    src = pathlib.Path(src)
    entries = json.loads((ROOT / 'tools/decks/meanings' / f'{DID}-all.json').read_text())
    urls = dict(json.loads((ROOT / 'tools/decks/haeckel-sources.json').read_text()))
    (OUT / 'cards').mkdir(parents=True, exist_ok=True)
    cards, rank = [], {}
    for x in entries:
        face(src / x['file']).save(OUT / 'cards' / f"{x['id']}.webp", 'WEBP', quality=82)
        title = urllib.parse.unquote(urls[x['file']].rsplit('/', 1)[1].removeprefix('500px-'))
        rank[x['suit']] = rank.get(x['suit'], 0) + 1
        cards.append(dict(id=x['id'], name=x['name'], arcana='oracle', suit=x['suit'], suitName=SUITS[x['suit']], rank=rank[x['suit']],
                          shortLabel=str(int(x['id'][3:])), image=f"cards/{x['id']}.webp", rights=RIGHTS,
                          source='https://commons.wikimedia.org/wiki/File:' + urllib.parse.quote(title), meaning=x['meaning']))
    manifest = dict(schemaVersion=1, id=DID, name='Forms in Nature', subtitle=f'Ernst Haeckel · 1899–1904 · {len(cards)} plates',
                    creator='Ernst Haeckel', description='An oracle of jellyfish, reefs, tiny glass skeletons and forest floors.',
                    cardCount=len(cards), dimensionsMm=dict(width=70, height=100, thickness=.5), edgeColor='#0f3035', artworkLicense=RIGHTS, credit=CREDIT,
                    back=dict(image='back-v3.webp', rights='Original MMTC design, not an archival back'),
                    about=dict(byline='Ernst Haeckel · 1899–1904', history=[
                        'Ernst Haeckel, a German zoologist, published Kunstformen der Natur in parts between 1899 and 1904: 100 plates showing the symmetry of living things, from jellyfish to mosses.',
                        'Haeckel drew these as natural history. When used for divination, their shapes invite slow looking: symmetry, branching, shelter and growth. Our readings follow those patterns back to your question.']),
                    cards=cards)
    (OUT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n')
    print(DID, len(cards))


if __name__ == '__main__':
    main(sys.argv[1])

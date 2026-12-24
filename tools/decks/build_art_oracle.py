"""Import a public-domain art series as an oracle deck from a download-page zip.
Usage: python3 tools/decks/build_art_oracle.py <deck-id> /dir/from/the/zip
The zip's manifest.json supplies each image's title, page and licence. The back is drawn by make_art_backs.py.
"""
import json, sys, pathlib
from PIL import Image, ImageStat
ROOT = pathlib.Path(__file__).resolve().parents[2]
DECKS = {
    'splendor-solis': dict(
        name='Splendor Solis', subtitle='Alchemical paintings · 16th century', creator='Unknown illuminators, after Salomon Trismosin',
        description='An oracle of change, drawn from the painted stages of the alchemists’ Great Work.', size=(500, 730), mm=(70, 102), edge='#6d4b12',
        suits={'work': 'The Work', 'vessels': 'Seven Vessels', 'suns': 'Completion'},
        rights='Public domain 16th-century manuscript painting; reproduction via Wikimedia Commons.',
        credit='Splendor Solis, chiefly British Library Harley MS 3469 (1582). Public domain, via Wikimedia Commons.',
        byline='Splendor Solis · 16th century',
        history=['Splendor Solis is an illuminated alchemical treatise, traditionally ascribed to the legendary Salomon Trismosin. Its best-known copy, British Library Harley MS 3469, is dated 1582; 19 of these cards come from it and three from other copies.',
                 'The paintings illustrate alchemy, not fortune telling. The card names and readings are contemporary reflection prompts drawn from what each painting shows.']),
    'blake-job': dict(
        name='The Book of Job', subtitle='William Blake · 1826', creator='William Blake',
        description='An oracle of loss, argument and repair from Blake’s engravings.', size=(500, 640), mm=(80, 102), edge='#2a2622',
        suits={'blessing': 'Before', 'trial': 'The Trial', 'questioning': 'The Argument', 'answer': 'The Answer'},
        rights='Public domain engraving by William Blake (died 1827); reproduction via Wikimedia Commons.',
        credit='William Blake, Illustrations of the Book of Job, 1826. Public domain, via Wikimedia Commons.',
        byline='William Blake · 1826',
        history=['William Blake engraved Illustrations of the Book of Job late in life: a title page and 21 plates, each framed with lines of scripture and drawn ornament. The set was published in 1826.',
                 'Blake made a visual reading of a biblical story, not a divination deck. The card names and readings are contemporary reflection prompts drawn from what each plate shows.']),
    'yoshitoshi-ghosts': dict(
        name='Thirty-Six Ghosts', subtitle='Yoshitoshi · 1889–1892', creator='Tsukioka Yoshitoshi',
        description='A ghost-story oracle from Yoshitoshi’s last great woodblock series.', size=(500, 740), mm=(70, 104), edge='#1d1a1d',
        suits={'spirits': 'Spirits', 'restless': 'The Restless', 'courage': 'Courage', 'wonders': 'Wonders'},
        rights='Public domain woodblock print by Tsukioka Yoshitoshi (died 1892); reproduction via Wikimedia Commons.',
        credit='Tsukioka Yoshitoshi, New Forms of Thirty-Six Ghosts, 1889-1892. Public domain, via Wikimedia Commons.',
        byline='Tsukioka Yoshitoshi · 1889–1892',
        history=['New Forms of Thirty-Six Ghosts was Yoshitoshi’s last great series, published from 1889 and completed around his death in 1892. It draws on ghost stories, legends and theatre.',
                 'The prints illustrate stories, not divination. The card names and readings are contemporary reflection prompts drawn from what each print shows.']),
    'redoute-roses': dict(
        name='Les Roses', subtitle='Redouté · 1817–1824', creator='Pierre-Joseph Redouté',
        description='A rose oracle from Redouté’s botanical plates.', size=(500, 700), mm=(70, 98), edge='#6b2f3d',
        suits={'blush': 'Blush', 'crimson': 'Crimson', 'pale': 'White and Gold'},
        rights='Public domain botanical plate after Pierre-Joseph Redouté (died 1840); reproduction via Wikimedia Commons.',
        credit='Pierre-Joseph Redouté, Les Roses, 1817-1824. Public domain or CC0, via Wikimedia Commons.',
        byline='Pierre-Joseph Redouté · 1817–1824',
        history=['Pierre-Joseph Redouté painted roses for Les Roses, published in Paris between 1817 and 1824 with text by the botanist Claude-Antoine Thory. Engravers turned his watercolors into color plates.',
                 'The plates are botanical illustration, not divination. The English card names are our own, loosely following the roses pictured, and the readings are contemporary reflection prompts.']),
}


def face(path, W, H):
    im = Image.open(path).convert('RGB')
    edge = Image.new('RGB', (im.width * 2, 2))
    edge.paste(im.crop((0, 1, im.width, 3)), (0, 0)); edge.paste(im.crop((0, im.height - 3, im.width, im.height - 1)), (im.width, 0))
    mat = tuple(ImageStat.Stat(edge).median)
    if max(mat) < 40:  # a black scanner surround, not part of the print
        im = im.crop(im.convert('L').point(lambda v: 255 if v > 60 else 0).getbbox())
        mat = (239, 230, 208)
    k = min(W / im.width, H / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.Resampling.LANCZOS)
    canvas = Image.new('RGB', (W, H), mat)
    canvas.paste(im, ((W - im.width) // 2, (H - im.height) // 2))
    return canvas


def main(did, src):
    d, src = DECKS[did], pathlib.Path(src)
    out = ROOT / 'public/cards/decks' / did
    entries = json.loads((ROOT / 'tools/decks/meanings' / f'{did}-all.json').read_text())
    found = {x['title']: x for x in json.loads((src / 'manifest.json').read_text())['items']}
    (out / 'cards').mkdir(parents=True, exist_ok=True)
    cards, rank = [], {}
    for n, x in enumerate(entries, 1):
        item = found[x['title']]
        face(src / item['file'], *d['size']).save(out / 'cards' / f"{x['id']}.webp", 'WEBP', quality=82)
        rank[x['suit']] = rank.get(x['suit'], 0) + 1
        cards.append(dict(id=x['id'], name=x['name'], arcana='oracle', suit=x['suit'], suitName=d['suits'][x['suit']], rank=rank[x['suit']],
                          shortLabel=str(n), image=f"cards/{x['id']}.webp", rights=d['rights'], source=item['page'], meaning=x['meaning']))
    manifest = dict(schemaVersion=1, id=did, name=d['name'], subtitle=f"{d['subtitle']} · {len(cards)} cards", creator=d['creator'],
                    description=d['description'], cardCount=len(cards), dimensionsMm=dict(width=d['mm'][0], height=d['mm'][1], thickness=.5),
                    edgeColor=d['edge'], artworkLicense=d['rights'], credit=d['credit'],
                    back=dict(image='back-v1.webp', rights='Original MMTC design, not an archival back'),
                    about=dict(byline=d['byline'], history=d['history']), cards=cards)
    (out / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n')
    print(did, len(cards))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])

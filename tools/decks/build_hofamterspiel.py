"""Import the public-domain Hofämterspiel (Courtly Household Cards, c. 1455) from downloaded Commons scans.
Usage: python3 tools/decks/build_hofamterspiel.py /dir/with/commons/pngs
"""
import json, sys, pathlib, hashlib, urllib.parse
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parents[2]
DID = 'hofamterspiel-1455'
OUT = ROOT / 'public/cards/decks' / DID
RIGHTS = 'Historical artwork (c. 1455) and faithful reproduction marked public domain on Wikimedia Commons.'
CREDIT = 'Courtly Household Cards (Hofämterspiel), c. 1455; scans via Wikimedia Commons, credited there to cards.old.no.'
# Commons realm name -> (id part, English)
REALMS = [('Böhmen', 'bohemia', 'Bohemia'), ('Deutschland', 'germany', 'Germany'), ('Frankreich', 'france', 'France'), ('Ungarn', 'hungary', 'Hungary')]
ORDER = ['I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'Königin', 'König']


def main(src):
    src = pathlib.Path(src)
    meanings = json.loads((ROOT / 'tools/decks/meanings' / f'{DID}-all.json').read_text())
    files = {}
    for p in [*src.glob('*.png'), *src.glob('*.jpg')]:
        _, realm, rest = [s.strip() for s in p.stem.replace('-VII', '- VII').split(' -')]
        files[(realm, rest.split()[0])] = p
    (OUT / 'cards').mkdir(parents=True, exist_ok=True)
    cards = []
    for realm, rid, rname in REALMS:
        for n, key in enumerate(ORDER, 1):
            p = files[(realm, key)]
            cid = f'hof-{rid}-{n:02d}'
            data = dict(meanings[cid]); name = data.pop('name')
            im = Image.open(p).convert('RGB'); im.thumbnail((500, 800), Image.Resampling.LANCZOS)
            im.save(OUT / 'cards' / f'{cid}.webp', 'WEBP', quality=84)
            cards.append(dict(id=cid, name=f'{name} of {rname}', arcana='oracle', suit=rid, suitName=rname, rank=n,
                              shortLabel={11: 'Q', 12: 'K'}.get(n, key), image=f'cards/{cid}.webp', rights=RIGHTS,
                              source='https://commons.wikimedia.org/wiki/File:' + urllib.parse.quote((p.stem + '.png').replace(' ', '_')), meaning=data))
    assert len(cards) == 48
    manifest = dict(schemaVersion=1, id=DID, name='Courtly Household Cards', subtitle='Hofämterspiel · c. 1455 · 48 cards', creator='Unknown, 15th century',
                    description='All 48 cards of the Hofämterspiel: the household of four courts, from fool to king.', cardCount=48,
                    dimensionsMm=dict(width=70, height=97, thickness=.45), edgeColor='#d8c49a', artworkLicense=RIGHTS, credit=CREDIT,
                    back=dict(image='back.webp', rights='Original MMTC design using the deck\'s own public-domain heraldry, not an archival back'),
                    about=dict(byline='Unknown maker · c. 1455', history=[
                        'The Hofämterspiel, or Courtly Household Cards, is a 48-card set from around 1455. Each of four realms, Germany, France, Hungary and Bohemia, has a king, a queen and ten members of their household, numbered from the fool at I to the steward of the court at X.',
                        'It was made for play, not for divination. The readings here are contemporary reflection prompts built on each figure\'s job at court. The back is an original MMTC design using the deck\'s own heraldry.']),
                    cards=cards)
    (OUT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n')
    print(DID, len(cards))


if __name__ == '__main__':
    main(sys.argv[1])

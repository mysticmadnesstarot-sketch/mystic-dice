"""Build the complete E-series from Cleveland Museum of Art CC0 records.
Usage: python3 tools/decks/build_mantegna.py API_JSON RENDERED_PNG_DIR
Run mantegna_art.swift on downloaded source JPEGs first. Requires cwebp.
"""
import json, re, subprocess, sys
from pathlib import Path
from mantegna_text import TEXT

ROOT = Path(__file__).resolve().parents[2]
DEST = ROOT / 'public/cards/decks/mantegna-tarocchi'
OUT = DEST / 'cards'
OUT.mkdir(parents=True, exist_ok=True)
records = {int(x['accession_number'].split('.')[-1]): x
           for x in json.load(open(sys.argv[1]))['data']
           if re.fullmatch(r'1924\.432\.\d+', x['accession_number'])}
assert set(records) == set(range(1,51))
assert all(r['share_license_status'] == 'CC0' for r in records.values())
png = Path(sys.argv[2])
groups = ['Human conditions', 'Apollo and the Muses', 'Liberal arts', 'Cosmic principles and virtues', 'Spheres of the universe']
cards = []
def convert(src, dest):
    subprocess.run(['cwebp', '-quiet', '-q', '86', '-m', '4', str(src), '-o', str(dest)], check=True)
for n, line in enumerate(TEXT.splitlines(), 1):
    name, context, up, rev, upright, reversed_text = line.split('|')
    slug = re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')
    cid = f'mantegna-{n:02}-{slug}'
    path = f'cards/{cid}.webp'
    convert(png/f'{n:02}.png', DEST/path)
    r = records[n]
    cards.append(dict(id=cid, name=name, arcana='oracle', suit=None, suitName=groups[(n-1)//10],
                      rank=n, shortLabel=str(n), image=path,
                      rights='Cleveland Museum of Art Open Access (CC0).',
                      source=r['url'], accessionNumber=r['accession_number'],
                      meaning=dict(context=context, keywordsUp=up.split(', '), keywordsRev=rev.split(', '),
                                   upright=upright, reversed=reversed_text)))
assert len(cards) == 50
convert(png/'back.png', DEST/'back.webp')
manifest = dict(schemaVersion=1,id='mantegna-tarocchi',name='Mantegna Tarocchi',
    subtitle='E-series · before 1467 · 50 engravings', creator='Master of the E-Series Tarocchi',
    description='Fifty Renaissance engravings tracing human life, the arts, virtues and the celestial spheres.',
    cardCount=50,dimensionsMm=dict(width=70,height=97.2222,thickness=0.35),edgeColor='#d8c9a9',
    artworkLicense='All 50 historical engravings and their digital scans are published under CC0 by the Cleveland Museum of Art.',
    credit='Master of the E-Series Tarocchi, Italy, before 1467. Cleveland Museum of Art, Dudley P. Allen Fund, accession nos. 1924.432.1–50.',
    numbering='mantegna',
    back=dict(image='back.webp',rights='Original MMTC celestial design inspired by the engravings; no historical back is claimed.'),
    about=dict(byline='Master of the E-Series · before 1467',
      history=[
          'Despite their familiar name, the Mantegna Tarocchi are not securely attributed to Andrea Mantegna and are not a standard tarot deck. These fifty Renaissance engravings from northern Italy are arranged in five numbered groups, climbing from human social ranks through the arts and virtues to the cosmos.',
          'The Cleveland Museum of Art preserves this complete E-series, dated before 1467. Its exact original purpose is uncertain. These images reflect Renaissance education and a medieval Earth-centered picture of the heavens, rather than a documented system of fortune-telling.',
          'Here you can use the engravings as a contemporary reflective oracle. The meanings and optional reversed prompts are original modern interpretations, not claimed historical reading rules. The engraved faces retain their inscriptions, paper and repairs; the matching back is a new celestial design.'
      ]), cards=cards)
(DEST/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
meanings = ROOT/'tools/decks/meanings/mantegna-tarocchi-all.json'
meanings.write_text(json.dumps({c['id']:c['meaning'] for c in cards},ensure_ascii=False,indent=2)+'\n')
print(f'Built {len(cards)} CC0 engravings, meanings and an original back.')

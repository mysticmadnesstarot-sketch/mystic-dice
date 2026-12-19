"""Build the three Etteilla decks from staged, trimmed fronts (see docs/etteilla-three.md).
python3 tools/decks/build_etteilla.py STAGED_DIR   (STAGED_DIR/<deck>/cards/01.webp..78.webp, back.webp, trim.json)
Etteilla numbering 1-78 is kept as printed. Meanings are left empty for ChatGPT; no RWS fallback (ids don't match RWS)."""
import json, os, sys, shutil
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'cards', 'decks')
MAJ = {1: 'Le Chaos', 2: 'La Lumière', 3: 'Les Plantes', 4: 'Le Ciel', 5: "L'Homme et les Quadrupèdes", 6: 'Les Astres',
       7: 'Les Oiseaux et les Poissons', 8: 'Repos', 9: 'La Justice', 10: 'La Tempérance', 11: 'La Force', 12: 'La Prudence',
       13: 'Le Grand Prêtre', 14: 'Le Diable', 15: 'Le Magicien ou le Bateleur', 16: 'Le Jugement dernier', 17: 'La Mort',
       18: 'Le Capucin', 19: 'Le Temple foudroyé', 20: 'La Roue de Fortune', 21: 'Le Despote africain', 78: 'La Folie ou l\'Alchimiste'}
SUITS = [('wands', 'Wands', 22), ('cups', 'Cups', 36), ('swords', 'Swords', 50), ('coins', 'Coins', 64)]
RANKS = ['King', 'Queen', 'Knight', 'Valet', 'Ten', 'Nine', 'Eight', 'Seven', 'Six', 'Five', 'Four', 'Three', 'Two', 'Ace']
RANKN = [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]
def slug(s):
    import unicodedata, re
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')
def card(n):
    if n in MAJ:
        return dict(id=f'e{n:02d}-{slug(MAJ[n])}', name=f'{MAJ[n]} ({n})', arcana='major', suit=None, suitName=None, rank=n, shortLabel=str(n))
    for suit, sn, start in SUITS:
        if start <= n < start + 14:
            i = n - start
            return dict(id=f'e{n:02d}-{suit}-{slug(RANKS[i])}', name=f'{RANKS[i]} of {sn} ({n})', arcana='minor', suit=suit, suitName=sn, rank=RANKN[i], shortLabel=str(n))
PROV = 'Benebell Wen, Etteilla downloads (benebellwen.com/etteilla/downloads/): historical scans released as public domain, personal and commercial use permitted.'
DECKS = {
 'etteilla-i-1789': dict(name='Etteilla I: Livre de Thot', subtitle='Paris, c. 1789 (Public Domain)', creator='Engraved by Pierre-François Basan, Paris; brush-colored',
     dims=(62, 120), edge='#e6dcc4', zipname='etteilla-i.zip',
     lic='Public domain (engraved c. 1789). Scans: Benebell Wen. The scans carry Bibliothèque nationale de France stamps; Source: gallica.bnf.fr / BnF.',
     back='Original back by Mystic Madness Tarot Co. from the deck\'s own art: the radiant star of 2, La Lumière, on a night field, set once upright and once inverted so reversals stay hidden. No original back is included in the scans.',
     byline='Engraved in Paris by Pierre-François Basan · c. 1789'),
 'etteilla-ii-1890': dict(name='Etteilla II: Livre de Thot', subtitle='Bloquel design, Pussey edition, 1890 (Public Domain)', creator='Simon-François Bloquel (Z. Lismon) design; Jean Henri Pussey letterpress, 1890',
     dims=(78, 127), edge='#e8dcb5', zipname='etteilla-ii.zip',
     lic='Public domain (printed 1890). Scans: Benebell Wen.',
     back='Original back by Mystic Madness Tarot Co. from the deck\'s own art: the starred sun of 2, Éclaircissement, set once upright and once inverted so reversals stay hidden. No original back is included in the scans.',
     byline='Bloquel design, printed by Pussey · 1890'),
 'etteilla-iii-1865': dict(name="Etteilla III: Grand Jeu de l'Oracle des Dames", subtitle='Paris, c. 1865–1870 (Public Domain)', creator='Designed by G. Regamey Delarue; printed by Haugard-Mauge; chromolithograph',
     dims=(64, 128), edge='#e9d9bf', zipname='etteilla-iii-jeu-de-1870.zip',
     lic='Public domain (chromolithograph, c. 1865–1870). Scans: Benebell Wen; the provider notes this full set is lower resolution.',
     back='Original back by Mystic Madness Tarot Co. from the deck\'s own art: the colored rings of 1, Le Chaos, on its sea green, the same upside down so reversals stay hidden. No original back is included in the scans.',
     byline='Regamey Delarue design · c. 1865–1870'),
}
src = sys.argv[1]
for did, m in DECKS.items():
    out = os.path.join(ROOT, did); os.makedirs(out + '/cards', exist_ok=True)
    trim = {r[0]: r for r in json.load(open(f'{src}/{did}/trim.json'))}
    hs = sorted(Image.open(f'{src}/{did}/cards/{n:02d}.webp').height for n in range(1, 79)); H = hs[39]
    cards = []
    for n in range(1, 79):
        c = card(n)
        Image.open(f'{src}/{did}/cards/{n:02d}.webp').resize((500, H), Image.LANCZOS).save(f"{out}/cards/{c['id']}.webp", 'WEBP', quality=84)
        cards.append(dict(c, image=f"cards/{c['id']}.webp", rights='Public domain', source=f"https://benebellwen.com/etteilla/downloads/#{m['zipname']}:{trim[n][3].split('/')[-1]}", meaning=None))
    Image.open(f'{src}/{did}/back.webp').resize((500, H), Image.LANCZOS).save(f'{out}/back.webp', 'WEBP', quality=86)
    man = dict(schemaVersion=1, id=did, name=m['name'], subtitle=m['subtitle'], creator=m['creator'],
               description=f"{m['name']}, all 78 cards in Etteilla's own numbering (1–78). {PROV}",
               cardCount=78, dimensionsMm=dict(width=m['dims'][0], height=m['dims'][1], thickness=0.36), edgeColor=m['edge'],
               artworkLicense=m['lic'], credit=PROV, numbering='etteilla',
               back=dict(image='back.webp', rights=m['back'], source=None),
               about=dict(byline=m['byline'], history=[]), cards=cards)
    json.dump(man, open(f'{out}/manifest.json', 'w'), indent=1, ensure_ascii=False)
    print(did, len(cards), 'cards', H)

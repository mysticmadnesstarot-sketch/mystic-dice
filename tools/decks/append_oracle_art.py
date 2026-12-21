"""Extend existing art oracles without changing existing card IDs, artwork, backs or previews.
Pass a combined source JSON whose existing entries are unchanged, and a directory of rendered
new faces, numbered from 01 in each series (oracle_art.swift format).
"""
import json, sys
from pathlib import Path
from build_oracle_art import ROOT, DECKS, SOURCES, encode, write, slug
from oracle_expansion_text import EXPANSION

if __name__ == '__main__':
    new_sources = json.loads(Path(sys.argv[1]).read_text())
    renders = Path(sys.argv[2])
    for key, entries in new_sources.items():
        old = SOURCES[key]
        assert entries[:len(old)] == old, f'Existing source records changed: {key}'
        extra = entries[len(old):]
        if not extra:
            continue
        did, name, short, creator, era, width, rights, history, _ = DECKS[key]
        r = ROOT/'public/cards/decks'/did
        (r/"cards").mkdir(parents=True, exist_ok=True)
        m = json.loads((r/'manifest.json').read_text())
        assert len(m['cards']) == len(old)
        meanings_path = ROOT/'tools/decks/meanings'/f'{did}-oracle.json'
        meanings = json.loads(meanings_path.read_text())
        rows = {int(row.split('|')[0]):row.split('|')[1:] for row in EXPANSION[key].splitlines()}
        for i,s in enumerate(extra,1):
            title,context,up,rev,upright,reversed = rows[s['sourceNumber']]
            assert s['name'] == title
            rank = len(m['cards']) + 1
            cid = f'{rank:02d}-{slug(title)}'
            assert cid not in meanings
            image = f'cards/{cid}.webp'
            encode(renders/key/f'{i:02d}.png',r/image)
            meaning = dict(context=context,keywordsUp=up.split(', '),keywordsRev=rev.split(', '),upright=upright,reversed=reversed)
            meanings[cid] = meaning
            m['cards'].append(dict(id=cid,name=title,arcana='oracle',suit=None,suitName='Oracle',rank=rank,shortLabel=str(rank),image=image,rights=s['license'],source=s.get('sourcePage',s['page']),meaning=meaning))
        n = len(m['cards'])
        m['cardCount'] = n
        m['subtitle'] = f'{era} · {n} cards'
        m['about']['history'][1] = f'This edition contains {n} selected illustrations' + ({'moon':' from the original hundred prints.', 'fables':' from the 1919 book.', 'forest':' from Bauer’s fairy-tale illustrations and related artworks.'}[key])
        write(r/'manifest.json',m)
        write(meanings_path,meanings)
        print(did,n)
    write(ROOT/'tools/decks/oracle-art-sources.json',new_sources)

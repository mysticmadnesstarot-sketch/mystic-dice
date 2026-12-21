"""Build curated modern oracles from the source records and oracle_art.swift renders.
Usage: python3 tools/decks/build_oracle_art.py /path/to/rendered
Requires cwebp; does not retrieve scans or modify existing decks.
"""
import json, re, sys, subprocess, unicodedata
from pathlib import Path
from oracle_art_text import TEXT

ROOT = Path(__file__).resolve().parents[2]
SOURCES = json.loads((ROOT/'tools/decks/oracle-art-sources.json').read_text())
DECKS = {
 'gods': ('caraglio-gods','Gods & Goddesses','Gods 1526','Giovanni Jacopo Caraglio after Rosso Fiorentino','1526',57, 'Metropolitan Museum of Art · CC0', 'These Renaissance engravings present classical gods in sculptural niches, with attributes drawn from Greek and Roman mythology.', 'Nineteen of the twenty plates are included in this edition.'),
 'egypt': ('egyptian-pantheon','Egyptian Pantheon','Egyptian Gods','Jean-François Champollion and Léon-Jean-Joseph Dubois','1820s',73,'Brooklyn Museum · no known copyright restrictions (historical plates)', 'Champollion’s Panthéon égyptien introduced European readers to Egyptian religious imagery through colored plates by Dubois.', 'Nine selected plates are included, not a complete survey of Egyptian religion.'),
 'moon': ('yoshitoshi-moon','One Hundred Aspects of the Moon','Moon 1885','Tsukioka Yoshitoshi','1885–1892',70,'Public-domain historical prints · Wikimedia Commons', 'Yoshitoshi’s woodblock series draws together Japanese and Chinese stories, poetry, history and moonlit encounters.', 'This first edition contains fourteen selections from the original hundred prints.'),
 'fables': ('aesop-fables','Aesop’s Fables','Aesop 1919','Milo Winter','1919',72,'Public-domain illustrations · Wikimedia Commons / Project Gutenberg', 'Milo Winter illustrated Aesop for an early twentieth-century children’s edition, using expressive animals and visual storytelling to bring the old fables to life.', 'Twelve illustrations have been selected for this edition.'),
 'forest': ('bauer-folklore','Among Gnomes & Trolls','Forest Folklore','John Bauer','1907–1915',82,'Public-domain illustrations · Wikimedia Commons', 'John Bauer illustrated the Swedish fairy-tale annual Bland tomtar och troll, bringing shadowy forests, trolls and tiny human figures to life.', 'Twelve illustrations have been selected for this edition.')
}

def slug(s):
    return re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()).strip('-')

def write(p, data):
    p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')

def encode(src,dest):
    subprocess.run(['cwebp','-quiet','-q','86','-m','5',str(src),'-o',str(dest)],check=True)

if __name__=='__main__':
    renders=Path(sys.argv[1])
    for key,(did,name,short,creator,era,width,license,history,selection) in DECKS.items():
        rows=TEXT[key].strip().splitlines()
        target=ROOT/'public/cards/decks'/did
        (target/'cards').mkdir(parents=True,exist_ok=True)
        cards=[]; meanings={}
        for i,s in enumerate(SOURCES[key],1):
            title,context,up,rev,upright,reversed=rows[s['textIndex']-1].split('|')
            assert title == s['name'],(key,title,s['name'])
            cid=f'{i:02d}-{slug(title)}'
            filename=f'cards/{cid}.webp'
            encode(renders/key/f'{i:02d}.png',target/filename)
            meaning=dict(context=context,keywordsUp=up.split(', '),keywordsRev=rev.split(', '),upright=upright,reversed=reversed)
            meanings[cid]=meaning
            cards.append(dict(id=cid,name=title,arcana='oracle',suit=None,suitName='Oracle',rank=i,shortLabel=str(i),image=filename,rights=s['license'],source=s.get('sourcePage',s['page']),meaning=meaning))
        encode(renders/key/'back.png',target/'back.webp')
        write(target/'manifest.json',dict(schemaVersion=1,id=did,pinterest=False,name=name,subtitle=f'{era} · {len(cards)} cards',creator=creator,description=history,cardCount=len(cards),dimensionsMm=dict(width=width,height=100,thickness=.35),edgeColor='#d8c9a9',artworkLicense=license,credit=f'{creator} · {era}. Individual source links and rights labels on each card.',numbering='modern-oracle',back=dict(image='back.webp',rights='Original MMTC card back, not a historical artifact.'),about=dict(byline=f'{creator} · {era}',history=[history,selection,'This is a modern Divinary oracle, not a historical divination deck. The interpretations and optional reversals are original reflective prompts, and the card frames and backs are new.']),cards=cards))
        write(ROOT/'tools/decks/meanings'/f'{did}-oracle.json',meanings)
        print(did,len(cards))

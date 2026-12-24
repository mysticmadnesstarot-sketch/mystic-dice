"""Import the public-domain Game of Hope sheet, preserving its printed numbers.
Usage: python3 tools/decks/build_game_of_hope.py /path/to/original.png
Requires Pillow. Meanings are maintained separately in tools/decks/meanings.
"""
import json, sys, pathlib
from PIL import Image, ImageOps
from game_of_hope_back import render as render_back
ROOT=pathlib.Path(__file__).resolve().parents[2]
DID='game-of-hope-1799'
OUT=ROOT/'public/cards/decks'/DID
SOURCE='https://commons.wikimedia.org/wiki/File:Das_Spiel_der_Hofnung_(The_Game_of_Hope).png'
CREDIT='Johann Kaspar Hechtel, The Game of Hope, design c. 1799; British Museum, 1896,0501.495, via Wikimedia Commons.'
RIGHTS='Historical artwork and faithful reproduction marked public domain on Wikimedia Commons.'
def main():
    sheet=Image.open(sys.argv[1]).convert('RGB')
    assert sheet.size==(3900,4900), sheet.size
    meanings=json.loads((ROOT/'tools/decks/meanings'/f'{DID}-all.json').read_text())
    # Original contact sheet, six rows of six; bounds in 955 x 1200 reference.
    xs=[0,177,326,477,625,778,955]; ys=[0,215,410,603,795,987,1200]
    (OUT/'cards').mkdir(parents=True,exist_ok=True)
    cards=[]
    for i,(id,data) in enumerate(meanings.items()):
        r,c=divmod(i,6)
        cell=sheet.crop((round(xs[c]*3900/955),round(ys[r]*4900/1200),round(xs[c+1]*3900/955),round(ys[r+1]*4900/1200)))
        # Paper is darker than the white separator; find actual outline.
        mask=ImageOps.grayscale(cell).point(lambda v:255 if v<220 else 0)
        w,h=mask.size
        columns=mask.resize((w,1),Image.Resampling.BOX)
        rows=mask.resize((1,h),Image.Resampling.BOX)
        xx=[x for x in range(w) if columns.getpixel((x,0))>55]
        yy=[y for y in range(h) if rows.getpixel((0,y))>55]
        assert xx and yy
        crop=cell.crop((min(xx),min(yy),max(xx)+1,max(yy)+1))
        assert .65<crop.width/crop.height<.85,(id,crop.size)
        crop.thumbnail((520,700),Image.Resampling.LANCZOS)
        crop.save(OUT/'cards'/f'{id}.webp','WEBP',quality=90)
        name=id.split('-',2)[2].replace('-',' ').title()
        if name=='Stars': name='Stars'
        cards.append(dict(id=id,name=name,arcana='oracle',suit=None,suitName='Lenormand',rank=i+1,shortLabel=str(i+1),image=f'cards/{id}.webp',rights=RIGHTS,source=SOURCE,meaning=data))
    assert len(cards)==36
    # Original period-inspired design, not an archival scan.
    render_back()
    manifest=dict(schemaVersion=1,id=DID,name='The Game of Hope',subtitle='Hechtel · c. 1799 · 36 cards',creator='Johann Kaspar Hechtel',description='All 36 cards of the early ancestor of Petit Lenormand.',cardCount=36,dimensionsMm=dict(width=58,height=80,thickness=.35),edgeColor='#d9caa6',artworkLicense=RIGHTS+' British Museum digitization credit; confirm any separate source-site reuse conditions before production.',credit=CREDIT,numbering='lenormand',back=dict(image='back-v2.webp',rights='Original MMTC period-inspired patterned back, not an archival scan'),about=dict(byline='Johann Kaspar Hechtel · design c. 1799',history=['The Game of Hope (Das Spiel der Hoffnung) was a 36-card race game devised by Johann Kaspar Hechtel around 1799. Its numbered cards, arranged in a six-by-six grid, are the ancestors of the familiar Petit Lenormand deck. The original cards show two playing-card suit systems above each emblem.', 'The anchor was the winning square in the board game. The deck also came with instructions for fortune-telling. This edition preserves the historic faces; the patterned back is an original MMTC design inspired by the period, not a historical scan.', 'Lenormand is usually read through combinations of cards, with their positions and neighbors making a difference. Reversals are not conventional; our optional reversed meanings give you a second angle when you want one.']),cards=cards)
    (OUT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=1)+'\n')
    print(f'{DID}: {len(cards)} cards')
if __name__=='__main__':main()

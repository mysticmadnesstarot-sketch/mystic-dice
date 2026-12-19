"""Build the 97-card Florentine Minchiate from verified and staged Commons scans.
Usage: python3 tools/decks/build_minchiate.py /tmp/minchiate-sources.json /tmp/minchiate-art
Source keys are Commons file titles; image files are named as title suffix + .webp.
Staging must retain the original images including the historic back.
"""
import json, re, shutil, sys
from pathlib import Path
from minchiate_text import TRUMPS, PIPS
ROOT = Path(__file__).resolve().parents[2]
DID = 'minchiate-baragioli'
OUT = ROOT / 'public/cards/decks' / DID
PREFIX = 'File:Minchiate card deck - Florence - 1860-1890 - '
META = 'Bibliothèque nationale de France, BOITE FOL-KZ-705 (4, 2), Gallica btv1b105161123; A. Baragioli edition, c. 1860–1890, via Wikimedia Commons.'
SUITS = [('wands','Batons','Batons'),('cups','Cups','Cups'),('swords','Swords','Swords'),('pentacles','Coins','Coins')]
RANKS = ['Ace','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Jack','Knight','Queen','King']
SL = ['A','II','III','IIII','V','VI','VII','VIII','VIIII','X','J','Kn','Q','K']
# Observed on this edition; notes explain historical imagery instead of ascribing ancient divination to it.
TRUMP_ART = [
 'The Fool is accompanied by children, not the lone traveler and dog of the later Waite-Smith deck.',
 'A table and cups place the juggler in the tradition of the Bateleur rather than the later ritual magician.',
 'The crowned figure with orb and sceptre shares royal regalia with the next two cards.',
 'The eagle on the ruler’s orb is a familiar emblem of imperial authority.',
 'The sceptre and orb emphasize worldly rather than papal authority.',
 'Cupid flies above the couple, a classical emblem of love.',
 'The paired vessels are the traditional visual language of moderation.',
 'The column is an older attribute of fortitude; there is no lion to tame in this version.',
 'The sword and balance are the traditional emblems of judgment and fairness.',
 'Figures rise and fall around the wheel, the familiar medieval image of Fortune’s changing favor.',
 'The winged vehicle and animals belong to the allegorical triumph tradition, rather than a military scene.',
 'The hourglass above the old man is a reminder of passing time.',
 'The inverted figure holds bags, consistent with the older association with betrayal.',
 'The mounted skeleton carries a scythe, a traditional image of mortality.',
 'The horned figure carries a fork, rather than standing over chained lovers as in Marseille.',
 'The flames and monstrous doorway connect the scene to older images of hell rather than the lightning-struck tower.',
 'The floating crown above the kneeling figure is a departure from a standard Marseille trump sequence.',
 'The mirror is a traditional attribute of Prudence, suggesting self-examination.',
 'The book and pointed staff distinguish Faith from the other added virtues.',
 'The flame in her hand is an image of ardor, rather than the more familiar mother-and-children Charity motif.',
 'The isolated flames make Fire a subject in its own right.',
 'A sailing vessel makes the element visible through the way people travel across it.',
 'A landscape with a prominent tree and buildings represents the inhabited earth.',
 'Clouds, stars and birds occupy the sky, distinguishing Air from the landscapes of Earth and Water.',
 'The scales are joined by a rhinoceros and a porcupine, a distinctive flourish of this historical deck.',
 'The winged maiden is a variation on the ancient personification of the Virgin.',
 'The oversized scorpion draws on the familiar zodiac animal.',
 'The ram is the traditional zodiac emblem of Aries.',
 'The curling fish tail gives the goat its traditional sea-goat form.',
 'The centaur archer draws on classical zodiac imagery.',
 'The crab is a longstanding emblem of Cancer.',
 'The two fish are the traditional emblem of Pisces.',
 'The water bearer pours from a vessel, the conventional image of Aquarius.',
 'The lion stands against a red field, also used for the remaining high-ranking cards.',
 'The bull shares the red field of the highest portion of the deck.',
 'Two figures stand together against the red field, the traditional image of the Twins.',
 'A mounted figure beneath a star differs sharply from the familiar bathing figure of Marseille.',
 'A figure holding a compass beside a large circle suggests the study of the heavens, not the Marseille dogs and crayfish.',
 'The human-faced sun shines above two figures, a familiar motif in historic tarot.',
 'The winged figure stands above a globe, a different composition from the Marseille wreath.',
 'The winged trumpet-player flies above a city, recalling Christian imagery of heavenly announcement.'
]
PIP_ART = {
'wands': ['The crowned baton is held upright.', 'Two crossed batons frame small figures and animals, an unusual decorative feature.', 'A central baton joins the crossed pair, with a blue ribbon at the intersection.', 'Four batons form a crossed lattice.', 'Five batons make a lattice around a central upright.', 'Six batons interlace into a colored lattice.', 'Seven batons add a central upright to the trellis.', 'Eight batons make two densely crossed groups.', 'Nine batons add an upright to the crossed design.', 'Ten batons crowd the field with a colored trellis.'],
'cups': ['A crown floats above a lidded cup.', 'Two lidded cups sit one above the other.', 'A small animal occupies the space between the three cups.', 'A seated animal appears between the four cups.', 'Five cups form a quincunx.', 'Six cups are arranged in paired rows.', 'Seven cups are arranged around a single central cup.', 'Eight cups form alternating rows of two and three.', 'Nine cups form a three-by-three pattern.', 'Ten cups are grouped into rows rather than a narrative scene.'],
'swords': ['A hand presents the crowned sword.', 'A deer appears beneath the crossed swords.', 'An animal rests beneath three swords and two stars.', 'Animals occupy the gaps between the crossed swords.', 'The five crossed blades frame small animals.', 'An animal appears below six blades, with an orb above.', 'Seven straight swords fill the field in a trellis.', 'A small figure and an animal appear above and below the eight crossed swords.', 'Nine straight blades fill the field with a central upright.', 'Ten straight blades form a dense trellis.'],
'pentacles': ['The single coin carries a fleur-de-lis motif below a crown.', 'Two coins carry portrait heads rather than pentagrams.', 'Three portrait coins are arranged vertically.', 'An elephant and rider occupy the center between four coins.', 'Five portrait coins form a quincunx.', 'Six portrait coins sit in two columns.', 'Seven coins make a symmetrical arrangement of portrait heads.', 'Eight portrait coins alternate in paired and single rows.', 'Nine portrait coins form a compact repeated pattern.', 'Ten coins are arranged as a field of portrait heads.']
}
def slug(s): return re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-')
def meaning(row, context):
    up, rev, upright, reversed = row
    return dict(context=context,keywordsUp=up.split(', '),keywordsRev=rev.split(', '),upright=upright,reversed=reversed)
def roman(n):
    return ''.join(k*(n//v) for v,k in [(10,'X')]) + ['','I','II','III','IIII','V','VI','VII','VIII','VIIII'][n%10]
if __name__ == '__main__':
    src=json.load(open(sys.argv[1])); stage=Path(sys.argv[2]); (OUT/'cards').mkdir(parents=True,exist_ok=True)
    files={t.removeprefix(PREFIX):i for t,i in src.items() if t.startswith(PREFIX)}
    assert len(files)==98
    assert all(i['extmetadata']['LicenseShortName']['value']=='Public domain' for i in files.values())
    cards=[]; meanings={}; used=set()
    def attach(c,f,m=None):
        assert f not in used; used.add(f)
        i=files[f]; dest=c['image'] if c else 'back.webp'
        shutil.copyfile(stage/(f.removesuffix('.jpg')+'.webp'), OUT/dest)
        v=dict(image=dest,rights='Public domain (Wikimedia Commons)',source=i['descriptionurl'])
        if c:
            c.update(v); c['meaning']=m; meanings[c['id']]=m; cards.append(c)
        return v
    for n,row in enumerate(TRUMPS.splitlines()):
        name,up,rev,context,u,r=row.split('|')
        id=f'minchiate-{n:02d}-{slug(name)}'
        fname='Trumps - Il Matto -.jpg' if n==0 else next(f for f in files if f.startswith(f'Trumps - {n:02d} - '))
        c=dict(id=id,name=name,arcana='major',suit=None,suitName=None,rank=n,shortLabel='0' if n==0 else roman(n) if n<36 else f'{n} (unnumbered)',image=f'cards/{id}.webp')
        attach(c,fname,meaning((up,rev,u,r),context+' '+TRUMP_ART[n]))
    for suit,fs,sn in SUITS:
        for rank,row in enumerate(PIPS[suit].splitlines(),1):
            rootname=RANKS[rank-1]; name=('Maid' if rank==11 and suit in ('cups','pentacles') else rootname)
            id=f'minchiate-{suit}-{rank:02d}-{slug(name)}'
            fname=f'{fs} - {rank:02d}'+(f' - {rootname}' if rank>=11 else '')+'.jpg'
            long=suit in ('wands','swords')
            if rank<=10:
                h=PIP_ART[suit][rank-1]
                if rank==1: h+=' In Minchiate the ace is '+('the lowest numeral of the long suit.' if long else 'the highest numeral of the round suit.')
                elif rank==10: h+=' Unlike the round suits, the ten is the highest numeral here.' if long else 'Unlike the long suits, the ten is the lowest numeral here.'
                elif long: h+=' The long suits ranked upward from ace to ten in the original game.'
                else: h+=' The round suits ranked downward from ace to ten in the original game.'
            elif rank==11: h=('The lowest court is a standing soldier, the Jack of a long suit.' if long else 'The lowest court of this round suit is a woman, the Maid, rather than a male Jack.')+' This is a hallmark of traditional Minchiate courts.'
            elif rank==12: h='The Knight is represented as a human-animal hybrid, one of the distinctive features of the Minchiate courts. In the game it ranks between the '+('Jack' if long else 'Maid')+' and the Queen.'
            elif rank==13: h=f'The crowned ruler with the {sn.lower()} emblem is the Queen, the second-highest court rank in the game.'
            else: h=f'The bearded, crowned ruler holds the {sn.lower()} emblem. The King is the highest card of its suit in Minchiate.'
            c=dict(id=id,name=f'{name} of {sn}',arcana='minor',suit=suit,suitName=sn,rank=rank,shortLabel='M' if name=='Maid' else SL[rank-1],image=f'cards/{id}.webp')
            attach(c,fname,meaning(row.split('|'),h))
    back=attach(None,'Back.jpg')
    assert len(cards)==len(meanings)==97 and len(used)==98
    man=dict(schemaVersion=1,id=DID,name='Minchiate Fiorentine',subtitle='Baragioli, c. 1860–1890 · 97 cards',creator='A. Baragioli (editor)',description='Complete 97-card traditional Florentine Minchiate with the original patterned back.',cardCount=97,dimensionsMm=dict(width=57,height=97,thickness=0.36),edgeColor='#dfd1af',artworkLicense='Historical artwork and faithful scans marked Public domain on Wikimedia Commons. Source: gallica.bnf.fr / BnF. BnF separately requests authorization for commercial reuse of its digitizations; review before production.',credit=META,numbering='minchiate',back=back,about=dict(byline='A. Baragioli edition · c. 1860–1890',history=['Minchiate was a Florentine expansion of tarot made for a partnership card game, not originally a book of divination. Its 97 cards comprise 40 ranked trumps, the separate unnumbered Fool, and 56 suited cards. The seven virtues, four elements and twelve zodiac signs make this system especially rich in symbolic imagery.', 'The five highest trumps are unnumbered; their conventional ranks 36–40 are shown for reference. In the game, Cups and Coins run from ace to ten in descending numeral strength, while Batons and Swords run the other way. The round suits use Maids instead of Jacks, and the Knights are fantastic hybrids.', 'This nineteenth-century woodcut edition, attributed to A. Baragioli as editor, survives in the collection of the Bibliothèque nationale de France. The original patterned back has been preserved. Our meanings are modern reflective interpretations, not claims about how Florentine players divined.']),cards=cards)
    (OUT/'manifest.json').write_text(json.dumps(man,ensure_ascii=False,indent=1)+'\n')
    (ROOT/'tools/decks/meanings'/f'{DID}-all.json').write_text(json.dumps(meanings,ensure_ascii=False,indent=2)+'\n')
    print(f'{DID}: {len(cards)} card fronts, {len(meanings)} meanings, original back')

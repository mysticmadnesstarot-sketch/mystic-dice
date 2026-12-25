#!/usr/bin/env python3
"""Geomancy (16 figures) and Ogham (20 letters): original drawn cards with reversible backs.
Usage: python3 tools/decks/build_sign_sets.py  (needs Pillow and DejaVu Serif)."""
import json, math, pathlib, random
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks'
SERIF = '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'
W, H, S = 500, 800, 2


def font(size):
    return ImageFont.truetype(SERIF, size * S)


def speckle(base, seed, n=2600):
    rnd = random.Random(seed)
    im = Image.new('RGB', (W * S, H * S), base)
    d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y, r = rnd.uniform(0, W * S), rnd.uniform(0, H * S), rnd.uniform(1, 4)
        v = rnd.choice((-22, -12, 10, 18))
        d.ellipse([x - r, y - r, x + r, y + r], fill=tuple(max(0, min(255, c + v)) for c in base))
    return im


def frame(d, col):
    for inset, width in ((22, 3), (32, 1)):
        d.rectangle([inset * S, inset * S, (W - inset) * S, (H - inset) * S], outline=col, width=width * S)


def dot(d, x, y, r, fill):
    d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=fill)


def words(d, y, text, size, fill):
    while d.textlength(text, font=font(size)) > (W - 90) * S:
        size -= 1
    d.text((W / 2 * S, y * S), text, font=font(size), fill=fill, anchor='mm')


def done(im):
    return im.resize((W, H), Image.Resampling.LANCZOS)


def turned(ground, seed, draw_half, centre):
    """Draw one half, lay it over itself turned round, so the back reads the same either way."""
    half = Image.new('RGBA', (W * S, H * S), (0, 0, 0, 0))
    draw_half(ImageDraw.Draw(half))
    im = speckle(ground, seed).convert('RGBA')
    im.alpha_composite(half)
    im.alpha_composite(half.rotate(180))
    centre(ImageDraw.Draw(im))
    return done(im.convert('RGB'))


# ---------------------------------------------------------------- geomancy
SAND, HOLE, LIP, RUST = (214, 184, 136), (74, 46, 28), (241, 221, 184), (140, 62, 36)
# id, name, english, rows head to feet (1 or 2 dots), context, keys up, keys turned, upright, turned
GEO = [
 ('via', 'Via', 'The Way', '1111', 'Four single dots make a road. Geomancers linked it with the Moon and with anything on the move.', 'movement, a path', 'drifting', 'Get moving. The road is the answer.', 'You are moving to avoid arriving.'),
 ('populus', 'Populus', 'The People', '2222', 'Eight dots, the fullest figure: a crowd. It takes its color from whatever stands around it.', 'community, gathering', 'going along', 'Ask the group and listen.', 'The crowd is deciding for you.'),
 ('conjunctio', 'Conjunctio', 'Joining', '2112', 'The shape narrows to meet in the middle, like two roads crossing. It was tied to Mercury, patron of go-betweens.', 'meeting, agreement', 'entanglement', 'Bring the two sides together.', 'Too many threads are knotted.'),
 ('carcer', 'Carcer', 'The Prison', '1221', 'Single dots close off both ends, making a cell. It could also mean something kept safe.', 'structure, commitment', 'confinement', 'A firm boundary will help.', 'Check whether the door is really locked.'),
 ('fortuna-major', 'Fortuna Major', 'Greater Fortune', '2211', 'Read as lasting success that starts hard and ends well. It belongs to the Sun.', 'lasting success', 'slow start', 'Your own strength will carry it.', 'Do not quit during the hard opening.'),
 ('fortuna-minor', 'Fortuna Minor', 'Lesser Fortune', '1122', 'Quick luck, often with outside help, that may not stay. It is the other face of the Sun.', 'quick help', 'short lived', 'Take the opening while it is open.', 'Do not build on a passing lift.'),
 ('acquisitio', 'Acquisitio', 'Gain', '2121', 'The figure looks like two cups held upright, ready to fill. It was given to Jupiter.', 'gain, increase', 'grasping', 'Something is coming in. Make room.', 'More is not solving it.'),
 ('amissio', 'Amissio', 'Loss', '1212', 'The same cups turned over. Loss is bad for money and good for a fever or a grudge.', 'letting go', 'draining', 'Release what you wanted rid of.', 'Find where it is leaking.'),
 ('laetitia', 'Laetitia', 'Joy', '1222', 'One dot above a broad base, like a tower or a lifted head. It is Jupiter in a generous mood.', 'joy, rising', 'giddiness', 'Lift your head. Good news suits you.', 'Celebrate, then check the footing.'),
 ('tristitia', 'Tristitia', 'Sorrow', '2221', 'A stake driven into the ground. Heavy for journeys, it was thought good for building and burying roots.', 'depth, staying put', 'gloom', 'Go slow and dig a foundation.', 'Do not set up house in the low mood.'),
 ('puella', 'Puella', 'The Girl', '1211', 'A figure of charm and balance given to Venus. Traditional readers said its answers could be changeable.', 'grace, harmony', 'fickleness', 'Choose the kind and beautiful way.', 'A pleasant surface is not a promise.'),
 ('puer', 'Puer', 'The Boy', '1121', 'Drawn like a raised sword and linked with Mars: bold, young and rash.', 'courage, drive', 'rashness', 'Act with some daring.', 'Put the sword down and count to ten.'),
 ('albus', 'Albus', 'White', '2212', 'White for clear thought and a cool head. It was a Mercury figure, slow and wise.', 'clarity, patience', 'coldness', 'Think it through quietly.', 'Thinking has replaced feeling.'),
 ('rubeus', 'Rubeus', 'Red', '2122', 'Red for heat and upheaval. Some geomancers would stop a reading if it came first.', 'passion, warning', 'temper', 'Notice the heat and name it.', 'Cool off before you answer.'),
 ('caput-draconis', 'Caput Draconis', 'Head of the Dragon', '2111', 'Named for the point where the Moon crosses the Sun’s path going north. A way in.', 'beginning, entrance', 'false start', 'Begin. A door is opening.', 'Make sure this is the right door.'),
 ('cauda-draconis', 'Cauda Draconis', 'Tail of the Dragon', '1112', 'The southern crossing of the Moon, where eclipses can also fall. A way out.', 'ending, exit', 'clinging', 'Finish it and walk out.', 'What is over is still trailing you.'),
]


def geo_figure(d, rows, cy, step, r, fill, lip=None):
    for i, n in enumerate(rows):
        y = cy + (i - 1.5) * step
        for x in ([0] if n == '1' else [-step * .55, step * .55]):
            if lip:
                dot(d, W / 2 + x + 3, y + 4, r, lip)
            dot(d, W / 2 + x, y, r, fill)


def geo_face(i, g):
    im = speckle(SAND, i + 3)
    d = ImageDraw.Draw(im)
    frame(d, RUST)
    geo_figure(d, g[3], 320, 112, 31, HOLE, LIP)
    words(d, 645, g[1], 40, HOLE)
    words(d, 708, g[2], 26, RUST)
    return done(im)


def geo_back():
    def half(d):
        geo_figure(d, '1212', 190, 58, 12, (233, 205, 158))
        for x in (95, 405):
            for y in (90, 170, 250):
                dot(d, x, y, 9, (184, 120, 82))
    def centre(d):
        for r, col in ((74, (233, 205, 158)), (62, (86, 52, 32)), (20, (233, 205, 158))):
            dot(d, W / 2, H / 2, r, col)
        frame(d, (233, 205, 158))
    return turned((96, 60, 38), 41, half, centre)


# ---------------------------------------------------------------- ogham
BARK, INK, MOSS = (226, 216, 196), (38, 32, 24), (74, 96, 60)
# id, name, letter, tree or meaning, group, count, context, keys up, keys turned, upright, turned
OG = [
 ('beith', 'Beith', 'B', 'Birch', 'r', 1, 'The first letter. Birch is one of the first trees to take open ground, which made it a natural opening.', 'fresh start', 'hesitation', 'Begin lightly and soon.', 'The ground is clear. What is stopping you?'),
 ('luis', 'Luis', 'L', 'Rowan', 'r', 2, 'Linked with rowan, long hung by doors in Ireland and Scotland against harm. The old word may also mean flame.', 'protection, spark', 'over-guarded', 'Guard what matters.', 'The charm has become a wall.'),
 ('fearn', 'Fearn', 'F', 'Alder', 'r', 3, 'Alder grows with its feet in water and its timber lasts when wet, so it served for piles and foundations.', 'steadiness', 'waterlogged', 'You can stand in deep feelings.', 'Lift your feet out for a while.'),
 ('sail', 'Sail', 'S', 'Willow', 'r', 4, 'Willow bends readily and is woven into baskets. Its bark was also chewed for pain.', 'flexibility, relief', 'bending too far', 'Bend and you will not break.', 'Decide where you stop giving way.'),
 ('nin', 'Nin', 'N', 'Ash', 'r', 5, 'The name may mean a fork or loft; later tradition connects it with ash, the wood of spear shafts.', 'connection, reach', 'split loyalty', 'Join what is high to what is low.', 'The fork asks you to pick.'),
 ('uath', 'Uath', 'H', 'Hawthorn', 'l', 1, 'The word means fear or terror. Hawthorn, its usual tree, is still left standing in Irish fields as a fairy tree.', 'caution, respect', 'dread', 'Tread carefully here.', 'Name the fear and it shrinks.'),
 ('dair', 'Dair', 'D', 'Oak', 'l', 2, 'Oak. Irish place names with daire remember old oak woods, and the tree stood for strength and kingship.', 'strength, endurance', 'stubbornness', 'Hold your ground.', 'A stiff trunk catches the whole storm.'),
 ('tinne', 'Tinne', 'T', 'Holly', 'l', 3, 'Often read as holly; the word may also mean a bar of metal. Holly stays green and prickled all winter.', 'resilience, challenge', 'prickliness', 'Keep your color through the cold.', 'Your defences are scratching friends.'),
 ('coll', 'Coll', 'C', 'Hazel', 'l', 4, 'Hazel. In Irish story, nuts from nine hazels fall into a well and give wisdom to the salmon.', 'wisdom, insight', 'cleverness', 'Crack the nut: study it.', 'Knowing is not the same as wise.'),
 ('ceirt', 'Ceirt', 'Q', 'Apple', 'l', 5, 'Usually glossed as apple, though it may mean a bush or a rag. Irish tales send heroes to an isle of apple trees.', 'beauty, choice', 'temptation', 'Choose what truly feeds you.', 'The shine is doing the choosing.'),
 ('muin', 'Muin', 'M', 'Vine', 'x', 1, 'The word can mean neck, trick or love. Tradition reads it as a vine or thicket that climbs and binds.', 'affection, weaving', 'tangles', 'Let things intertwine.', 'Something is wound too tight.'),
 ('gort', 'Gort', 'G', 'Ivy', 'x', 2, 'Gort is a tilled field; later lists give it ivy, which climbs anything it can reach.', 'growth, persistence', 'overgrowth', 'Keep climbing.', 'Cut back what is smothering.'),
 ('ngetal', 'nGétal', 'NG', 'Reed', 'x', 3, 'Read as reed or broom. Reeds thatched roofs and bowed in wind without falling.', 'healing, shelter', 'swaying', 'Gather what will keep you dry.', 'Every breeze is moving you.'),
 ('straif', 'Straif', 'ST', 'Blackthorn', 'x', 4, 'Blackthorn flowers white before its leaves and bears sour sloes on fierce thorns.', 'hard truth', 'bitterness', 'Face the sharp part honestly.', 'Do not nurse the sourness.'),
 ('ruis', 'Ruis', 'R', 'Elder', 'x', 5, 'The word suggests redness, such as a blush. Elder is its tree, with white flowers and dark berries.', 'change, maturity', 'shame', 'Let one season end.', 'The blush is telling you something.'),
 ('ailm', 'Ailm', 'A', 'Pine', 'a', 1, 'Taken as pine or fir, tall enough to see from far off. It is the first of the vowels.', 'perspective', 'aloofness', 'Climb for the long view.', 'Come down where people are.'),
 ('onn', 'Onn', 'O', 'Gorse', 'a', 2, 'Gorse or furze, which blooms in yellow through much of the year on poor ground.', 'hope, plenty', 'scattered hope', 'There is gold on thin soil.', 'Gather your hopes into one.'),
 ('ur', 'Úr', 'U', 'Heather', 'a', 3, 'The word means earth or soil, and can mean fresh. Heather covers the upland with it.', 'grounding, renewal', 'burial', 'Return to the ground.', 'You are digging when you should plant.'),
 ('edad', 'Edad', 'E', 'Aspen', 'a', 4, 'Aspen leaves tremble in the least wind. The letter name itself is obscure.', 'sensitivity, courage', 'nerves', 'Shake, and do it anyway.', 'Find shelter before deciding.'),
 ('idad', 'Idad', 'I', 'Yew', 'a', 5, 'The last letter, read as yew: evergreen, very long lived and planted by churches.', 'endings, memory', 'stuck in the past', 'Honor what has been.', 'Let the old year close.'),
]


def og_marks(d, cx, cy, group, count, fill, length=110, gap=44, width=15):
    for i in range(count):
        y = cy + (i - (count - 1) / 2) * gap
        if group == 'r':
            a, b = (cx, y), (cx + length, y)
        elif group == 'l':
            a, b = (cx - length, y), (cx, y)
        elif group == 'x':
            a, b = (cx - length * .8, y + 26), (cx + length * .8, y - 26)
        else:
            a, b = (cx - 34, y), (cx + 34, y)
        d.line([(a[0] * S, a[1] * S), (b[0] * S, b[1] * S)], fill=fill, width=width * S)


def og_face(i, o):
    im = speckle(BARK, i + 60, 900)
    d = ImageDraw.Draw(im)
    frame(d, MOSS)
    d.line([(250 * S, 90 * S), (250 * S, 530 * S)], fill=INK, width=17 * S)
    og_marks(d, 250, 310, o[4], o[5], INK)
    d.text((400 * S, 105 * S), o[2], font=font(34), fill=MOSS, anchor='mm')
    words(d, 620, o[1], 52, INK)
    words(d, 690, o[3], 30, MOSS)
    return done(im)


def og_back():
    bone, gold = (228, 219, 198), (190, 158, 96)
    def half(d):
        d.line([(250 * S, 52 * S), (250 * S, 400 * S)], fill=gold, width=8 * S)
        og_marks(d, 250, 130, 'x', 4, bone, 105, 32, 8)
        og_marks(d, 250, 275, 'r', 3, bone, 80, 30, 8)
    def centre(d):
        for r, col in ((64, gold), (54, (34, 46, 34)), (16, bone)):
            dot(d, W / 2, H / 2, r, col)
        frame(d, gold)
    return turned((44, 60, 44), 77, half, centre)


def write(did, name, subtitle, description, suit_name, byline, history, cards, back, edge, rights):
    out = ROOT / did
    (out / 'cards').mkdir(parents=True, exist_ok=True)
    listed = []
    for i, (cid, label, image, context, up, rev, upright, turned_) in enumerate(cards):
        image.save(out / 'cards' / f'{cid}.webp', 'WEBP', quality=86)
        listed.append(dict(id=cid, name=label, arcana='oracle', suit='major', suitName=suit_name, rank=i + 1, shortLabel=str(i + 1), image=f'cards/{cid}.webp', rights=rights,
                           meaning=dict(context=context, keywordsUp=up.split(', '), keywordsRev=rev.split(', '), upright=upright, reversed=turned_)))
    back.save(out / 'back-v1.webp', 'WEBP', quality=90)
    manifest = dict(schemaVersion=1, id=did, name=name, subtitle=subtitle, creator='Cards drawn by MMTC', description=description, cardCount=len(listed),
                    dimensionsMm=dict(width=70, height=112, thickness=.5), edgeColor=edge, artworkLicense=rights, credit=rights,
                    back=dict(image='back-v1.webp', rights='Original MMTC design'), about=dict(byline=byline, history=history), cards=listed)
    (out / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n')
    print(did, len(listed))


write('geomancy', 'Geomancy', 'The sixteen figures · 16 cards', 'Sixteen figures of dots from one of the most widespread old ways of divining.', 'Figures',
      'Arab, African and European tradition', [
          'Geomancy, divination by the earth, began with marks or dots made in sand. It was practiced in the Arab world by the Middle Ages, spread into Europe in the twelfth century and has relatives in Africa.',
          'Each figure is four rows of one or two dots, giving sixteen in all. When used for divination, draw one and ask how it bears on your question.'],
      [(g[0], g[1], geo_face(i, g), g[4], g[5], g[6], g[7], g[8]) for i, g in enumerate(GEO)], geo_back(), '#60402a',
      'Original MMTC drawing of the traditional figures.')
write('ogham', 'Ogham', 'Irish tree letters · 20 cards', 'The twenty letters of the early Irish alphabet and the trees tradition gives them.', 'Letters',
      'Ireland · from about the 4th century', [
          'Ogham is an early Irish alphabet of strokes cut across a line, often along the edge of a standing stone. Most surviving inscriptions are names.',
          'Medieval scholars gave the letters meanings, many of them trees. Using them for divination is largely a modern practice, so take each one as a prompt.'],
      [(o[0], o[1], og_face(i, o), o[6], o[7], o[8], o[9], o[10]) for i, o in enumerate(OG)], og_back(), '#2c3c2c',
      'Original MMTC drawing of the ogham letters.')

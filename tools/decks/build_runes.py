#!/usr/bin/env python3
"""Elder Futhark rune stones: original drawn art (stroke paths), written contexts, table tile set."""
import json, random, pathlib
from PIL import Image, ImageDraw, ImageFilter, ImageChops

OUT = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks/elder-futhark'
W, H = 436, 600
RIGHTS = 'Original artwork © Mystic Madness Tarot Co.'

# id, name, letter, strokes on a 0..4 x 0..6 grid, context, keywordsUp, keywordsRev, upright, reversed (None = reads the same both ways)
R = [
 ('fehu','Fehu','f',['0,0 0,6','0,2 4,0','0,4 4,2'],"Wealth that walks: the name means cattle, the savings of early northern farmers. The Old English poem says wealth comforts anyone, yet should be shared freely.",['Wealth','Earnings','Generosity'],['Loss','Greed','Strain'],"Something you worked for is bearing. Enjoy it, and let some of it move to others.","Look at what you are clutching or spending without noticing. What is it for?"),
 ('uruz','Uruz','u',['0,6 0,0 4,2.5 4,6'],"The aurochs, a huge wild ox of old Europe, gives this rune its name in the Old English poem. It was fierce and hard to face. The last known one died in Poland in 1627.",['Strength','Vitality','Courage'],['Weakness','Force','Fatigue'],"Raw strength is available to you. Meet the hard thing with your whole body behind it.","Your power may be spent or misdirected. Rest, or aim before you push."),
 ('thurisaz','Thurisaz','th',['0,0 0,6','0,1.5 3,3 0,4.5'],"Thurs means a giant, a danger to gods and people in Norse story. The Old English poem calls it a thorn instead, sharp to anyone who grasps it.",['Protection','Warning','Threshold'],['Rashness','Exposure','Hurt'],"A boundary with a point on it. Pause at the doorway and defend what matters.","Grabbing now will sting. Slow down before you react."),
 ('ansuz','Ansuz','a',['0,0 0,6','0,0 3.5,2','0,2 3.5,4'],"The name points to a god, one of the Aesir. In Norse story Odin hung nine nights on a tree to win the runes, so this stave is tied to breath, speech and inspiration.",['Message','Insight','Voice'],['Confusion','Deceit','Silence'],"Listen closely: the right words are arriving, from you or to you.","Something is garbled or withheld. Ask again, plainly."),
 ('raidho','Raidho','r',['0,6 0,0 3.5,1.5 0,3 3.5,6'],"Raidho means riding or a journey. The Old English poem jokes that riding seems easy to a warrior indoors and much harder astride a horse on long roads.",['Journey','Rhythm','Right action'],['Delay','Detour','Restlessness'],"Set out. Keep a steady pace and the road will teach you the rest.","The plan looked easier from the couch. Adjust the route before giving up."),
 ('kenaz','Kenaz','k',['3.5,0.5 0.5,3 3.5,5.5'],"The Old English poem calls this a torch, pale and bright, burning where noble folk rest indoors. The Norse poems read the same stave as a sore, so fire here both lights and stings.",['Clarity','Craft','Spark'],['Dimness','Burnout','Blind spot'],"Light has come to the work. Make something with what you can now see.","The flame is low. Find what feeds it, or what is burning you."),
 ('gebo','Gebo','g',['0,0 4,6','4,0 0,6'],"Gift. In the old northern world a gift made a bond, and the saying went that a gift looks for a return. The Old English poem praises generosity as a support to those with nothing.",['Gift','Partnership','Exchange'],None,"A fair exchange is on offer. Give, receive, and honour the bond it makes.",None),
 ('wunjo','Wunjo','w',['0,6 0,0 3.5,1.5 0,3'],"Joy. The Old English poem says it belongs to one who knows little of sorrow and has plenty, good health and a secure home among others.",['Joy','Belonging','Ease'],['Alienation','Gloom','Strife'],"Let yourself be glad, and notice who you are glad with.","Joy feels far off. Reach toward one person or place that returns it."),
 ('hagalaz','Hagalaz','h',['0,0 0,6','4,0 4,6','0,2 4,4'],"Hail. The Old English poem calls it the whitest of grains, falling from the sky, tossed by wind and then turned to water. A farmer's crop could be flattened in minutes.",['Disruption','Weather','Release'],None,"Something outside your control breaks the pattern. Take cover, then see what the melt waters.",None),
 ('nauthiz','Nauthiz','n',['2,0 2,6','0.5,2 3.5,4'],"Need. The rune poems call it a tight band on the chest, yet one that can become a help if heeded in time. Friction is also how a need-fire was kindled.",['Need','Patience','Resolve'],['Want','Pressure','Resentment'],"Constraint is teaching you what matters. Work with it steadily.","Pressure is running the show. Name the real need underneath."),
 ('isa','Isa','i',['2,0 2,6'],"Ice. The Old English poem calls it very cold and very slippery, glittering like glass and fair to look at. Beautiful ground that will not yet bear a careless step.",['Stillness','Pause','Focus'],None,"Hold still. What is frozen is not finished; wait for the thaw.",None),
 ('jera','Jera','j / y',['2,0.5 0.5,2 2,3.5','2,2.5 3.5,4 2,5.5'],"Year, and above all a good harvest. The Norwegian poem calls plenty a gift to people and recalls the legendary King Frodi, whose reign was remembered for peace and full barns.",['Harvest','Cycle','Reward'],None,"Effort ripens in its season. Keep tending; it is coming round.",None),
 ('eihwaz','Eihwaz','ei',['2,0 2,6','2,0 3.5,1.5','2,6 0.5,4.5'],"The yew: evergreen, very long-lived, poisonous, and prized for bows. The Old English poem calls it rough outside and firm in the earth, a keeper of fire.",['Endurance','Protection','Change'],None,"Stay rooted through a long passage. You are tougher than the season.",None),
 ('perthro','Perthro','p',['0.5,0 0.5,6','0.5,0 2,1.5 3.5,0','0.5,6 2,4.5 3.5,6'],"No one is certain what the name meant. The Old English poem links it to play and laughter in the hall, so many readers see a dice cup: chance, and what is not yet shown.",['Chance','Mystery','Play'],['Secrets','Stagnation','Bad bet'],"Cast and see. Something hidden has room to surprise you.","The game may be tilted or the secret heavy. Do not stake more than you can lose."),
 ('algiz','Algiz','z',['2,0 2,6','0,0 2,2.5 4,0'],"The stave branches like antlers or a raised hand. The Old English poem pairs it with a sharp marsh sedge that cuts whoever tries to seize it, a plant that guards itself.",['Guarding','Sanctuary','Awareness'],['Vulnerability','Alarm','Lowered guard'],"You are sheltered if you stay alert. Keep your edges.","A defence is thin. Step back and protect your energy."),
 ('sowilo','Sowilo','s',['3.5,0 0.5,2.2 3.5,3.8 0.5,6'],"The sun. The Old English poem says seafarers always hope in it as they cross the water, until their ship brings them to land.",['Sun','Success','Guidance'],None,"Steer by the clear thing. Warmth and direction are with you.",None),
 ('tiwaz','Tiwaz','t',['2,0 2,6','0,2 2,0 4,2'],"Named for Tyr. When the gods bound the wolf Fenrir, Tyr put his hand in its jaws as a pledge of good faith, and lost it. The rune speaks of keeping your word at a cost.",['Justice','Honour','Commitment'],['Imbalance','Retreat','Broken word'],"Do the right thing even though it costs something.","A promise or a fight is lopsided. Check what you are willing to give."),
 ('berkano','Berkano','b',['0,0 0,6','0,0 3.5,1.5 0,3 3.5,4.5 0,6'],"Birch, among the first trees to return to open ground. The Old English poem says it sends up shoots without seed and lifts a lovely crown of leaves.",['Growth','Birth','Care'],['Stall','Neglect','Smothering'],"A new beginning wants gentle tending. Protect the young shoot.","Growth is held back. See whether it needs water or room."),
 ('ehwaz','Ehwaz','e',['0,6 0,0 2,2 4,0 4,6'],"Horse. The Old English poem praises it as a joy to nobles and a comfort to the restless. Horse and rider only travel well when they trust each other.",['Trust','Teamwork','Movement'],['Mistrust','Mismatch','Impatience'],"Move together. Progress comes through a partner you can rely on.","You and your mount are pulling apart. Rebuild trust before speed."),
 ('mannaz','Mannaz','m',['0,6 0,0 4,3','4,6 4,0 0,3'],"Human being. The Old English poem says people are dear to one another in their joy, though each must one day part. The stave looks like two figures holding each other.",['Humanity','Self','Community'],['Isolation','Self-doubt','Pride'],"See yourself among others: you give help and you may ask for it.","You are standing apart, above or below. Come back level."),
 ('laguz','Laguz','l',['1,6 1,0 3.5,2.5'],"Water or a lake. The Old English poem says the sea seems endless to people who venture out on a rolling ship that will not answer its bridle.",['Flow','Intuition','Depth'],['Overwhelm','Drift','Fear'],"Trust what you sense beneath the surface, and go with the current.","The water is rough. Find something steady before you go further."),
 ('ingwaz','Ingwaz','ng',['2,0.5 4,3 2,5.5 0,3 2,0.5'],"Named for Ing, a god or hero. The Old English poem says he was first seen among the East Danes, then left eastward over the waves with his wagon behind him.",['Seed','Gestation','Completion'],None,"Something is gathering strength in private. Let it finish before you show it.",None),
 ('dagaz','Dagaz','d',['0,0 0,6 4,0 4,6 0,0'],"Day. The Old English poem calls daylight the Maker's messenger, dear to all, a hope to rich and poor alike.",['Dawn','Breakthrough','Balance'],None,"The turn has come: what was dark is showing itself plainly.",None),
 ('othala','Othala','o',['0,6 4,2.5 2,0 0,2.5 4,6'],"Ancestral land, the home estate handed down in a family. The Old English poem says it is dear to everyone who can live there rightly and in peace.",['Home','Inheritance','Belonging'],['Uprooting','Family strain','Clinging'],"Tend what was handed to you, and choose what you will hand on.","Something about home or inheritance is unsettled. Keep what nourishes; release the rest."),
]

def rounded(size, r):
    m = Image.new('L', size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, size[0]-1, size[1]-1], r, fill=255); return m

def stone(seed, base=(92, 88, 86)):
    rnd = random.Random(seed)
    im = Image.new('RGB', (W, H), base)
    for scale, amount in ((6, 26), (28, 16), (2, 10)):
        n = Image.effect_noise((W // scale + 1, H // scale + 1), 60).resize((W, H), Image.BICUBIC)
        layer = Image.merge('RGB', [n.point(lambda v, c=c: max(0, min(255, c + (v - 128) * amount // 40))) for c in base])
        im = Image.blend(im, layer, .5)
    d = ImageDraw.Draw(im)
    for _ in range(420):
        x, y, r = rnd.uniform(0, W), rnd.uniform(0, H), rnd.uniform(.5, 2.4)
        v = rnd.choice((-30, -18, 22, 36))
        d.ellipse([x-r, y-r, x+r, y+r], fill=tuple(max(0, min(255, c + v)) for c in base))
    # soft bevel: lit from the top left
    m = rounded((W, H), 74)
    inner = ImageChops.offset(m, 14, 18).filter(ImageFilter.GaussianBlur(16))
    im = Image.composite(Image.new('RGB', (W, H), (215, 208, 200)), im, ImageChops.subtract(m, inner).point(lambda v: v // 3))
    inner = ImageChops.offset(m, -14, -18).filter(ImageFilter.GaussianBlur(16))
    im = Image.composite(Image.new('RGB', (W, H), (20, 16, 16)), im, ImageChops.subtract(m, inner).point(lambda v: v // 2))
    return im

def carve(im, strokes, color=(168, 46, 36)):
    S = 62; ox, oy = (W - 4*S)/2, (H - 6*S)/2
    xs = [float(p.split(',')[0]) for s in strokes for p in s.split()]
    ox += (4 - (min(xs) + max(xs))) * S / 2  # centre the glyph
    def line(dx, dy, fill, width):
        d = ImageDraw.Draw(im)
        for s in strokes:
            pts = [(ox + float(a)*S + dx, oy + float(b)*S + dy) for a, b in (p.split(',') for p in s.split())]
            d.line(pts, fill=fill, width=width, joint='curve')
            for x, y in pts: d.ellipse([x-width/2, y-width/2, x+width/2, y+width/2], fill=fill)
    line(3, 4, (190, 180, 170), 30)   # lit lower lip of the cut
    line(-2, -3, (30, 18, 16), 30)    # shadowed upper lip
    line(0, 0, color, 25)             # reddened groove
    return im

def save(im, path):
    out = im.convert('RGBA'); out.putalpha(rounded((W, H), 74)); out.save(path, 'WEBP', quality=88, method=6)
    return out

def main():
    (OUT / 'cards').mkdir(parents=True, exist_ok=True)
    cards = []
    for i, (cid, name, letter, strokes, ctx, up, rev, u, r) in enumerate(R):
        save(carve(stone(i + 1), strokes), OUT / 'cards' / f'{cid}.webp')
        cards.append(dict(id=cid, name=name, arcana='oracle', suit='futhark', suitName='Elder Futhark', rank=i, shortLabel=name[:3], image=f'cards/{cid}.webp', rights=RIGHTS, source=None,
            meaning=dict(context=ctx + f' Sound: {letter}.', keywordsUp=up, keywordsRev=rev or up, upright=u,
                         reversed=r or 'This stave looks the same either way up, so it has no reversed face. Read it as above.')))
    back = save(stone(99), OUT / 'back-v1.webp')
    pile = Image.new('RGBA', (W * 2, H * 2), (0, 0, 0, 0))
    for seed, (x, y, a) in enumerate([(30, 40, -24), (330, 20, 17), (190, 130, -6), (420, 170, 31)]):
        t = back.copy().resize((int(W*.68), int(H*.68))).rotate(a, expand=True, resample=Image.BICUBIC)
        sh = Image.new('RGBA', t.size, (0, 0, 0, 0)); sh.paste((0, 0, 0, 120), mask=t.split()[3])
        pile.alpha_composite(sh.filter(ImageFilter.GaussianBlur(8)), (x + 8, y + 12) if y + 12 >= 0 else (x, y))
        pile.alpha_composite(t, (x, y))
    pile = pile.crop(pile.getbbox()); pile.thumbnail((520, 600)); pile.save(OUT / 'pile4.webp', 'WEBP', quality=86)
    manifest = dict(schemaVersion=1, id='elder-futhark', name='Elder Futhark Runes', subtitle='24 rune stones', creator='Mystic Madness Tarot Co.',
        description='The 24 staves of the oldest runic alphabet, with what the old rune poems say about their names.', cardCount=24,
        dimensionsMm=dict(width=25.4, height=34.9, thickness=6), edgeColor='#4a4544', artworkLicense=RIGHTS,
        back=dict(image='back-v1.webp', rights=RIGHTS, source=None),
        about=dict(byline='Elder Futhark · 24 runes', history=[
            'The Elder Futhark is the oldest known runic alphabet, used by Germanic-speaking peoples from around the second century. Its name spells its first six sounds.',
            'No rune poem for these 24 survives. The stories here lean on the later Old English, Norwegian and Icelandic poems, and the names are reconstructions.',
            'Casting runes for guidance, and reading them reversed, is largely a modern practice. Take it as a prompt for reflection.']),
        cards=cards)
    (OUT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1))
    print(len(cards))

main()

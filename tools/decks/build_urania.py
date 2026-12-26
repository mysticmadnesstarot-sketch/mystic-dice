"""Urania's Mirror deck: faces, back, manifest. Art: Commons scans in /tmp/art/urania."""
import json,pathlib
from PIL import Image,ImageDraw,ImageFont
R=pathlib.Path(__file__).resolve().parents[2]; src=pathlib.Path('/tmp/art/urania')
it=json.load(open(src/'manifest.json'))['items']
# file index | id | name | story | upright keys | reversed keys | upright | reversed
T='''86|andromeda|Andromeda|Queen Cassiopeia boasted of her beauty, and her daughter Andromeda was chained to a sea rock to pay for it, until Perseus freed her. This plate also crowns her neighbor with a star group honoring Frederick the Great, later dropped from maps.|release,rescue,dignity|bound,blame,waiting|A tie that was never yours to carry can come off. Accept the help.|Check whose boast you are paying for.
43|aquarius|Aquarius|Greek tellers said this water carrier was Ganymede, a shepherd boy lifted by Zeus's eagle to pour for the gods. Below him floats a hot-air balloon, a new marvel that astronomers briefly placed in the sky.|pouring,service,ideas|drought,detachment,spills|Share what you carry. Fresh thinking is welcome.|You may be giving from an empty jar.
77|aquila|Aquila and Delphinus|The eagle carried thunderbolts for Zeus, and the dolphin was honored for finding the sea nymph Amphitrite when she hid from Poseidon. Antinous, a youth mourned by the emperor Hadrian, flies with the eagle here.|messenger,loyalty,rise|errand,grief,overreach|Carry the message faithfully and take the high view.|Ask whose errand you are on.
47|aries|Aries|A golden ram flew two children away from a cruel stepmother. The boy reached safety, and the ram's fleece became the prize Jason later sailed to win. A small fly buzzes above, once its own constellation.|beginning,courage,escape|rashness,fall,impatience|Make the first leap, and hold on tight.|Slow down before you lose your grip.
50|auriga|Auriga|The charioteer holds a she-goat and her kids. Its bright star Capella means little goat, linked in myth with the goat that nursed the infant Zeus. A driver who minds small animals is an odd, gentle sight.|steering,care,skill|loose reins,burden,distraction|Take the reins, and look after what rides with you.|You cannot drive well with your arms this full.
52|bootes|Boötes|The herdsman drives the Great Bear around the pole with his hunting dogs. Above the dogs sits a lock of hair: Queen Berenice cut hers as an offering for her husband's safe return, and an astronomer said it rose to the sky.|tending,devotion,pursuit|circling,sacrifice,restless|Keep steady watch and keep your promises.|You may be chasing something that only goes round.
56|camelopardalis|Camelopardalis|A faint patch of sky became a giraffe on maps of the 1600s; the old name means camel-leopard. Beside it stand a reindeer and a harvest keeper, inventions that astronomers have since retired.|reach,novelty,patience|awkward,invented,overlooked|Look higher and name the thing nobody else has noticed.|A clever label is not the same as something real.
59|cancer|Cancer|While Hercules fought the Hydra, Hera sent a crab to pinch his foot. It was crushed at once, and she honored it with a place in the sky anyway. Loyalty counted, even in a losing part.|protection,home,loyalty|shell,clinging,nipping|Defend what you love. Small efforts are seen.|Retreating and pinching will not settle it.
61|canis-major|Canis Major and Lepus|The great dog, home of Sirius, the brightest night star, leaps after a hare. Egyptians watched for Sirius to reappear before dawn around the time of the Nile flood. Here too flies Noah's dove.|devotion,alertness,timing|chasing,fright,heat|Watch for your signal, then move.|Not everything that runs needs chasing.
66|capricornus|Capricornus|A goat with a fish's tail: one tale says the god Pan leapt into a river to flee the monster Typhon, and changed only halfway. The creature goes back to Mesopotamia, where it belonged to a god of waters.|ambition,adapting,endurance|split,coldness,slog|Use both your climbing and your swimming.|You are half in one plan and half in another.
69|cassiopeia|Cassiopeia|The vain queen sits in her chair, combing her hair. Because she circles the pole, she spends part of each night upside down, which storytellers took as her lesson. Her five bright stars make an easy W.|self-regard,beauty,presence|vanity,boasting,tumble|Enjoy your own worth, without comparing it.|What you brag about may tip you over.
74|cepheus|Cepheus|Andromeda's father, a king, was told only his daughter's sacrifice would save the land, and agreed. He sits crowned among the stars near the family he nearly lost.|authority,duty,counsel|compromise,weakness,regret|Lead, and weigh who bears the cost of your decision.|Do not hand someone else the price of peace.
80|draco|Draco and Ursa Minor|A dragon coils around the Little Bear, whose tail holds the pole star. In one story Draco guarded golden apples until Hercules came. About five thousand years ago a star in the dragon was the pole star.|guarding,constancy,north|hoarding,coils,lost bearing|Find the still point and circle it patiently.|Guarding too tightly can tie you in knots.
83|gemini|Gemini|Castor was mortal and Pollux was not. When Castor died, his brother asked to share his immortality, and the two took turns below and above. Sailors counted on the Twins in storms.|partnership,sharing,dialogue|imbalance,doubling,distance|Share your strength with your other half.|Two voices are pulling. Hear both.
89|hercules|Hercules|The hero kneels, club in hand, with the Northern Crown nearby. Greek star writers first called the figure simply the Kneeler, a man at hard labor with no name. Heroism can begin on one knee.|effort,strength,labor|strain,pride,exhaustion|Do the next labor. Kneeling is not giving up.|Muscle alone will not do this one.
25|hydra|Hydra, Corvus and Crater|A crow sent by Apollo to fetch water dawdled for ripe figs, then blamed a water snake. Apollo set crow, cup and snake in the sky, with the cup forever just out of the bird's reach.|honesty,consequence,length|excuses,delay,temptation|Own the delay and tell it straight.|The blame you are passing will stay in view.
27|cygnus|Cygnus and Lyra|The swan flies beside the lyre of Orpheus, whose music could charm animals and even the lord of the dead. He lost his wife by looking back too soon. A lizard, fox and goose share the plate.|music,grace,devotion|looking back,longing,doubt|Let what you make speak for you.|Keep walking. Looking back may undo it.
29|leo|Leo|Hercules' first labor was the Nemean lion, whose hide no weapon could pierce. Its bright star Regulus means little king. A smaller lion, added in the 1600s, walks above.|courage,heart,command|pride,roar,bluster|Stand in your own light, generously.|A loud roar may be covering a sore paw.
30|libra|Libra|These scales were once the claws of the Scorpion, and Romans came to see them as a balance. It is the only sign of the zodiac that is an object rather than a living thing.|balance,fairness,weighing|tilt,indecision,bias|Weigh it honestly and then decide.|One side has your thumb on it.
31|lynx|Lynx|Johannes Hevelius, a Danzig brewer and astronomer, named this faint stretch for the lynx around 1687, saying you needed a lynx's eyes to see it. A telescope honoring William Herschel sits below.|keen sight,subtlety,study|faintness,suspicion,squinting|Look closely. The quiet detail matters.|You may be straining to see what is not there.
32|monoceros|Monoceros and Canis Minor|The unicorn is a late arrival, drawn into a dim gap beside the little dog. At its feet is a printing workshop, a constellation invented to honor printing and later abandoned.|rarity,companionship,craft|fantasy,oddity,unfinished|Trust the rare thing, and do the craft that records it.|Separate the wish from the fact.
34|ophiuchus|Ophiuchus|The serpent holder is linked with Asclepius, the healer so skilled he could revive the dead, until Zeus struck him down. A snake on a staff still marks medicine.|healing,knowledge,handling|overstepping,venom,fatigue|Handle the difficult thing calmly. Skill heals.|Even good help has limits.
35|orion|Orion|A giant hunter lifts his club against a lion's skin. One story says he boasted he could kill any animal, and a scorpion was sent to stop him. They were placed apart: as one rises, the other sets.|boldness,pursuit,prowess|boasting,sting,excess|Go after it with your whole body.|The claim is getting bigger than the plan.
36|pegasus|Pegasus|The winged horse sprang from Medusa's blood, and where its hoof struck Mount Helicon a spring of poets burst out. The plate shows only its front half, upside down, beside a little horse.|inspiration,flight,freedom|flightiness,fall,unbridled|Let the idea lift you, and draw from the spring.|Come down long enough to finish something.
37|perseus|Perseus|Perseus carries Medusa's head, having watched her reflection in a shield to avoid being turned to stone. The star Algol in the head dims every few days, as one star passes before another.|strategy,courage,rescue|staring,harshness,delay|Face it indirectly if you must, but face it.|Do not look so hard at the fear that you freeze.
38|pisces|Pisces|Venus and Cupid, fleeing the monster Typhon, became two fish and tied themselves together with a cord so they would not lose each other. The ribbon still joins them.|connection,compassion,flow|tangle,escape,drifting|Stay tied to the ones you love while the water is rough.|Notice whether the cord holds you or only tugs.
39|sagittarius|Sagittarius|A centaur draws his bow toward the heart of the Scorpion. His stars look toward the center of our galaxy. A laurel crown lies at his feet, with a microscope and telescope beside it.|aim,quest,learning|scatter,overshoot,bluntness|Pick the target and draw fully.|Too many arrows, not enough aim.
40|scorpio|Scorpius|The scorpion that stopped Orion keeps its curled sting raised. Its red star Antares was named as a rival of Mars for its color. Many cultures saw a creature here, some a fishhook.|intensity,truth,transformation|sting,grudge,secrecy|Go to the real matter, even if it is sharp.|Put the sting down before it lands on you.
20|cetus|Cetus|The sea monster sent for Andromeda was turned to stone by Medusa's head. Its star Mira, meaning wonderful, fades from view and returns over about eleven months. A chemist's furnace and an electric machine sit below.|depths,return,wonder|overwhelm,fading,dread|What disappeared may brighten again. Wait and watch.|The monster looks biggest while you refuse to look.'''
rows=[l.split('|') for l in T.split('\n')]
ids=[];entries=[];mine=[]
def font(s,f='DejaVuSerif'): return ImageFont.truetype(f'/usr/share/fonts/truetype/dejavu/{f}.ttf',s)
out=R/'public/cards/decks/urania-mirror'; (out/'cards').mkdir(parents=True,exist_ok=True)
crop={27:(.124,.146,.898,.814),40:(.14,.10,.81,.87)}
for idx,i,name,story,ku,kr,up,rev in rows:
    k=int(idx); im=Image.open(src/it[k-1]['file']).convert('RGB')
    if k in crop:
        a,b,c,d=crop[k]; im=im.crop((int(a*im.width),int(b*im.height),int(c*im.width),int(d*im.height)))
    wide=im.width>im.height  # wide plates are laid out landscape, then stored turned a quarter
    W,H=(750,500) if wide else (500,750); card=Image.new('RGB',(W,H),(236,229,210)); d=ImageDraw.Draw(card)
    bw,bh=(W-36,H-92) if wide else (468,600)
    s=min(bw/im.width,bh/im.height); im=im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS)
    card.paste(im,((W-im.width)//2,18+(bh-im.height)//2 if wide else (640-im.height)//2+8))
    fs=30 if wide else 34
    while d.textlength(name,font=font(fs))>W-60: fs-=1
    d.text((W/2,H-52 if wide else 685),name,font=font(fs),fill=(40,36,32),anchor='mm')
    d.text((W/2,H-24 if wide else 722),'URANIA’S MIRROR · 1824',font=font(13 if wide else 14),fill=(120,100,70),anchor='mm')
    d.rectangle([10,10,W-10,H-10],outline=(150,120,75),width=2)
    if wide: card=card.transpose(Image.ROTATE_90)
    card.save(out/'cards'/f'{i}.webp','WEBP',quality=86)
    meaning=dict(context=story,keywordsUp=ku.split(','),keywordsRev=kr.split(','),upright=up,reversed=rev)
    entries.append(dict(title=it[k-1]['title'],id=i,name=name,suit='major',meaning=meaning))
    mine.append(dict(id=i,name=name,arcana='oracle',suit='major',suitName='Constellations',rank=len(mine)+1,shortLabel=str(len(mine)+1),image=f'cards/{i}.webp',rights='Public domain 1824 prints; scans via Wikimedia Commons.',source=it[k-1].get('page',''),meaning=meaning,**({'sideways':True} if wide else {})))
json.dump(entries,open(R/'tools/decks/meanings/urania-mirror-all.json','w'),ensure_ascii=False,indent=1)
man=dict(schemaVersion=1,id='urania-mirror',name='Urania’s Mirror',subtitle=f'London · 1824 · {len(mine)} cards',creator='Engraved by Sidney Hall',
 description='Hand-colored constellation cards from 1820s London.',cardCount=len(mine),dimensionsMm=dict(width=80,height=120,thickness=.5),edgeColor='#1b2748',
 artworkLicense='Public domain 1824 prints; scans via Wikimedia Commons.',credit='Urania’s Mirror, engraved by Sidney Hall, London, 1824. Public domain, via Wikimedia Commons.',
 back=dict(image='back-v2.webp',rights='Original MMTC design, not an archival back'),
 about=dict(byline='London · 1824',history=['Urania’s Mirror was a boxed set of 32 constellation cards sold in London to teach the night sky. Urania is the Greek Muse of astronomy.',
 'The original cards had small holes at the main stars, so holding one to a lamp showed the pattern shining. The designer was credited only as “a lady”, long a puzzle.',
 'This is a selection of 29 views, some of which show constellations astronomers no longer use. It was made to teach the stars. When used for divination, each constellation brings its figure and story to your question, and the readings are our own.']),cards=mine)
(out/'manifest.json').write_text(json.dumps(man,ensure_ascii=False,indent=1)+'\n')
# back: a celestial chart with Orion's stars pricked through it, as the 1824 cards were. Same either way up.
import math
K=3;W,H=500,750;CX,CY=250,375
NAVY,DEEP,BRASS,IVORY=(27,39,72),(17,25,50),(196,166,104),(244,236,214)
b=Image.new('RGB',(W*K,H*K),DEEP);d=ImageDraw.Draw(b)
def at(r,a): return ((CX+r*math.cos(a))*K,(CY+r*math.sin(a))*K)
def ring(r,col,w): d.ellipse([(CX-r)*K,(CY-r)*K,(CX+r)*K,(CY+r)*K],outline=col,width=round(w*K))
R0=344
d.ellipse([(CX-R0)*K,(CY-R0)*K,(CX+R0)*K,(CY+R0)*K],fill=NAVY)
for r in (90,160,232,304): ring(r,(66,78,112),1)
for n in range(24):
    a=n*math.pi/12; d.line([at(90,a),at(R0,a)],fill=(66,78,112),width=K)
ring(R0,BRASS,2.5);ring(R0-16,BRASS,1)
for n in range(180):
    a=n*math.pi/90; d.line([at(R0-(16 if n%5==0 else 8),a),at(R0,a)],fill=BRASS,width=K)
def star(x,y,r,col=IVORY):
    d.polygon([((x+(r if k%2==0 else r*.3)*math.cos(k*math.pi/4-math.pi/2))*K,(y+(r if k%2==0 else r*.3)*math.sin(k*math.pi/4-math.pi/2))*K) for k in range(8)],fill=col)
    d.ellipse([(x-r*.34)*K,(y-r*.34)*K,(x+r*.34)*K,(y+r*.34)*K],fill=col)
# Orion: shoulders, belt, feet, head
orion={'bet':(196,142),'gam':(302,160),'lam':(254,96),'zet':(228,238),'eps':(250,228),'del':(272,218),'sai':(208,322),'rig':(318,304)}
lines=[('lam','bet'),('lam','gam'),('bet','zet'),('gam','del'),('zet','eps'),('eps','del'),('zet','sai'),('del','rig')]
size={'bet':19,'rig':20,'gam':14,'eps':13,'zet':13,'del':12,'sai':12,'lam':11}
import random
random.seed(1824); dust=[(random.uniform(40,460),random.uniform(46,372),random.uniform(1,2.6)) for _ in range(70)]
for flip in (False,True):
    f=lambda p:(W-p[0],H-p[1]) if flip else p
    for a,c in lines: d.line([tuple(v*K for v in f(orion[a])),tuple(v*K for v in f(orion[c]))],fill=BRASS,width=2*K)
    for x,y,r in dust: star(*f((x,y)),r,(150,160,190))
    for n,p in orion.items(): star(*f(p),size[n])
ring(40,BRASS,2.5);ring(31,IVORY,1)
for n in range(16):
    a=n*math.pi/8; L=27 if n%2==0 else 17
    d.polygon([at(L,a),at(7,a+.5),at(7,a-.5)],fill=BRASS)
d.ellipse([(CX-7)*K,(CY-7)*K,(CX+7)*K,(CY+7)*K],fill=IVORY)
m=Image.new('L',b.size);ImageDraw.Draw(m).rounded_rectangle([18*K,18*K,(W-18)*K,(H-18)*K],radius=24*K,fill=255)
b=Image.composite(b,Image.new('RGB',b.size,DEEP),m)
ImageDraw.Draw(b).rounded_rectangle([18*K,18*K,(W-18)*K,(H-18)*K],radius=24*K,outline=BRASS,width=3*K)
b.resize((W,H),Image.LANCZOS).save(out/'back-v2.webp','WEBP',quality=92)
print(len(mine),sum(1 for c in mine if c.get('sideways')),'sideways')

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
 back=dict(image='back-v5.webp',rights='Original MMTC design, not an archival back'),
 about=dict(byline='London · 1824',history=['Urania’s Mirror was a boxed set of 32 constellation cards sold in London to teach the night sky. Urania is the Greek Muse of astronomy.',
 'The original cards had small holes at the main stars, so holding one to a lamp showed the pattern shining. The designer was credited only as “a lady”, long a puzzle.',
 'This is a selection of 29 views, some of which show constellations astronomers no longer use. It was made to teach the stars. When used for divination, each constellation brings its figure and story to your question, and the readings are our own.']),cards=mine)
(out/'manifest.json').write_text(json.dumps(man,ensure_ascii=False,indent=1)+'\n')
# back: a layered celestial chart full of constellations, their stars lit from behind as on the 1824 cards.
# Everything is drawn for one half and repeated at a half turn, so it reads the same either way up.
import math,random
from PIL import ImageChops,ImageFilter
K=3;W,H=500,750;CX,CY=250,375
NAVY,DEEP,BRASS,DIMBRASS,IVORY,LINE=(48,72,96),(35,53,74),(184,158,112),(132,124,104),(240,233,214),(92,114,134)
CREAM,RULE,CORAL=(236,229,210),(150,120,75),(206,110,92)
size=(W*K,H*K);random.seed(1824)
half_turn=lambda p:(W-p[0],H-p[1])
def both(mask): return ImageChops.lighter(mask,mask.rotate(180))
def paint(img,col,mask,strength=1.0):
    img.paste(Image.new('RGB',size,col),(0,0),mask.point(lambda v:int(v*strength)))
# ground: light pooled in the middle, with a band of milky way across it
g=Image.radial_gradient('L').resize((int(W*1.7)*K,int(H*1.25)*K))
g=g.crop(((g.width-size[0])//2,(g.height-size[1])//2,(g.width+size[0])//2,(g.height+size[1])//2))
b=Image.composite(Image.new('RGB',size,DEEP),Image.new('RGB',size,(60,87,110)),g.point(lambda v:min(255,int(v*1.25))))
def noise(cell):
    w,h=W//cell+2,H//cell+2
    n=Image.frombytes('L',(w,h),bytes(random.getrandbits(8) for _ in range(w*h)))
    return n.resize(size,Image.BICUBIC)
band=Image.new('L',size);ImageDraw.Draw(band).line([(-40*K,560*K),(540*K,190*K)],fill=255,width=120*K)
band=band.filter(ImageFilter.GaussianBlur(38*K))
cloud=ImageChops.multiply(ImageChops.multiply(noise(34),noise(11)),band).point(lambda v:min(255,v*3))
paint(b,(150,166,176),both(cloud),.16)
dust=Image.new('L',size);dd=ImageDraw.Draw(dust)
def dot(dr,x,y,r,v): dr.ellipse([(x-r)*K,(y-r)*K,(x+r)*K,(y+r)*K],fill=v)
for _ in range(1400):
    t=random.random();x=-20+540*t+random.gauss(0,22);y=548-343*t+random.gauss(0,34)
    dot(dd,x,y,random.uniform(.25,.9),random.randint(80,220))
for _ in range(260): dot(dd,random.uniform(20,480),random.uniform(20,730),random.uniform(.3,1.2),random.randint(70,210))
paint(b,IVORY,both(dust))
# engraved chart
lines,brass,dim=(Image.new('L',size) for _ in range(3))
dl,db,dm=(ImageDraw.Draw(m) for m in (lines,brass,dim))
def at(r,a,c=(CX,CY)): return ((c[0]+r*math.cos(a))*K,(c[1]+r*math.sin(a))*K)
def ring(dr,r,w,c=(CX,CY),v=255): dr.ellipse([(c[0]-r)*K,(c[1]-r)*K,(c[0]+r)*K,(c[1]+r)*K],outline=v,width=max(1,round(w*K)))
R0=350
for r in (70,100,150,200,250,292): ring(dl,r,.8)
for n in range(48):
    a=n*math.pi/24;dl.line([at(100 if n%4==0 else 200,a),at(292,a)],fill=255,width=K if n%4==0 else 2)
for n in range(120):  # ecliptic, broken line
    if n%2==0:
        pts=[]
        for t in (n,n+1):
            a=t*math.pi/60;x,y=168*math.cos(a),262*math.sin(a);c,s_=math.cos(.42),math.sin(.42)
            pts.append(((CX+x*c-y*s_)*K,(CY+x*s_+y*c)*K))
        dm.line(pts,fill=255,width=K)
for r,w in ((R0,3),(R0-7,.8),(R0-40,.8),(R0-46,2)): ring(db,r,w)
glyph=font(21*K,'DejaVuSans')
for n in range(36):
    a=-math.pi/2+n*math.pi/18;x,y=at(R0-23.5,a)
    if n%3==0:
        if y>=CY*K: continue  # the half turn supplies the lower signs; both would overprint
        t=Image.new('L',(40*K,40*K));ImageDraw.Draw(t).text((20*K,20*K),chr(0x2648+(n//3)%12)+'\ufe0e',font=glyph,fill=255,anchor='mm')
        t=t.rotate(-math.degrees(a)-90,resample=Image.BICUBIC)
        brass.paste(255,(round(x)-20*K,round(y)-20*K),t)
    else:
        db.polygon([at(R0-18,a),at(R0-23.5,a+.009),at(R0-29,a),at(R0-23.5,a-.009)],fill=255)
for n in range(240):
    a=n*math.pi/120;db.line([at(R0-(56 if n%5==0 else 51),a),at(R0-46,a)],fill=255,width=2)
def compass(dr,x,y,r,v=255):
    for n in range(8):
        a=n*math.pi/4-math.pi/2;L=r if n%2==0 else r*.5
        dr.polygon([at(L,a,(x,y)),at(r*.17,a+math.pi/2,(x,y)),at(r*.17,a-math.pi/2,(x,y))],fill=v)
# corners: a crescent moon and a small compass star, outside the great circle
moon=Image.new('L',size);mo=ImageDraw.Draw(moon)
dot(mo,62,66,19,255);dot(mo,70,60,17,0)
brass=ImageChops.lighter(brass,moon);db=ImageDraw.Draw(brass)
compass(db,438,64,22);ring(db,28,1,(438,64));ring(db,29,1,(62,66))
for x,y,r in ((100,44,6),(40,112,5),(398,42,5),(461,110,6),(118,72,3),(384,76,3)): compass(db,x,y,r)
coral=Image.new('L',size);dc=ImageDraw.Draw(coral)
# the centre: a sunburst inside two rings
for n in range(48):
    a=n*math.pi/24;L=68 if n%2==0 else 56
    dc.polygon([at(L,a),at(42,a+.04),at(42,a-.04)],fill=255)
ring(dc,42,3);ring(dc,35,.8)
compass(dc,CX,CY,33)
paint(b,LINE,both(lines));paint(b,DIMBRASS,both(dim))
shadow=both(brass).filter(ImageFilter.GaussianBlur(3*K))
paint(b,DEEP,ImageChops.offset(shadow,2*K,3*K),.9)
paint(b,BRASS,both(brass));paint(b,CORAL,coral)
# Constellations in their true shapes: (stars, joins, centre, scale, turn in degrees)
def chain(*n): return list(zip(n,n[1:]))
sky=[
 # Cygnus
 ([(0,-52),(0,-18),(0,52),(-30,-2),(-52,6),(30,-32),(52,-44)],chain(0,1,2)+chain(4,3,1,5,6),(250,166),.98,14),
 # the Plough
 ([(-58,-14),(-36,-20),(-16,-12),(4,0),(8,24),(44,30),(52,4)],chain(0,1,2,3,4,5,6,3),(112,152),1.0,-6),
 # Cassiopeia
 ([(-40,-10),(-22,16),(0,-2),(20,20),(40,-14)],chain(0,1,2,3,4),(382,150),1.05,8),
 # Leo
 ([(-58,16),(-26,-4),(-22,24),(26,24),(30,0),(20,-18),(30,-34),(46,-30)],chain(0,1,4,3,2,0)+chain(1,2)+chain(4,5,6,7),(112,262),.95,-4),
 # Scorpius
 ([(34,-48),(44,-32),(42,-14),(22,-30),(6,-16),(-6,4),(-10,28),(-22,44),(-42,42),(-46,24),(-34,18)],chain(0,3,4,5,6,7,8,9,10)+chain(1,3,2),(392,260),1.0,0),
 # Lyra
 ([(0,-30),(-4,-10),(14,-4),(6,26),(-12,20)],chain(0,1,2,3,4,1),(250,272),.92,-10),
 # Corona Borealis
 ([(-24,-8),(-18,8),(-4,16),(12,14),(22,2),(24,-14)],chain(0,1,2,3,4,5),(70,346),.9,0),
 # Delphinus
 ([(-22,24),(-4,6),(-2,-12),(16,-20),(18,0)],chain(0,1,2,3,4,1),(176,338),.85,0),
 # Southern Cross
 ([(0,-24),(0,24),(-17,-2),(16,-5)],[(0,1),(2,3)],(438,346),.95,12),
 # Triangulum
 ([(-18,8),(20,12),(2,-18)],chain(0,1,2,0),(322,330),.75,0),
]
path,stars,bounds=(Image.new('L',size) for _ in range(3))
pa,st,bo=(ImageDraw.Draw(m) for m in (path,stars,bounds))
def hull(pts):  # outermost points, in order
    pts=sorted(pts);cross=lambda o,a,b:(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);out_=[]
    for seq in (pts,pts[::-1]):
        h=[]
        for q in seq:
            while len(h)>1 and cross(h[-2],h[-1],q)<=0: h.pop()
            h.append(q)
        out_+=h[:-1]
    return out_
for pts,links,(ox,oy),sc,turn in sky:
    c,sn=math.cos(math.radians(turn)),math.sin(math.radians(turn))
    at_=[(ox+(x*c-y*sn)*sc,oy+(x*sn+y*c)*sc) for x,y in pts]
    for i,j in links: pa.line([tuple(v*K for v in at_[i]),tuple(v*K for v in at_[j])],fill=255,width=round(1.1*K))
    lead=random.randrange(len(at_))  # one bright star in each
    mx=sum(x for x,_ in at_)/len(at_);my=sum(y for _,y in at_)/len(at_)
    edge=hull([(x+(x-mx)/(math.hypot(x-mx,y-my) or 1)*13,y+(y-my)/(math.hypot(x-mx,y-my) or 1)*13) for x,y in at_])
    run=0.0
    for (ax,ay),(bx,by) in zip(edge,edge[1:]+edge[:1]):  # dotted boundary, as on the plates
        L=math.hypot(bx-ax,by-ay)
        while run<L: dot(bo,ax+(bx-ax)*run/L,ay+(by-ay)*run/L,.75,255); run+=4.6
        run-=L
    for k,(x,y) in enumerate(at_):
        r=12 if k==lead else random.uniform(5.5,8.5)
        compass(st,x,y,r);dot(st,x,y,r*.3,255)
        if k==lead: ring(pa,r*.85,.6,(x,y))
paint(b,(196,196,182),both(bounds),.75)
paint(b,BRASS,both(path));paint(b,IVORY,both(stars))
# paper grain, shade at the edges, and a double rule
b=Image.blend(b,ImageChops.overlay(b,Image.merge('RGB',[noise(1)]*3)),.14)
# mounted like the faces: warm paper, a thin bronze rule, and the sky set in as an engraved plate
card=Image.new('RGB',size,CREAM);d=ImageDraw.Draw(card)
box=(30,30,W-30,H-30)
sky_plate=b.crop((14*K,14*K,(W-14)*K,(H-14)*K)).resize(((box[2]-box[0])*K,(box[3]-box[1])*K),Image.LANCZOS)
card.paste(sky_plate,(box[0]*K,box[1]*K))
d.rectangle([v*K for v in box],outline=(60,54,44),width=round(1.5*K))
d.rectangle([(box[0]-5)*K,(box[1]-5)*K,(box[2]+5)*K,(box[3]+5)*K],outline=RULE,width=K)
d.rectangle([10*K,10*K,(W-10)*K,(H-10)*K],outline=RULE,width=2*K)
b=card
b.resize((W,H),Image.LANCZOS).save(out/'back-v5.webp','WEBP',quality=92)
print(len(mine),sum(1 for c in mine if c.get('sideways')),'sideways')

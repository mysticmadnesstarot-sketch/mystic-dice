import json,glob,os
from PIL import Image,ImageDraw
B='/home/claude/mystic-dice/public/cards/decks/'
ds=[]
for d in sorted(glob.glob(B+'*/')):
    try:m=json.load(open(d+'manifest.json'))
    except: continue
    ds.append((os.path.basename(d[:-1]),d+m['back']['image'],m,d))
W=14;c=(170,235);R=-(-len(ds)//W);im=Image.new('RGB',(W*c[0],R*c[1]),(30,22,18));dr=ImageDraw.Draw(im)
for i,(n,p,m,d) in enumerate(ds):
    a=Image.open(p).convert('RGB'); a.thumbnail((158,210)); im.paste(a,(i%W*c[0]+(170-a.width)//2,i//W*c[1]+4)); dr.text((i%W*c[0]+6,i//W*c[1]+218),n,fill=(240,230,210))
im.save('all.png');print(len(ds),im.size)
T='pairraud lenormand-daveluy prophets-sibyls aztec-daysigns tres-riches-heures book-of-wonders ravi-varma tsakli borbonicus dore-bible leiden-aratea bamberg-apocalypse'.split()
im=Image.new('RGB',(12*185,6*0+4*205),(30,22,18))
for x,t in enumerate(T):
    d,m=[(d,m) for n,p,m,d in ds if n==t][0]; q=m['cards']
    for y in range(4):
        a=Image.open(d+q[(y*len(q)//4+2)%len(q)]['image']).convert('RGB'); a.thumbnail((180,200)); im.paste(a,(x*185,y*205))
im.save('cards.png')
for t in T:
    m=[m for n,p,m,d in ds if n==t][0]; print('\n##',t,len(m['cards']),m['subtitle'],m['description'],'\n',' '.join(m['about']['history'])[:900])

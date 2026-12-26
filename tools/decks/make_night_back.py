#!/usr/bin/env python3
"""Reversible Night Parade back, printed like the faces: a two-armed ink whirl with leaves, after Sekien's Kamaitachi whirlwind (card np-12).
Drawn by MMTC; none of his linework is used."""
import math, pathlib, random
from PIL import Image, ImageDraw, ImageChops
W,H,K=1000,1360,3
NIGHT,IV,RED,DIM=(22,30,58),(238,227,201),(196,66,54),(112,122,150)
C=(W*K/2,H*K/2)
def pt(r,t): return (C[0]+K*r*math.cos(t), C[1]+K*r*math.sin(t)*1.18)
def one(d,r0,grow,t0,t1,w,off,wob):
    n=150; L=[]; R=[]
    for i in range(n+1):
        u=i/n; t=t0+(t1-t0)*u
        r=r0+off*(.35+.65*math.sin(math.pi*u))+grow*(t-t0)+wob*math.sin(t*3.1+wob)
        h=w*(math.sin(math.pi*u)**.6)/2
        L.append(pt(r+h,t)); R.append(pt(max(r-h,0),t))
    d.polygon(L+R[::-1],fill=255)
def stroke(d,r0,grow,t0,t1,w):
    if w<8: return one(d,r0,grow,t0,t1,w,0,1.5)
    one(d,r0,grow,t0,t1,w*.62,0,2.2)
    for k in range(22):
        off=random.uniform(-.75,.75)*w
        a=t0+random.uniform(-.15,.9); b=min(t1+.35,a+random.uniform(1.4,4.6))
        one(d,r0+grow*(a-t0),grow,a,b,random.uniform(1.4,w*.2),off,2.2)
def leaf(d,x,y,a,s):
    c,n=math.cos(a),math.sin(a)
    shape=[(math.cos(v)*s, math.sin(v)*s*.36*(1-.3*math.cos(v))) for v in [i*math.pi/12 for i in range(24)]]
    shape[0]=(s*1.35,0)
    d.polygon([(x+K*(px*c-py*n), y+K*(px*n+py*c)) for px,py in shape],fill=255)
    d.line((x-K*s*1.3*c,y-K*s*1.3*n,x,y),fill=255,width=K*2)
random.seed(5)
wind,faint,iv,red=(Image.new('L',(W*K,H*K)) for _ in range(4))
dw,df,di,dr=(ImageDraw.Draw(m) for m in (wind,faint,iv,red))
# one arm; the other is its half turn
for r0,w,a,b in ((30,40,.2,9.0),(96,22,1.4,8.6),(70,5,.3,8.8),(22,6,1.8,6.0),(120,4,2.6,8.4)):
    stroke(dw,r0,54,a,b,w)
for _ in range(26):
    t=random.uniform(.4,9); r=random.uniform(30,100)+54*t*random.uniform(.75,1)
    stroke(df,r,54,t,t+random.uniform(.5,1.5),random.uniform(1.6,3))
for n in range(34):  # sprigs torn up by the wind: a curved stem with leaves along it
    t=1.1+n*7.8/34+random.uniform(-.2,.2); r=58+54*t+random.uniform(-16,26)
    layer=dr if n%7==3 else di
    one(di,r,54,t,t+.3+14/r,2.6,0,1.5)
    for k in range(random.randint(5,9)):
        u=t+k*.045*200/(r+60); x,y=pt(r+54*(u-t)+random.uniform(-13,13),u)
        leaf(layer,x,y,u+math.pi/2+random.choice((-1,1))*random.uniform(.5,1.2),random.uniform(9,16))
both=lambda m: ImageChops.lighter(m,m.rotate(180))
# printed like the faces: black woodblock ink on their cream paper, inside their thin rule
size=(W*K,H*K)
PAPER,INK,WASH,SEAL=(238,229,207),(34,27,20),(128,116,98),(170,58,40)
# carve fine paper lines through the heavy strokes, the way a block cutter builds up tone
carve=Image.new('L',size); cv=ImageDraw.Draw(carve)
for _ in range(430):
    t=random.uniform(0,9); r=random.uniform(10,90)+54*t*random.uniform(.6,1.05)
    one(cv,r,54,t,t+random.uniform(.5,1.8),random.uniform(1.3,2.6),0,2.2)
ink=ImageChops.subtract(both(wind),both(carve))
ink=ImageChops.lighter(ink,both(iv))
hair=Image.new('L',size); hd=ImageDraw.Draw(hair)
for _ in range(34):
    t=random.uniform(.2,9.2); r=random.uniform(8,130)+54*t*random.uniform(.7,1.05)
    one(hd,r,54,t,t+random.uniform(.4,1.6),random.uniform(1.1,2.2),0,1.8)
card=Image.new('RGB',size,PAPER)
def paint(col,m): card.paste(Image.new('RGB',size,col),(0,0),m)
paint(WASH,both(faint)); paint(INK,both(hair)); paint(INK,ink); paint(SEAL,both(red))
ImageDraw.Draw(card).ellipse([C[0]-24*K,C[1]-24*K,C[0]+24*K,C[1]+24*K],fill=SEAL)
box=(36*K,70*K,(W-36)*K,(H-70)*K)
window=Image.new('L',size); ImageDraw.Draw(window).rounded_rectangle(box,radius=30*K,fill=255)
card=Image.composite(card,Image.new('RGB',size,PAPER),window)
d=ImageDraw.Draw(card)
d.rounded_rectangle(box,radius=30*K,outline=INK,width=6*K)
for x,y in ((92,128),(W-92,H-128)):  # the small circle that opens each of Sekien's pages
    d.ellipse([(x-22)*K,(y-22)*K,(x+22)*K,(y+22)*K],fill=PAPER,outline=INK,width=4*K)
grain=Image.frombytes('L',(W,H),bytes(random.getrandbits(8) for _ in range(W*H))).resize(size,Image.BICUBIC)
card=Image.blend(card,ImageChops.overlay(card,Image.merge('RGB',[grain]*3)),.16)
out=pathlib.Path(__file__).resolve().parents[2]/'public/cards/decks/night-parade/back-v6.webp'
card.resize((500,680),Image.LANCZOS).save(out,'WEBP',quality=93)

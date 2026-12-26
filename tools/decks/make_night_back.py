#!/usr/bin/env python3
"""Reversible Night Parade back: a two-armed brush whirl with leaves, after Sekien's Kamaitachi whirlwind (card np-12).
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
for _ in range(70):
    t=random.uniform(.4,9); r=random.uniform(30,110)+54*t*random.uniform(.75,1)
    stroke(df,r,54,t,t+random.uniform(.5,1.7),random.uniform(1.6,3.4))
for _ in range(80):
    t=random.uniform(1.2,8.8); r=60+54*t+random.uniform(-26,34)
    x,y=pt(r,t)
    leaf(dr if random.random()<.24 else di, x, y, t+math.pi/2+random.uniform(-.7,.7), random.uniform(7,19))
both=lambda m: ImageChops.lighter(m,m.rotate(180))
card=Image.new('RGB',(W*K,H*K),NIGHT)
for m,col in ((faint,DIM),(wind,IV),(iv,IV),(red,RED)):
    card.paste(Image.new('RGB',card.size,col),(0,0),both(m))
d=ImageDraw.Draw(card)
d.ellipse([v for v in (C[0]-24*K,C[1]-24*K,C[0]+24*K,C[1]+24*K)],fill=RED)
# Night margin with a rounded window, then the ivory rule following the same curve.
window=Image.new('L',card.size); ImageDraw.Draw(window).rounded_rectangle((34*K,34*K,(W-34)*K-1,(H-34)*K-1),radius=44*K,fill=255)
card=Image.composite(card,Image.new('RGB',card.size,NIGHT),window)
ImageDraw.Draw(card).rounded_rectangle((34*K,34*K,(W-34)*K-1,(H-34)*K-1),radius=44*K,outline=IV,width=7*K)
out=pathlib.Path(__file__).resolve().parents[2]/'public/cards/decks/night-parade/back-v5.webp'
card.resize((500,680),Image.LANCZOS).save(out,'WEBP',quality=93)

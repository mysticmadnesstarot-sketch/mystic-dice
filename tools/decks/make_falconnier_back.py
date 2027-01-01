"""Falconnier back (Matthew chose it 2027-01-01): engraved like the deck's own pictures, a ruled sky with
suns and pyramids, mirrored. Drawn from scratch in code. No third-party or card art."""
import math, numpy as np
from pathlib import Path
from PIL import Image, ImageDraw
W,H,S=1000,1760,2   # drawn double size and shrunk, so lines stay crisp
INK,CREAM,RED,BLUE,OCHRE,NIGHT=(38,28,24),(232,216,180),(150,48,36),(30,44,74),(190,142,62),(24,28,44)
def canvas(col): im=Image.new('RGB',(W*S,H*S),col); return im,ImageDraw.Draw(im)
def poly(d,pts,fill): d.polygon([(x*S,y*S) for x,y in pts],fill=fill)
def circ(d,x,y,r,fill=None,line=None,w=0): d.ellipse(((x-r)*S,(y-r)*S,(x+r)*S,(y+r)*S),fill=fill,outline=line,width=int(w*S))
def rect(d,m,col,w): d.rectangle((m*S,m*S,(W-m)*S,(H-m)*S),outline=col,width=w*S)
def star(d,x,y,n,r1,r2,fill,turn=0):
    poly(d,[(x+(r1 if i%2==0 else r2)*math.sin(math.pi*i/n+turn),y-(r1 if i%2==0 else r2)*math.cos(math.pi*i/n+turn)) for i in range(2*n)],fill)
def petal(d,x,y,a,r0,r1,wid,fill):
    pts=[]
    for side in (1,-1):
        for i in range(21):
            t=i/20 if side==1 else 1-i/20
            r=r0+(r1-r0)*t; o=side*wid*math.sin(math.pi*t)
            pts.append((x+r*math.sin(a)+o*math.cos(a),y-r*math.cos(a)+o*math.sin(a)))
    poly(d,pts,fill)
def wear(im,seed):  # worn woodblock: uneven ink, speckle, soft paper
    rng=np.random.default_rng(seed); a=np.asarray(im.resize((W,H),Image.LANCZOS)).astype(float)
    blot=np.asarray(Image.fromarray(rng.integers(0,255,(44,25)).astype(np.uint8)).resize((W,H),Image.BICUBIC)).astype(float)/255
    fine=np.asarray(Image.fromarray(np.clip(rng.normal(128,60,(H//2,W//2)),0,255).astype(np.uint8)).resize((W,H),Image.BICUBIC)).astype(float)
    a+=(blot[...,None]-.5)*22; a[fine>205]+=(np.array(CREAM)-a[fine>205])*.22; a+=(fine[...,None]-128)*.08
    return Image.fromarray(np.clip(a,0,255).astype(np.uint8))
BLK=(28,22,18)
def line(d,pts,col,w): d.line([(x*S,y*S) for x,y in pts],fill=col,width=int(w*S),joint='curve')
# 3: engraved like the deck itself: ruled sky, sun and pyramids, mirrored
im,d=canvas(CREAM)
for y in range(0,H//2,13): line(d,[(0,y),(W,y)],BLK,3.2)
hz=H/2
circ(d,W/2,380,250,fill=CREAM)
for i in range(48):
    petal(d,W/2,380,i*math.pi/24,150,244 if i%2==0 else 205,9,BLK)
circ(d,W/2,380,128,fill=CREAM,line=BLK,w=10); circ(d,W/2,380,62,fill=BLK)
for cx,h,w,col in ((170,260,250,CREAM),(830,260,250,CREAM),(500,330,330,BLK)):
    poly(d,[(cx-w,hz),(cx,hz-h),(cx+w,hz)],col)
    line(d,[(cx-w,hz),(cx,hz-h),(cx+w,hz)],BLK if col==CREAM else CREAM,8)
    for k in range(1,8):
        yy=hz-h+h*k/8; dx=w*k/8
        line(d,[(cx-dx,yy),(cx+dx,yy)],BLK if col==CREAM else CREAM,2.5)
rect_top=im.crop((0,0,W*S,H*S//2)); im.paste(rect_top.rotate(180),(0,H*S//2)); d=ImageDraw.Draw(im)
d.rectangle((0,(hz-22)*S,W*S,(hz+22)*S),fill=BLK)
for i in range(11): star(d,90+i*82,hz,4,16,4,CREAM)
m=58
mask=Image.new('L',(W*S,H*S),0); ImageDraw.Draw(mask).rounded_rectangle((m*S,m*S,(W-m)*S,(H-m)*S),radius=190*S,fill=255)
out=Image.new('RGB',(W*S,H*S),CREAM); out.paste(im,(0,0),mask); d=ImageDraw.Draw(out)
d.rounded_rectangle((m*S,m*S,(W-m)*S,(H-m)*S),radius=190*S,outline=BLK,width=14*S)
OUT=Path(__file__).resolve().parents[2]/'public/cards/decks/falconnier-1896/back-v2.webp'
# 500x920, the shape of the deck's faces
wear(out,9).resize((500,920),Image.LANCZOS).save(OUT,quality=90,method=6)
print(OUT)

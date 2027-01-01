"""Sola Busca back (Matthew chose it 2027-01-01): an old printer's repeat in red on cream, drawn
from scratch in code. No third-party or card art. The same either way up."""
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
# H: old printer's repeat, red ink on cream: lattice with rosettes
im,d=canvas(CREAM); step=176
for gx in range(-1,8):
    for gy in range(-1,12):
        x,y=W/2+(gx-3)*step,H/2+(gy-5)*step
        for i in range(8): petal(d,x,y,i*math.pi/4,14,66 if i%2==0 else 46,15 if i%2==0 else 9,RED)
        circ(d,x,y,16,fill=INK)
        mx,my=x+step/2,y+step/2
        star(d,mx,my,4,30,8,INK)
        for (ax,ay) in ((x+step,y+step),(x-step,y+step)):
            n=11
            for k in range(1,n):
                t=k/n; px,py=x+(ax-x)*t,y+(ay-y)*t
                if .34<t<.66: continue
                circ(d,px,py,4.5,fill=RED)
rect(d,0,CREAM,46); rect(d,46,RED,14); rect(d,70,RED,3); out=Path(__file__).resolve().parents[2]/'public/cards/decks/sola-busca/back-v10.webp'
wear(im,2).resize((500,880),Image.LANCZOS).save(out,quality=90,method=6)
print(out)

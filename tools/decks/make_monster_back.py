#!/usr/bin/env python3
"""Aldrovandi's Monsters card back (back-v7): the False Spouter from the deck's own card,
set twice, head to tail, with a drawn sea between. Reads the same either way up."""
import glob, math, numpy as np, cv2
from pathlib import Path
from PIL import Image, ImageDraw
ROOT = Path(__file__).resolve().parents[2] / 'public/cards/decks/aldrovandi-monsters'
D = str(ROOT / 'cards') + '/'
W, H = 900, 1200
def src(n): return Image.open(sorted(glob.glob(D+n+'-fill*.webp'))[-1]).convert('L').resize((1200,1600),Image.LANCZOS)
def ink(g): return np.clip((228-np.asarray(g,float))/150,0,1)
def ground(col):
    r=np.random.default_rng(3)
    n=cv2.GaussianBlur(r.standard_normal((H,W)),(0,0),1.1)*7+cv2.GaussianBlur(r.standard_normal((H,W)),(0,0),40)*60
    return Image.fromarray(np.clip(np.array(col)+n[...,None],0,255).astype(np.uint8)).convert('RGBA')
def both(c,layer):  # top half drawing, turned onto the bottom
    c.alpha_composite(layer); c.alpha_composite(layer.rotate(180))
def frame(c,col):
    d=ImageDraw.Draw(c)
    d.rounded_rectangle([30,30,W-31,H-31],34,outline=col,width=7)
    d.rounded_rectangle([50,50,W-51,H-51],22,outline=col,width=2)
def star(d,x,y,r,col,n=8):
    d.polygon([(x+math.cos(i*math.pi/n)*(r if i%2==0 else r*.34),y+math.sin(i*math.pi/n)*(r if i%2==0 else r*.34)) for i in range(2*n)],fill=col)
def medallion(c,col,r=78):
    d=ImageDraw.Draw(c); x,y=W/2,H/2
    d.ellipse([x-r,y-r,x+r,y+r],outline=col,width=4)
    star(d,x,y,r*.68,col)
    for i in range(16): 
        a=i*math.pi/8; star(d,x+math.cos(a)*(r+24),y+math.sin(a)*(r+24),9,col,6)
def fade(im,n=70):
    a=np.array(im).astype(float); a[-n:,:,3]*=np.linspace(1,0,n)[:,None]; return Image.fromarray(a.astype(np.uint8),'RGBA')
def layer(): return Image.new('RGBA',(W,H))
def put(l,im,cx,cy): l.alpha_composite(im,(int(cx-im.width/2),int(cy-im.height/2)))
cream=(241,232,214); gold=(208,162,84); red=(158,58,40)
cream=(241,232,214); paper=(236,226,205); dark=(43,30,22); red=(158,58,40)
def creature(cut_y,size):
    g=src('am-44').crop((0,0,1165,cut_y)); a=ink(g)
    num,lab,st,_=cv2.connectedComponentsWithStats(cv2.dilate((a>0.25).astype(np.uint8),np.ones((11,11),np.uint8)))
    keep=np.isin(lab,[i for i in range(1,num) if st[i,4]>2500]); a=a*keep
    im=Image.fromarray(np.dstack([np.full(a.shape+(3,),dark),a*255]).astype(np.uint8),'RGBA')
    im=im.crop(im.getchannel('A').point(lambda v:255 if v>90 else 0).getbbox())
    s=min(size[0]/im.width,size[1]/im.height)
    return im.resize((int(im.width*s),int(im.height*s)),Image.LANCZOS)
def sea(c,half):  # engraved swells, each one drawn with its own twin turned round
    S=4; m=Image.new('L',(W*S,H*S),0); d=ImageDraw.Draw(m); r=np.random.default_rng(11)
    x0,x1=52,W-52
    for k,dy in enumerate(np.arange(6,half,9)):
        x=x0+(0 if k%2 else r.uniform(0,40))
        while x<x1:
            L=r.uniform(110,290); e=min(x+L,x1)
            if e-x<60: break
            t=np.linspace(0,1,60); xs=x+(e-x)*t
            ys=H/2-dy+np.sin((xs-W/2)/38+k*.55)*6
            wd=np.sin(np.pi*t)**.7*(2.8-1.4*dy/half)+.5
            pts=list(zip(xs*S,(ys-wd/2)*S))+list(zip(xs[::-1]*S,(ys+wd/2)[::-1]*S)); d.polygon(pts,fill=235)
            x=e+r.uniform(8,24)
    m=m.resize((W,H),Image.LANCZOS); a=np.maximum(np.array(m),np.array(m.rotate(180)))
    c.alpha_composite(Image.fromarray(np.dstack([np.full((H,W,3),dark,np.uint8),a]),'RGBA'))
def water(c,half):  # the sea hides whatever stands below its top swell
    xs=np.arange(51,W-50,2); top=H/2-half+6+np.sin((xs-W/2)/38+4*.55)*6
    d=ImageDraw.Draw(c); paper_=c.getpixel((60,H//2))[:3]
    d.polygon(list(zip(xs,top))+list(zip((W-xs),(H-top))),fill=paper_)
    d.line(list(zip(xs,top)),fill=dark,width=4); d.line(list(zip(W-xs,H-top)),fill=dark,width=4)
def badge(c,r=36):
    d=ImageDraw.Draw(c); x,y=W/2,H/2; R=r+48
    d.ellipse([x-R,y-R,x+R,y+R],fill=paper,outline=red,width=7)
    d.ellipse([x-R+11,y-R+11,x+R-11,y+R-11],outline=red,width=2)
    medallion(c,red,r)
HALF=52
c=ground(paper)
im=creature(1300,(800,H//2-62))
l=layer(); l.alpha_composite(im,((W-im.width)//2,62)); both(c,l); water(c,HALF); sea(c,HALF-6); badge(c); frame(c,red)
c.convert('RGB').resize((600, 800), Image.LANCZOS).save(ROOT / 'back-v7.webp', quality=90, method=6)

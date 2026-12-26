#!/usr/bin/env python3
"""Reversible Water Margin back, built from Kuniyoshi's own drawing: the waves of the Guan Sheng print (card sk-04)
in five flat colours, and the peony from the Du Xing print (card sk-38). Needs opencv. Usage: make_kuni_back.py <source dir>."""
import json, pathlib, sys
import cv2, numpy as np
from PIL import Image, ImageFilter, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parents[2]
DECK = ROOT / 'public/cards/decks/kuniyoshi-heroes'
SRC = pathlib.Path(sys.argv[1])

# --- the peony
f={x['title']:x['file'] for x in json.load(open(SRC/'manifest.json'))['items']}
t=next(x['title'] for x in json.load(open(ROOT/'tools/decks/meanings/kuniyoshi-heroes-all.json')) if x['id']=='sk-38')
s=cv2.imread(str(SRC/f[t])); h,w=s.shape[:2];
c=s[0:int(h*.42),int(w*.18):w]; c=cv2.resize(c,None,fx=3,fy=3,interpolation=cv2.INTER_LANCZOS4)

poly=np.array([(508,112),(545,98),(590,70),(640,76),(676,74),(682,45),(716,35),(733,55),(790,42),(803,26),(842,31),(852,60),(886,76),(886,112),(920,100),(938,140),(942,170),(915,180),(908,216),(901,246),(862,246),(856,272),(818,282),(826,296),(802,302),(808,312),(833,327),(826,362),(795,377),(764,362),(757,335),(764,318),(742,324),(702,312),(722,340),(780,384),(735,377),(692,377),(664,362),(645,367),(624,352),(592,384),(574,356),(554,348),(520,376),(516,348),(486,354),(482,310),(424,300),(452,276),(428,250),(470,232),(470,196),(494,214),(512,166),(540,196),(562,178),(576,214),(600,206),(646,212),(646,190),(590,196),(568,188),(590,150),(556,146),(514,138)])
m=np.zeros(c.shape[:2],np.uint8); cv2.fillPoly(m,[poly],255,cv2.LINE_AA)
L,A,B=cv2.split(cv2.cvtColor(cv2.bilateralFilter(c,7,30,5),cv2.COLOR_BGR2LAB).astype(np.int16))
sky=((B<128)&(L>100)&(A>103)&(A<132)).astype(np.uint8)
sky=cv2.morphologyEx(sky,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
m[sky>0]=0
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
n,cc,st,_=cv2.connectedComponentsWithStats((m>127).astype(np.uint8))
m[(cc!=1+np.argmax(st[1:,4]))]=0
# the flower has no real holes: fill any inside the bloom
inv=(m<128).astype(np.uint8); n,cc,st,_=cv2.connectedComponentsWithStats(inv)
for i in range(1,n):
    if st[i,4]<900: m[cc==i]=255
m=cv2.GaussianBlur(m,(3,3),0)
ys,xs=np.nonzero(m)
rgba=np.dstack([c,m])[ys.min():ys.max()+1,xs.min():xs.max()+1]
pale=(A<133)&(L>140)&(B<142)                       # stray sky left between leaf and bloom
m[pale]=0
peony=Image.fromarray(cv2.cvtColor(np.dstack([c,m])[ys.min():ys.max()+1,xs.min():xs.max()+1],cv2.COLOR_BGRA2RGBA),'RGBA')

# --- the water
im=cv2.imread(str(DECK/'cards/sk-04.webp'))[0:170,0:212]
W,H=1000,1474
big=cv2.resize(im,(W,int(170*W/212)),interpolation=cv2.INTER_LANCZOS4)
big=cv2.pyrMeanShiftFiltering(big,12,22); big=cv2.bilateralFilter(big,11,45,9); big=cv2.medianBlur(big,5)
lab=cv2.cvtColor(big,cv2.COLOR_BGR2LAB).reshape(-1,3).astype(np.float32)
cv2.setRNGSeed(3)
_,lbl,cen=cv2.kmeans(lab,5,None,(cv2.TERM_CRITERIA_EPS+cv2.TERM_CRITERIA_MAX_ITER,40,.3),5,cv2.KMEANS_PP_CENTERS)
order=np.argsort(cen[:,0]); rank=np.argsort(order)          # dark -> light
lv=rank[lbl.ravel()].reshape(big.shape[:2]).astype(np.float32)
th=lv.shape[0]
full=np.zeros((H,W),np.float32); full[:th]=lv
bot=np.zeros((H,W),np.float32); bot[H-th:]=lv[::-1,::-1]
yy,xx=np.mgrid[0:H,0:W]
seam=H/2-(xx-W/2)*0.30+22*np.sin((xx-W/2)/85)
use=np.where(yy<H-th,False,np.where(yy>=th,True,yy>seam))
lv=cv2.medianBlur(np.where(use,bot,full).astype(np.uint8),9)
lv=np.array([0,1,2,3,4],np.uint8)[lv]
k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7))
foam=(lv==4).astype(np.uint8)
lv[(cv2.dilate(foam,k)>foam)]=0
# ink, deep water, streak, water, foam
pal=np.array([(11,28,56),(24,68,112),(34,92,134),(84,140,170),(243,232,203)],np.uint8)
card=Image.fromarray(pal[lv]).convert('RGBA')
p=peony
pw=640; p=p.resize((pw,round(p.height*pw/p.width)),Image.LANCZOS)
al=np.array(p.getchannel('A'))
al=cv2.copyMakeBorder(al,40,40,40,40,cv2.BORDER_CONSTANT)
e=lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
al=cv2.morphologyEx((al>110).astype(np.uint8)*255,cv2.MORPH_OPEN,e(9))       # drop slivers
al=cv2.morphologyEx(al,cv2.MORPH_CLOSE,e(21))                                # close notches
al=((cv2.GaussianBlur(al,(0,0),5)>128)*255).astype(np.uint8)                 # round the corners
n,cc,st,_=cv2.connectedComponentsWithStats((al<128).astype(np.uint8))
for i in range(1,n):
    if st[i,4]<2500: al[cc==i]=255                                           # no pinholes
al=cv2.GaussianBlur(al,(0,0),.8)
q=Image.new('RGBA',(al.shape[1],al.shape[0]),(24,68,112,255)); q.alpha_composite(p,(40,40))
# where the smoothed edge runs past the cut, carry the print's own colour outward
rgb=np.array(q.convert('RGB')); have=np.array(Image.new('L',q.size,0))
raw=np.zeros(q.size[::-1],np.uint8); raw[40:40+p.height,40:40+p.width]=np.array(p.getchannel('A'))
rgb=cv2.inpaint(rgb,((al>0)&(raw<200)).astype(np.uint8),4,cv2.INPAINT_TELEA)
p=Image.fromarray(np.dstack([rgb,al]),'RGBA')

def rimmed(img):
    pad=Image.new('RGBA',(img.width+60,img.height+60)); pad.alpha_composite(img,(30,30))
    a=pad.getchannel('A')
    out=Image.new('RGBA',pad.size)
    for size,col in ((11,(11,28,56)),):
        g=a.filter(ImageFilter.MaxFilter(size)).filter(ImageFilter.GaussianBlur(1))
        lay=Image.new('RGBA',pad.size,col+(0,)); lay.putalpha(g); out.alpha_composite(lay)
    out.alpha_composite(pad)
    return out
r=rimmed(p)
flowers=Image.new('RGBA',(W,H))
flowers.alpha_composite(r,(W//2-r.width//2+70,H//2-r.height+112))
card.alpha_composite(flowers); card.alpha_composite(flowers.rotate(180))
d=ImageDraw.Draw(card)
d.rectangle((0,0,W-1,H-1),outline=(11,28,56),width=40); d.rectangle((40,40,W-41,H-41),outline=(243,232,203),width=8)
card.convert('RGB').resize((500,737),Image.LANCZOS).save(DECK/'back-v4.webp','WEBP',quality=90)

#!/usr/bin/env python3
"""Sola Busca back (v12): the top half of the deck's Two of Coins turned onto the bottom half, keeping the
card's own border and sky. A modern MMTC arrangement of the public-domain engraving, not a historical
back. Matthew's pick, 2027-01-01."""
from pathlib import Path
import numpy as np, sys, cv2
from PIL import Image, ImageDraw
DECK=Path(__file__).resolve().parents[2]/'public/cards/decks/sola-busca'
scan=np.array(Image.open(DECK/'cards/pentacles-02-two.webp').convert('RGB'))
# The scan sits a little crooked (top and bottom about 1.2 degrees, sides 0.3): set the frame square first.
M=np.float64([[1,.0046,-.0046*370],[-.0202,1,.0202*200]])
im=cv2.warpAffine(scan,M,(scan.shape[1],scan.shape[0]),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE).astype(float)
H,W=im.shape[:2]; C,SH=378,0
a=im.copy(); x0,x1=36,366
a[24:C+20,x0+SH:x1]=im[24:C+20,x0:x1-SH]
a[24:C+20,x0:x0+SH]=im[24:C+20,x0:x0+SH][:,::-1]
r=a[::-1,::-1]   # turned half way round
off=2*C-H        # row C of the turned card lands on row C
r=np.roll(r,off,axis=0)
F=9
top=np.zeros((H,W),np.float32); top[:C]=1
cv2.fillPoly(top,[np.array([(146,C-4),(254,C-4),(252,405),(236,428),(190,442),(160,434),(146,405)])],1.0)
top=cv2.GaussianBlur(top,(0,0),3)[...,None]
a[C:450,130:280]=im[C:450,130:280]
out=a*top+r*(1-top)
wx=np.clip((np.arange(W)-(W/2-45))/90,0,1)[None,:,None]; fr=im*(1-wx)+im[::-1,::-1]*wx      # the card's own border, unbroken, the same either way up
m=np.zeros((H,W)); m[27:H-27,34:W-34]=1
m=cv2.GaussianBlur(m,(0,0),1.0)[...,None]
out=out*m+fr*(1-m)
out=Image.fromarray(np.clip(out,0,255).astype(np.uint8)).resize((500,920),Image.LANCZOS)
a8=np.array(out); spot=np.zeros(a8.shape[:2],np.uint8)
cv2.ellipse(spot,(325,480),(15,12),0,0,360,255,-1); cv2.rectangle(spot,(310,488),(318,508),255,-1)
red=(a8[...,0].astype(int)-a8[...,1]>30)&(a8[...,0].astype(int)-a8[...,2]>15); spot[red]=0   # keep the ribbon
out=Image.fromarray(cv2.inpaint(a8,spot,4,cv2.INPAINT_TELEA))
out.save(DECK/'back-v12.webp',quality=90,method=6)
print(DECK/'back-v12.webp')

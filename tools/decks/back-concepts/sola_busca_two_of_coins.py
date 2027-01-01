import numpy as np, sys, cv2
from PIL import Image, ImageDraw
im=np.array(Image.open('/home/claude/mystic-dice/public/cards/decks/sola-busca/cards/pentacles-02-two.webp').convert('RGB')).astype(float)
H,W=im.shape[:2]; C=int(sys.argv[1]); SH=int(sys.argv[2])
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
Image.fromarray(out.astype(np.uint8)).save('/tmp/sb/I_raw.png')
Image.fromarray(out.astype(np.uint8)).resize((800,1480),Image.LANCZOS).save('/tmp/sb/I_big.png')

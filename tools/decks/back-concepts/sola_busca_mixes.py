import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFilter
D='/home/claude/mystic-dice/public/cards/decks/sola-busca/cards/'
W,H,S=1000,1840,2.35
def load(n): return np.array(Image.open(D+n+'.webp').convert('RGB'))
def cut(n, poly, sure=()):
    im=load(n); h,w=im.shape[:2]
    mask=np.zeros((h,w),np.uint8)
    cv2.fillPoly(mask,[np.array(poly)],int(cv2.GC_PR_FGD))
    lab=cv2.cvtColor(im,cv2.COLOR_RGB2LAB).astype(float)
    hsv=cv2.cvtColor(im,cv2.COLOR_RGB2HSV)
    pale=(lab[...,0]>195)&(hsv[...,1]<75)          # paper
    sky=(hsv[...,0]>90)&(hsv[...,0]<130)&(lab[...,0]>125)
    mask[(mask==cv2.GC_PR_FGD)&(pale|sky)]=cv2.GC_PR_BGD
    for p in sure: cv2.fillPoly(mask,[np.array(p)],int(cv2.GC_FGD))
    cv2.grabCut(cv2.cvtColor(im,cv2.COLOR_RGB2BGR),mask,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK)
    a=np.where((mask==cv2.GC_FGD)|(mask==cv2.GC_PR_FGD),255,0).astype(np.uint8)
    a=cv2.medianBlur(a,3)
    out=Image.fromarray(np.dstack([im,a]))
    return out
def circle(n,cx,cy,r):
    im=Image.open(D+n+'.webp').convert('RGBA'); k=4
    m=Image.new('L',(im.width*k,im.height*k),0); ImageDraw.Draw(m).ellipse([(cx-r)*k,(cy-r)*k,(cx+r)*k,(cy+r)*k],fill=255)
    im.putalpha(m.resize(im.size,Image.LANCZOS)); return im.crop((cx-r,cy-r,cx+r,cy+r))
def up(im,s=S):
    r=im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS)
    rgb=r.convert('RGB').filter(ImageFilter.UnsharpMask(1.6,90,2)); rgb.putalpha(r.getchannel('A')); return rgb
def ground(c):
    rng=np.random.default_rng(7)
    n=cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),1.1)*11
    m=cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),40)*190
    a=np.clip(np.array(c,np.float32)+(n+m)[...,None],0,255).astype(np.uint8)
    return Image.fromarray(a).convert('RGBA')
CREAM=(233,220,192)
def frame(im):
    d=ImageDraw.Draw(im)
    d.rectangle([0,0,W-1,H-1],outline=CREAM,width=34)
    d.rectangle([34,34,W-35,H-35],outline=(40,26,20),width=9)
    d.rectangle([60,60,W-61,H-61],outline=CREAM,width=4)
    return im.convert('RGB')
def mirror(layer):  # the same either way up
    out=Image.new('RGBA',(W,H)); out.alpha_composite(layer.rotate(180)); out.alpha_composite(layer); return out
def glow(base,layer):
    sh=Image.new('RGBA',(W,H),(10,6,8,0)); sh.putalpha(layer.getchannel('A').filter(ImageFilter.GaussianBlur(14)).point(lambda v:v*6//10))
    base.alpha_composite(sh,(0,10)); base.alpha_composite(layer); return base

def disc(size):
    d=circle('pentacles-03-three',*DISC)
    return up(d,size/d.width)
def boss(layer,size):
    d=disc(size); layer.alpha_composite(d,(W//2-d.width//2,H//2-d.height//2)); return layer
DISC=(201,101,52)
def trace(n,polys,strip=None,rim=0):
    im=load(n); h,w=im.shape[:2]
    out=np.zeros((h,w),np.uint8); cv2.fillPoly(out,[np.array(p) for p in polys],255)
    k=np.ones((9,9),np.uint8)
    m=np.full((h,w),cv2.GC_BGD,np.uint8)
    m[cv2.dilate(out,k)>0]=cv2.GC_PR_BGD; m[out>0]=cv2.GC_PR_FGD; m[cv2.erode(out,k)>0]=cv2.GC_FGD
    cv2.grabCut(cv2.cvtColor(im,cv2.COLOR_RGB2BGR),m,None,np.zeros((1,65)),np.zeros((1,65)),5,cv2.GC_INIT_WITH_MASK)
    a=np.where((m==cv2.GC_FGD)|(m==cv2.GC_PR_FGD),255,0).astype(np.uint8)
    lab=cv2.cvtColor(im,cv2.COLOR_RGB2LAB).astype(float); hsv=cv2.cvtColor(im,cv2.COLOR_RGB2HSV)
    paper=((lab[...,0]>190)&(hsv[...,1]<80))|((hsv[...,0]>90)&(hsv[...,0]<130)&(lab[...,0]>130))
    if strip: a[strip[0]:strip[1]][paper[strip[0]:strip[1]]]=0
    if rim:
        for _ in range(rim):
            edge=(a>0)&(cv2.erode(a,np.ones((3,3),np.uint8))==0); a[edge&paper]=0
    k_,lb,st,_=cv2.connectedComponentsWithStats((a>0).astype(np.uint8),8)
    a[np.isin(lb,[i for i in range(1,k_) if st[i,cv2.CC_STAT_AREA]<120])]=0
    a=cv2.GaussianBlur(cv2.medianBlur(a,3),(0,0),0.8)
    return Image.fromarray(np.dstack([im,a]))
def pair(piece,cx,top,bottom,s):   # the row "top" meets the middle; the same either way up
    p=up(piece.crop((0,top,400,bottom)),s)
    l=Image.new('RGBA',(W,H)); l.alpha_composite(p,(W//2-round(cx*s),H//2)); return mirror(l)
def put(layer,im,x,y): layer.alpha_composite(im,(x-im.width//2,y-im.height//2))


from PIL import ImageFont
def inked(layer):
    a=np.array(layer.getchannel('A'))
    o=cv2.GaussianBlur(cv2.dilate(a,np.ones((11,11),np.uint8)),(0,0),1.2)
    b=Image.new('RGBA',(W,H),(38,24,18,0)); b.putalpha(Image.fromarray(o)); b.alpha_composite(layer); return b
def corners(l):
    for x in (170,W-170):
        for y in (170,H-170): put(l,disc(170),x,y)

# G: A's portraits with D's rosettes
l=Image.new('RGBA',(W,H))
med=up(circle('pentacles-02-two',190,226,143),2.15); t=Image.new('RGBA',(W,H))
t.alpha_composite(med,(W//2-med.width//2,H//2-med.height-6)); l.alpha_composite(mirror(t))
put(l,disc(220),W//2,H//2); corners(l)
for x in (150,W-150): put(l,disc(130),x,H//2)
G=frame(glow(ground((38,45,84)),l))

# H: the laurel alone, closed around a rosette
leaf=trace('wands-08-eight',[[(100,345),(110,322),(135,340),(170,360),(215,368),(262,360),(298,338),(314,320),(322,345),(314,372),(292,390),(258,403),(215,409),(170,405),(132,393),(106,376)]],strip=(300,420),rim=6)
p=up(leaf.crop((80,306,340,418)),3.05)
t=Image.new('RGBA',(W,H)); t.alpha_composite(p,(W//2-round((213-80)*3.05),H//2+150))
l=inked(mirror(t))
put(l,disc(430),W//2,H//2); corners(l)
for y in (360,H-360): put(l,disc(240),W//2,y)
Hh=frame(glow(ground((22,66,74)),l))

sheet=Image.new('RGB',(1075,1040),(22,22,28)); d=ImageDraw.Draw(sheet)
ft=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',36)
for i,(k,img) in enumerate((('G',G),('H',Hh))):
    img.save(f'/tmp/sb/{k}.png'); sheet.paste(img.resize((500,920),Image.LANCZOS),(25+i*525,30)); d.text((260+i*525,968),k,fill='white',font=ft)
sheet.save('/tmp/sb/sola_busca_backs_gh.png')

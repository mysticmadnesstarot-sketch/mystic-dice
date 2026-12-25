import math, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
D='/home/claude/mystic-dice/public/cards/decks/'
S=2048; rng=np.random.RandomState(5)
def cut(path, box, thr=20, keep=.02):
    """lift a painting off its page: page colour joined to the edge goes, and so do the gaps between leaves"""
    a=np.array(Image.open(D+path).convert('RGB').crop(box))
    a=cv2.resize(a,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC)
    lab=cv2.cvtColor(a,cv2.COLOR_RGB2LAB).astype(np.float32)
    edge=np.concatenate([lab[:6].reshape(-1,3),lab[-6:].reshape(-1,3),lab[:,:6].reshape(-1,3),lab[:,-6:].reshape(-1,3)])
    paper=np.median(edge,axis=0)
    # the page's tone drifts, so estimate it locally from the page-like pixels
    near=(np.linalg.norm(lab-paper,axis=2)<thr*1.3).astype(np.float32)
    bg=cv2.GaussianBlur(lab*near[...,None],(0,0),40)/(cv2.GaussianBlur(near,(0,0),40)[...,None]+1e-4)
    d=np.linalg.norm((lab-bg)*np.array([.8,1.3,1.3]),axis=2)
    fg=(d>thr).astype(np.uint8)
    fg=cv2.morphologyEx(fg,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    n,l,st,_=cv2.connectedComponentsWithStats(fg,8)
    big=max(st[1:,4]); fg=np.isin(l,[i for i in range(1,n) if st[i,4]>big*keep]).astype(np.uint8)
    # fill pinholes, leave real gaps
    n,l,st,_=cv2.connectedComponentsWithStats(1-fg,4)
    for i in range(1,n):
        if st[i,4]<260: fg[l==i]=1
    al=cv2.GaussianBlur(cv2.erode(fg,np.ones((3,3),np.uint8)).astype(np.float32)*255,(0,0),1.1)
    im=Image.fromarray(a); im.putalpha(Image.fromarray(al.astype(np.uint8)))
    return im.crop(im.getbbox())
def tone(im, sat=.82, mul=(.93,.88,.80)):
    a=np.array(im).astype(np.float32); rgb=a[...,:3]; g=rgb@np.array([.3,.59,.11],np.float32)
    rgb=(g[...,None]+(rgb-g[...,None])*sat)*np.array(mul,np.float32)
    a[...,:3]=np.clip(rgb,0,255); return Image.fromarray(a.astype(np.uint8),'RGBA')
def fit(im,h): return im.resize((round(im.width*h/im.height),h),Image.LANCZOS)

tex=np.zeros((600,600),np.float32)
for sc,amp in ((6,.5),(14,.3),(40,.2),(120,.12)):
    tex+=cv2.resize(rng.rand(sc,sc).astype(np.float32),(600,600),interpolation=cv2.INTER_CUBIC)*amp
tex=(tex-tex.min())/(tex.max()-tex.min())
def moon(x,y,r,phase):
    n=int(r*2)+4; g=(np.arange(n)-n/2+.5)/r; X,Y=np.meshgrid(g,g); R=np.hypot(X,Y); Z=np.sqrt(np.clip(1-R*R,0,1))
    a=phase*2*math.pi; light=X*math.sin(a)-Z*math.cos(a)
    lit=np.clip(light*5+.5,0,1)
    t=cv2.resize(tex,(n,n),interpolation=cv2.INTER_AREA)
    col=np.array((228,206,160),np.float32)*(.62+.5*t)[...,None]*(.72+.28*Z)[...,None]
    dark=np.array((46,42,40),np.float32)*(.8+.4*t)[...,None]
    rgb=dark+(col-dark)*lit[...,None]
    al=np.clip((1-R)*r,0,1)*255
    im=Image.fromarray(np.dstack([np.clip(rgb,0,255),al]).astype(np.uint8),'RGBA')
    canvas.alpha_composite(im,(int(x-n/2),int(y-n/2)))

C=S/2
def bloom(path, box, heads, thr=14):
    """white flowers are nearly the colour of the page: seed the flower heads and let GrabCut find their edge"""
    full=np.array(Image.open(D+path).convert('RGB').crop(box)); a=cv2.resize(full,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC)
    base=cut(path,box,thr=thr,keep=.02)   # leaves and stems
    lab=cv2.cvtColor(a,cv2.COLOR_RGB2LAB).astype(np.float32); paper=np.median(np.concatenate([lab[:8].reshape(-1,3),lab[:,:8].reshape(-1,3)]),axis=0)
    d=np.linalg.norm(lab-paper,axis=2)
    m=np.full(a.shape[:2],cv2.GC_PR_BGD,np.uint8); m[d<4]=cv2.GC_BGD; m[d>thr]=cv2.GC_PR_FGD
    for x,y,r in heads:
        c=(int((x-box[0])*2),int((y-box[1])*2))
        cv2.circle(m,c,int(r*2),cv2.GC_PR_FGD,-1); cv2.circle(m,c,int(r*1.3),cv2.GC_FGD,-1)
    bg,fg=np.zeros((1,65)),np.zeros((1,65)); cv2.grabCut(a,m,None,bg,fg,5,cv2.GC_INIT_WITH_MASK)
    out=((m==cv2.GC_FGD)|(m==cv2.GC_PR_FGD)).astype(np.uint8)
    n,l,st,_=cv2.connectedComponentsWithStats(out,8); big=max(st[1:,4]); out=np.isin(l,[i for i in range(1,n) if st[i,4]>big*.02]).astype(np.uint8)
    al=cv2.GaussianBlur(cv2.erode(out,np.ones((3,3),np.uint8)).astype(np.float32)*255,(0,0),1.1)
    im=Image.fromarray(a); im.putalpha(Image.fromarray(al.astype(np.uint8))); return im.crop(im.getbbox())
def cloth(col, lift=(10,11,14)):
    g=np.zeros((S,S,3),np.float32); g[:]=col
    yy,xx=np.mgrid[0:S,0:S]; rr=np.hypot(xx-C,yy-C)/C
    g+=np.clip(1-rr,0,1)[...,None]*np.array(lift,np.float32)
    w=(np.sin(xx*1.7)*np.sin(yy*.21)+np.sin(yy*1.7)*np.sin(xx*.21))*1.8+cv2.GaussianBlur(rng.normal(0,6,(S,S)).astype(np.float32),(0,0),.8)
    mo=cv2.resize(rng.normal(0,1,(40,40)).astype(np.float32),(S,S),interpolation=cv2.INTER_CUBIC)*2.2
    global canvas
    canvas=Image.fromarray(np.clip(g+(w+mo)[...,None],0,255).astype(np.uint8)).convert('RGBA'); return canvas
class Lines:
    K=2
    def __init__(s): s.L=Image.new('RGBA',(S*2,S*2),(0,0,0,0)); s.d=ImageDraw.Draw(s.L)
    def ring(s,x,y,r,w,c): s.d.ellipse([(x-r)*2,(y-r)*2,(x+r)*2,(y+r)*2],outline=c,width=max(1,round(w*2)))
    def arc(s,x,y,r,a0,a1,w,c): s.d.arc([(x-r)*2,(y-r)*2,(x+r)*2,(y+r)*2],a0,a1,fill=c,width=max(1,round(w*2)))
    def dot(s,x,y,r,c): s.d.ellipse([(x-r)*2,(y-r)*2,(x+r)*2,(y+r)*2],fill=c)
    def line(s,pts,w,c): s.d.line([(x*2,y*2) for x,y in pts],fill=c,width=max(1,round(w*2)),joint='curve')
    def poly(s,pts,c): s.d.polygon([(x*2,y*2) for x,y in pts],fill=c)
    def rect(s,m,w,c): s.d.rectangle([m*2,m*2,(S-m)*2,(S-m)*2],outline=c,width=max(1,round(w*2)))
    def star(s,x,y,r,c,n=4,waist=.18):
        s.poly([(x+math.cos(a)*(r if i%2==0 else r*waist),y+math.sin(a)*(r if i%2==0 else r*waist)) for i,a in enumerate(-math.pi/2+j*math.pi/n for j in range(2*n))],c)
    def crescent(s,x,y,r,ang,c,thick=.55):
        ca,sa=math.cos(ang),math.sin(ang); t=np.linspace(-math.pi/2,math.pi/2,60)
        P=[(math.cos(u)*r,math.sin(u)*r) for u in t]+[(math.cos(u)*r*(1-thick),math.sin(u)*r) for u in t[::-1]]
        s.poly([(x+px*ca-py*sa,y+px*sa+py*ca) for px,py in P],c)
    def done(s,canvas,shadow=0):
        im=s.L.resize((S,S),Image.LANCZOS)
        if shadow:
            sh=Image.new('RGBA',(S,S),(0,0,0,0)); sh.putalpha(im.getchannel('A').point(lambda v:v*.6)); sh=sh.filter(ImageFilter.GaussianBlur(shadow))
            canvas.alpha_composite(sh,(0,shadow))
        canvas.alpha_composite(im)
def place(canvas,im,x,y,h=None,ang=0,flip=False,shadow=14):
    if flip: im=im.transpose(Image.FLIP_LEFT_RIGHT)
    if h: im=fit(im,h)
    if ang: im=im.rotate(ang,Image.BICUBIC,expand=True)
    big=Image.new('RGBA',(im.width+120,im.height+120),(0,0,0,0)); big.paste(im,(60,60))
    ox,oy=int(x-big.width/2),int(y-big.height/2)
    layer=Image.new('RGBA',(S,S),(0,0,0,0))
    if shadow:
        sh=Image.new('RGBA',big.size,(0,0,0,0)); sh.putalpha(big.getchannel('A').point(lambda v:v*.55)); sh=sh.filter(ImageFilter.GaussianBlur(shadow))
        layer.paste(sh,(ox,oy+shadow),sh)
    tmp=Image.new('RGBA',(S,S),(0,0,0,0)); tmp.paste(big,(ox,oy),big); layer.alpha_composite(tmp); canvas.alpha_composite(layer)
def mirror4(B,flipy=True):
    out=Image.new('RGBA',(S,S),(0,0,0,0))
    for fx in (False,True):
        for fy in (False,True):
            im=B
            if fx: im=im.transpose(Image.FLIP_LEFT_RIGHT)
            if fy: im=im.transpose(Image.FLIP_TOP_BOTTOM)
            out.alpha_composite(im,(S//2 if fx else 0,S//2 if fy else 0))
    return out
def save(canvas,name): canvas.convert('RGB').resize((1400,1400),Image.LANCZOS).save('/tmp/br/proto/%s.png'%name); print(name)

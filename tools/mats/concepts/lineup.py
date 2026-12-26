"""The altar mats as cloth (all but Four Elements, which elements.py draws). The pictures in tools/mats/prints are
printed on the cloth: three deep mats are quilted whole, the others pieced, each with its own block and border.
Run: python3 tools/mats/concepts/lineup.py  ->  tools/mats/art/<name>.svg, then tools/mats/make_mats.py <name ...>"""
import io, base64, pathlib
import numpy as np, cv2
from PIL import Image
HERE=pathlib.Path(__file__).resolve().parents[1]; PRINTS=HERE/'prints'

# ---- whole-cloth quilting (astrology, sky, water)
S=1200; rng=np.random.default_rng(3)
def noise(sx,sy):
    a=cv2.GaussianBlur(rng.normal(0,1,(S,S)).astype(np.float32),(0,0),sigmaX=sx,sigmaY=sy); return a/a.std()
weave=1+noise(5,.6)*.032+noise(.6,5)*.032+noise(18,18)*.02
yy,xx=np.mgrid[0:S,0:S].astype(np.float32)
P=118.0
u=(xx%P)/P; v=(yy%P)/P   # seams run with the mat's edges, so they read as diamonds on the table
# padded diamonds: each swells a little between its seams
h=(np.sin(np.pi*u)*np.sin(np.pi*v))**.45*9
h=cv2.GaussianBlur(h.astype(np.float32),(0,0),2.5)
gy,gx=np.gradient(h)
puff=np.clip(1+(gx+gy)*.42,.80,1.16)
seam=np.zeros((S,S),np.float32)
for t,along in ((xx%P,yy),(yy%P,xx)):
    seam=np.maximum(seam,((np.minimum(t,P-t)<1.6)&((along%17)<11)).astype(np.float32))
seam=cv2.GaussianBlur(seam,(0,0),.7)
def dashes(m,path,dash=13,gap=9,w=3):
    p=np.asarray(path,np.float32); d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]
    for s in np.arange(0,d[-1]-dash,dash+gap):
        t=np.linspace(s,s+dash,4); cv2.polylines(m,[np.c_[np.interp(t,d,p[:,0]),np.interp(t,d,p[:,1])].astype(np.int32)],False,255,w,cv2.LINE_AA)
def sq(i): return [(i,i),(S-i,i),(S-i,S-i),(i,S-i),(i,i)]
def quilted(n):
    a=np.asarray(Image.open(PRINTS/f'{n}.webp').convert('RGBA')).astype(np.float32); rgb,al=a[...,:3],a[...,3]
    out=rgb*puff[...,None]*weave[...,None]
    lum=rgb@np.array([.3,.59,.11],np.float32)
    thread=np.where(lum[...,None]>130,out*.55,out+(235-out)*.42)
    out=out*(1-seam[...,None]*.75)+thread*seam[...,None]*.75
    # bound edge
    edge=((xx<34)|(yy<34)|(xx>S-35)|(yy>S-35))
    bind=np.median(rgb[6:60,100:-100].reshape(-1,3),axis=0)*.5
    out=np.where(edge[...,None],bind*weave[...,None],out)
    lip=np.exp(-((np.minimum(np.minimum(xx,yy),np.minimum(S-1-xx,S-1-yy))-37)/4)**2)
    out*=(1-lip*.35)[...,None]
    st=np.zeros((S,S),np.uint8); dashes(st,sq(17)); dashes(st,sq(48))
    k=(st.astype(np.float32)/255*.9)[...,None]; out=out*(1-k)+(bind+(235-bind)*.6)*k
    return Image.fromarray(np.dstack([np.clip(out,0,255),al]).astype(np.uint8),'RGBA').convert('RGB')

# ---- pieced mats
S=1200; B=118; SASH=16; I=S-2*(B+SASH)
yy,xx=np.mgrid[0:S,0:S].astype(np.float32)
INK={ # shadow, middle, light
 'astrology':((34,78,132),(72,146,186),(250,244,228)), 'circle':((84,62,140),(196,104,140),(252,238,220)),
 'crow':((18,18,20),(62,62,66),(250,249,245)), 'deep':((24,92,116),(120,188,184),(250,246,228)),
 'palm':((22,104,112),(92,172,160),(252,240,214)), 'sky':((30,42,96),(78,98,168),(255,248,228)),
 'sunmoon':((178,58,84),(240,170,56),(255,244,214)), 'water':((48,74,160),(108,142,220),(250,248,240))}
def clean(n,a):
    a=cv2.bilateralFilter(a.astype(np.uint8),9,40,5)
    lab=cv2.cvtColor(a,cv2.COLOR_RGB2LAB); L=lab[...,0].astype(np.float32)/255
    lo,hi=np.percentile(L,(3,97)); t=np.clip((L-lo)/(hi-lo),0,1)**(.64 if n=='sky' else .82)
    d,m,l=[np.array(c,np.float32) for c in INK[n]]
    k=t[...,None]; base=np.where(k<.5,d+(m-d)*(k*2),m+(l-m)*(k*2-1))
    hsv=cv2.cvtColor(a,cv2.COLOR_RGB2HSV).astype(np.float32); h,sat,val=hsv[...,0],hsv[...,1],hsv[...,2]
    # keep the warm accents (orange, gold, red creatures and suns), but make them bright
    warm=np.clip((sat-110)/60,0,1)*np.clip((val-105)/60,0,1)*((h<32)|(h>172))
    if n=='crow': warm*=0
    if n in ('palm','circle'): warm*=((h>=14)&(h<32))
    warm=cv2.GaussianBlur(warm.astype(np.float32),(0,0),1)[...,None]
    acc=hsv.copy(); acc[...,1]=np.clip(sat*1.05,0,235); acc[...,2]=np.clip(val*1.25+25,0,250)
    acc=cv2.cvtColor(acc.astype(np.uint8),cv2.COLOR_HSV2RGB).astype(np.float32)
    out=base*(1-warm)+acc*warm
    if n=='sunmoon':
        d2,m2,l2=[np.array(c,np.float32) for c in ((44,60,128),(96,122,190),(250,240,214))]
        night=np.where(k<.5,d2+(m2-d2)*(k*2),m2+(l2-m2)*(k*2-1))*(1-warm)+acc*warm
        ay,ax=np.mgrid[0:a.shape[0],0:a.shape[1]]; w=np.clip((ax+ay-a.shape[0]+8)/16,0,1)[...,None]
        out=out*(1-w)+night*w
    return out
def heavy_lids(art):
    """the crows looked too intense: lower a lid over the upper half of each eye"""
    out=art.astype(np.uint8).copy()
    for (cx,cy),(ux,uy) in (((704,309),(-.62,-.78)),((310,701),(-.55,-.83))):
        big=cv2.resize(out[cy-32:cy+32,cx-32:cx+32],(256,256),interpolation=cv2.INTER_CUBIC)
        yy_,xx_=np.mgrid[0:256,0:256].astype(np.float32); dx_,dy_=xx_/4-32,yy_/4-32
        h=dx_*ux+dy_*uy; r_=np.hypot(dx_,dy_)
        big[(r_<21)&(h>0)]=(48,12,22)
        for m,w in (((np.abs(h)<2.6)&(r_<23),1),((np.abs(r_-21)<1.7)&(h>0),1),((np.abs(h-8)<1.2)&(np.abs(dx_*-uy+dy_*ux)<13),1)):
            big[m]=(240,216,208)
        out[cy-32:cy+32,cx-32:cx+32]=cv2.resize(big,(64,64),interpolation=cv2.INTER_AREA)
    return out.astype(np.float32)

def make(n):
    rng=np.random.default_rng(sum(map(ord,n)))
    def noise(sx,sy):
        a=cv2.GaussianBlur(rng.normal(0,1,(S,S)).astype(np.float32),(0,0),sigmaX=sx,sigmaY=sy); return a/a.std()
    art=np.asarray(Image.open(PRINTS/f'{n}.webp').convert('RGB')).astype(np.float32)
    if n=='crow': art=heavy_lids(art)
    art=clean(n,art)
    if n=='crow':
        g=art@np.array([.3,.59,.11],np.float32); g=np.clip((g-128)*1.25+124,16,250); art=np.dstack([g,g,g]).astype(np.float32)
    dark,mid,light=[np.array(c,np.float32) for c in INK[n]]; mid2=np.array((236,176,84),np.float32)
    # each cloth has its own block, prints and piecing
    cream=np.array((252,244,226),np.float32); gold=np.array((238,172,62),np.float32)
    if n=='crow': cream=np.array((250,249,245),np.float32); gold=np.array((250,249,245),np.float32)
    def plain(base): return np.ones((S,S,3),np.float32)*np.array(base,np.float32)
    def prn(kind,base,ink,step=30):
        m=np.zeros((S,S),np.uint8)
        if kind=='stripe': m[((xx+yy)%step)<step*.3]=255
        if kind=='pin': m[(xx%step)<3]=255
        if kind=='check': m[((xx//(step//2))+(yy//(step//2)))%2==0]=110
        for j,y in enumerate(range(0,S+step,step)):
            for x in range(step//2 if j%2 else 0,S+step,step):
                if kind=='dot': cv2.circle(m,(x,y),4,255,-1,cv2.LINE_AA)
                if kind=='ring': cv2.circle(m,(x,y),7,255,2,cv2.LINE_AA)
                if kind=='star': cv2.drawMarker(m,(x,y),255,cv2.MARKER_STAR,13,2,cv2.LINE_AA)
                if kind=='cross': cv2.drawMarker(m,(x,y),255,cv2.MARKER_CROSS,11,2,cv2.LINE_AA)
                if kind=='wave': cv2.ellipse(m,(x,y),(step//2,step//3),0,200,340,255,2,cv2.LINE_AA)
        k=(m.astype(np.float32)/255)[...,None]
        return plain(base)*(1-k)+np.array(ink,np.float32)*k
    lab=np.zeros((S,S),np.int32); out=np.zeros((S,S,3),np.float32); nxt=[1]
    def piece(mask,src,tone=1.0):
        lab[mask]=nxt[0]; out[mask]=src[mask]*tone; nxt[0]+=1
    W,SASH={'astrology':(84,10),'circle':(40,0),'crow':(92,12),'deep':(94,10),'palm':(40,0),'sky':(40,0),'sunmoon':(80,8),'water':(94,0)}[n]
    o=W+SASH; I=S-2*o
    pic=np.zeros((S,S,3),np.float32); pic[o:o+I,o:o+I]=cv2.resize(art,(I,I),interpolation=cv2.INTER_AREA)
    inside=(xx>=o)&(xx<o+I)&(yy>=o)&(yy<o+I)
    dx,dy=xx-600,yy-600; r=np.hypot(dx,dy); ang=np.arctan2(dy,dx)%(2*np.pi)
    def cut_pic(labels):
        for i,v in enumerate(np.unique(labels[inside])): piece(inside&(labels==v),pic,1.025 if i%2 else .975)
    q=lambda off,num:(((ang+off)%(2*np.pi))//(2*np.pi/num)).astype(int)
    if n=='astrology': cut_pic(np.where(r<360,0,1+q(0,4)))
    if n=='circle': cut_pic(np.where(r<330,0,1+q(np.pi/8,8)))
    if n=='crow': cut_pic(np.where(r<350,0,1+q(np.pi/4,4)))
    if n=='deep': cut_pic(((yy+46*np.sin(xx/120))//300).astype(int))
    if n=='palm': cut_pic(np.zeros_like(lab))
    if n=='sky': cut_pic(np.where(r<230,0,np.where(r<I*.47,1+q(0,6),10+q(0,4))))
    if n=='sunmoon':
        sun=np.hypot(xx-(o+I*.27),yy-(o+I*.27))<I*.23; moon=np.hypot(xx-(o+I*.73),yy-(o+I*.73))<I*.23
        cut_pic(np.where(sun,3,np.where(moon,4,(xx+yy>S).astype(int))))
    if n=='water': cut_pic(np.where(r<I*.33,0,1))
    sides=[(xx,yy),(yy,S-1-xx),(S-1-xx,S-1-yy),(S-1-yy,xx)]
    if SASH:
        col={'astrology':gold,'crow':cream,'deep':cream,'palm':gold,'sunmoon':cream}[n]
        for u,v in sides: piece((v>=W)&(v<o)&(u>=v)&(u<S-v),plain(col))
    span=S-2*W
    for k,(u,v) in enumerate(sides):
        band=(v<W)&(u>=W)&(u<S-W)
        if n=='astrology':
            piece(band,prn('star',dark,cream,44))
        if n=='circle' and W>40:   # log cabin strips
            for j,f in enumerate((prn('dot',dark,gold,26),plain(cream),prn('stripe',mid,cream,18))):
                piece((v>=j*32)&(v<(j+1)*32)&(u>=v)&(u<S-v),f)
        if n=='crow':     # flying geese
            c=11; w=span/c
            fa,fb=prn('cross',(34,34,38),(150,150,152),24),prn('pin',(46,46,50),(128,128,132),12)
            for i in range(c):
                seg=band&(u>=W+i*w)&(u<W+(i+1)*w); t=u-(W+i*w)
                goose=np.abs(v-W/2)<=(w-t)*(W/2)/w
                piece(seg&goose,fa if i%2 else fb); piece(seg&~goose&(v<W/2),plain(dark)); piece(seg&~goose&(v>=W/2),plain(dark),.85)
        if n=='deep':     # two rolling waves
            y1=W*.36+15*np.sin((u-W)/span*np.pi*12); y2=W*.70+15*np.sin((u-W)/span*np.pi*12+1.1)
            piece(band&(v<y1),prn('wave',dark,light,34)); piece(band&(v>=y1)&(v<y2),plain(cream)); piece(band&(v>=y2),prn('dot',mid,light,22))
        if n=='palm' and W>40:     # squares set on point
            c=10; w=span/c
            for i in range(c):
                cu=W+(i+.5)*w; d=np.abs(u-cu)/(w/2)+np.abs(v-W/2)/(W/2)
                piece(band&(d<=1),prn('ring',gold,cream,22) if i%2 else prn('check',cream,mid,20))
            piece(band&(lab==0)&(v<W/2),prn('pin',dark,mid,14)); piece(band&(lab==0),prn('pin',dark,mid,14))
        if W==40: piece((v<W)&(u>=v)&(u<S-v),prn('dot',mid,cream,34))
        if n=='sunmoon':  # sawtooth: warm on the sun's sides, night on the moon's
            c=14; w=span/c; warm=k in (0,3)
            tooth_f=plain((178,58,84) if warm else (44,60,128))
            back=prn('dot',(248,190,70),cream,22) if warm else prn('star',(96,122,190),cream,30)
            for i in range(c):
                seg=band&(u>=W+i*w)&(u<W+(i+1)*w); tooth=np.abs(u-(W+(i+.5)*w))<=(v/W)*w/2
                piece(seg&tooth,tooth_f); piece(seg&~tooth&(u<W+(i+.5)*w),back); piece(seg&~tooth&(u>=W+(i+.5)*w),back)
        if n=='water':    # clamshells
            rad=span/16
            piece(band,prn('wave',dark,mid,30))
            for row,(off,f) in enumerate(((0,plain(cream)),(1,prn('ring',mid,cream,20)))):
                cnt=8 if row==0 else 7
                for i in range(cnt):
                    cu=W+(2*i+1+off)*rad; d=np.hypot(u-cu,v-(W*.28 if row==0 else W*.98))
                    if row==0: piece(band&(d<rad*.98)&(v>=W*.28),f)
                    else: piece(band&(d<rad*.9)&(v<W*.98)&(v>W*.3),f)
    for k,(cx,cy) in enumerate(((W/2,W/2),(S-W/2,W/2),(S-W/2,S-W/2),(W/2,S-W/2))):
        ax,ay=xx-cx,yy-cy; box=(np.abs(ax)<=W/2)&(np.abs(ay)<=W/2)
        if n=='astrology':   # eight-point star block
            piece(box,plain(cream))
            a8=np.arctan2(ay,ax); rr=np.hypot(ax,ay); rad=W*(.23+.23*np.abs(np.cos(a8*4))**3)
            piece(box&(rr<rad),plain(gold)); piece(box&(rr<W*.13),plain(mid))
        if n in ('crow','deep','sunmoon'):
            col={'crow':dark,'deep':dark,'palm':dark,'sunmoon':gold,'water':dark}[n]
            piece(box,plain(col))
            if n=='crow': piece(box&(np.abs(ax)+np.abs(ay)<W*.34),plain(gold))
            if n=='deep': piece(box&(np.hypot(ax,ay)<W*.32),prn('wave',cream,mid,24))
            if n=='palm': piece(box&(((ax/(W*.4))**2+(ay/(W*.22))**2)<1),plain(cream)); piece(box&(np.hypot(ax,ay)<W*.13),plain(dark))
            if n=='sunmoon': piece(box&(np.hypot(ax,ay)<W*.3),plain(cream))
            if n=='water':
                for j in range(6): piece(box&(((ax-np.cos(j*np.pi/3)*W*.2)**2+(ay-np.sin(j*np.pi/3)*W*.2)**2)<(W*.16)**2),plain(cream))
                piece(box&(np.hypot(ax,ay)<W*.11),plain(gold))
    # sew: every piece swells between its seams and is topstitched just inside them
    puff=np.ones((S,S),np.float32); st=np.zeros((S,S),np.uint8)
    for i in range(1,nxt[0]):
        m=(lab==i).astype(np.uint8)
        if not m.any(): continue
        x,y,w,h=cv2.boundingRect(m); sl=(slice(max(y-12,0),min(y+h+12,S)),slice(max(x-12,0),min(x+w+12,S)))
        mm=m[sl]
        dist=cv2.distanceTransform(mm,cv2.DIST_L2,5)
        hgt=cv2.GaussianBlur(np.sqrt(np.clip(dist/16,0,1)).astype(np.float32),(0,0),2.2)*10
        gy,gx=np.gradient(hgt); light_=np.clip(1+(gx+gy)*.13,.86,1.10)*(1-.14*np.exp(-(dist/3.0)**2))
        puff[sl]=np.where(mm>0,light_,puff[sl])
        er=cv2.erode(np.pad(mm,2),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(19,19)))[2:-2,2:-2]
        cs,_=cv2.findContours(er,cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE)
        for c in cs:
            p=c[:,0,:].astype(np.float32)+(sl[1].start,sl[0].start); p=np.vstack([p,p[:1]])
            d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]
            for s0 in np.arange(0,d[-1]-11,19):
                t=np.linspace(s0,s0+11,4); cv2.polylines(st,[np.c_[np.interp(t,d,p[:,0]),np.interp(t,d,p[:,1])].astype(np.int32)],False,255,2,cv2.LINE_AA)
    if n=='palm':   # a pinch of quilting on the cloth around the hands, seams running with the mat's edges
        lum0=out@np.array([.3,.59,.11],np.float32)
        solid=cv2.morphologyEx((lum0>128).astype(np.uint8),cv2.MORPH_OPEN,np.ones((11,11),np.uint8))
        solid=cv2.dilate(solid,np.ones((17,17),np.uint8))
        clear=cv2.GaussianBlur(((1-solid)*((xx>o+14)&(xx<o+I-14)&(yy>o+14)&(yy<o+I-14))).astype(np.float32),(0,0),2)
        P=104.0
        hq=(np.abs(np.sin(np.pi*xx/P))*np.abs(np.sin(np.pi*yy/P)))**.45*7
        hq=cv2.GaussianBlur(hq.astype(np.float32),(0,0),2.5); qy,qx=np.gradient(hq)
        puff*=1+(np.clip(1+(qx+qy)*.26,.89,1.09)-1)*clear
        q=np.zeros((S,S),np.float32)
        for t,along in ((xx%P,yy),(yy%P,xx)): q=np.maximum(q,((np.minimum(t,P-t)<1.3)&((along%17)<10)).astype(np.float32))
        k_=(cv2.GaussianBlur(q,(0,0),.6)*clear*.34)[...,None]; out=out*(1-k_)+np.array(light,np.float32)*k_
    out*=puff[...,None]
    out*=(1+noise(5,.6)*.014+noise(.6,5)*.014)[...,None]
    lum=out@np.array([.3,.59,.11],np.float32)
    thread=np.where(lum[...,None]>150,out*.62,out+(250-out)*.75)
    k=(st.astype(np.float32)/255*.85)[...,None]; out=out*(1-k)+thread*k
    return Image.fromarray(np.clip(out,0,255).astype(np.uint8))

for n in ('astrology','sky','water','sunmoon','crow','deep','palm','circle'):
    im=quilted(n) if n in ('astrology','sky','water') else make(n)
    b=io.BytesIO(); im.save(b,'JPEG',quality=90)
    (HERE/'art'/f'{n}.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 2048 2048"><image width="2048" height="2048" href="data:image/jpeg;base64,%s"/></svg>'%base64.b64encode(b.getvalue()).decode())
    print(n)

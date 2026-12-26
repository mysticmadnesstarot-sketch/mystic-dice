"""Beach Sunrise altar mat: pieced cloth. Sky, water and sand are separate small-print fabrics sewn along curved seams.
Run: python3 tools/mats/concepts/sunrise.py -> tools/mats/art/sunrise.svg, then tools/mats/make_mats.py sunrise"""
import io, base64, pathlib
import numpy as np, cv2
from PIL import Image
HERE=pathlib.Path(__file__).resolve().parents[1]
S=1600; U=2048/S; rng=np.random.default_rng(12)
fy,fx=(np.mgrid[0:S,0:S].astype(np.float32)+.5)*U-1024
r2=np.float32(np.sqrt(.5)); X=(fx-fy)*r2; Y=(fx+fy)*r2      # upright coordinates, as the mat is seen on the table
def C(h): return np.array([int(h[i:i+2],16) for i in (0,2,4)],np.float32)
def noise(a,b):
    n=cv2.GaussianBlur(rng.normal(0,1,(S,S)).astype(np.float32),(0,0),sigmaX=a,sigmaY=b); return n/n.std()
mottle=noise(22,22)
def fabric(kind,base,ink,step=30,ang=0.0):
    c,s=np.cos(ang),np.sin(ang); u=X*c+Y*s; v=Y*c-X*s
    row=np.floor(v/step); a=(u+(row%2)*step/2)%step-step/2; b=v%step-step/2; rr=np.hypot(a,b)
    if kind=='dot': m=np.clip(step*.13-rr,0,1)
    elif kind=='ring': m=np.clip(2.2-np.abs(rr-step*.24),0,1)
    elif kind=='sprig': m=np.clip(step*.2*(.45+.55*np.abs(np.cos(np.arctan2(b,a)*2)))-rr,0,1)
    elif kind=='pin': m=np.clip(2.0-np.abs((u%step)-step/2),0,1)
    elif kind=='ripple': m=np.clip(2.2-np.abs(((v+step*.2*np.sin(u*2*np.pi/(step*2.2)))%step)-step/2),0,1)
    elif kind=='speck':
        g=rng.random((S//4,S//4)).astype(np.float32); m=(cv2.resize(g,(S,S),interpolation=cv2.INTER_LINEAR)>.8).astype(np.float32)
    k=m[...,None]*.8
    return (C(base)*(1-k)+C(ink)*k)*(1+mottle*.018)[...,None]
lab=np.zeros((S,S),np.int32); img=np.zeros((S,S,3),np.float32); nxt=[1]
def piece(mask,fab):
    lab[mask]=nxt[0]; img[mask]=fab[mask]*rng.uniform(.975,1.025); nxt[0]+=1
H=-90.0
hz=H+9*np.sin(X/260)                       # the horizon is a soft seam, not a ruled line
sky=Y<hz; sx,sy=X,Y-H; rad=np.hypot(sx,sy); ang=np.arctan2(sy,sx)
ang=np.where(sy>=0,np.where(sx>0,-1e-3,1e-3-np.pi),ang)     # the dips in the horizon join the lowest wedges
# sky: rays pieced in three rings, dusk blue at the top warming to peach at the water
tones=[(('ripple','ffe2a6','fff3cf'),('dot','ffd39a','fff0cc')),
       (('sprig','f6b4a6','fcd9c4'),('dot','efa3a8','f9cdbf')),
       (('sprig','9d97c9','c3b4da'),('dot','8189c2','aeb0da'))]
rings=((300,640),(640,960),(960,2600)); n=14
wedge=(((ang+np.pi)/(np.pi/n))).astype(int)
for (r0,r1),(fa,fb) in zip(rings,tones):
    A=fabric(*fa,step=34); B=fabric(*fb,step=28)
    for i in range(n): piece(sky&(rad>=r0)&(rad<r1)&(wedge==i),A if i%2 else B)
piece(sky&(rad<300),fabric('ripple','ffc95a','ffe08a',26))
piece(sky&(rad<215),fabric('sprig','ffdc6e','fff0ae',30))
piece(sky&(rad<120),fabric('dot','fff0b4','ffffff',26))
# water: rolling bands, deep at the horizon and clear at the shore
def wave(base,amp,per,ph): return base+amp*np.sin(X/per+ph)+amp*.35*np.sin(X/(per*.47)+ph*2.3)
tops=[hz,wave(40,20,170,.4),wave(170,28,190,2.2),wave(300,32,160,4.1),wave(440,34,140,.9)]
water=[('ripple','22708f','4f9db2',26),('pin','2b8ca0','57b0ba',18),('ripple','3aa6ad','80cbc4',32),('dot','6cc3bb','c4ece0',30)]
for i,(k,b,c,st_) in enumerate(water): piece((Y>=tops[i])&(Y<tops[i+1]),fabric(k,b,c,st_))
# the sun's path: short gold patches laid on the water
def capsule(cx,cy,hw,hh): return np.hypot(np.maximum(np.abs(X-cx)-hw,0),Y-cy)-hh
gold=fabric('ripple','ffd878','fff0b8',16)
for cx,cy,hw in ((0,-34,210),(24,30,150),(-18,98,118),(30,170,90),(-20,250,62),(12,335,40)): piece(capsule(cx,cy,hw,17)<0,gold)
# foam, wet sand, dry sand
foam=wave(505,34,128,1.5); wet=wave(575,30,150,2.6); dry2=wave(800,44,230,.2); dry3=wave(1040,40,200,3.0)
piece((Y>=tops[4])&(Y<foam),fabric('ring','f3fbf4','b9e2d8',24))
piece((Y>=foam)&(Y<wet),fabric('pin','d3ae80','e6c99d',14,.5))
piece((Y>=wet)&(Y<dry2),fabric('speck','f3d6a6','dcb47e'))
piece((Y>=dry2)&(Y<dry3),fabric('sprig','f7e0b4','e3bd86',36))
piece(Y>=dry3,fabric('ripple','edcc99','f8e4bd',30))
# sew: each piece swells between its seams and is topstitched just inside them
puff=np.ones((S,S),np.float32); st=np.zeros((S,S),np.uint8)
def dashes(p,w=2,dash=13,gap=10):
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]
    for s0 in np.arange(0,d[-1]-dash,dash+gap):
        t=np.linspace(s0,s0+dash,4); cv2.polylines(st,[np.c_[np.interp(t,d,p[:,0]),np.interp(t,d,p[:,1])].astype(np.int32)],False,255,w,cv2.LINE_AA)
for i in range(1,nxt[0]):
    m=(lab==i).astype(np.uint8)
    if not m.any(): continue
    x,y,w,h=cv2.boundingRect(m); sl=(slice(max(y-14,0),min(y+h+14,S)),slice(max(x-14,0),min(x+w+14,S)))
    mm=m[sl]; dist=cv2.distanceTransform(mm,cv2.DIST_L2,5)
    hgt=cv2.GaussianBlur(np.sqrt(np.clip(dist/20,0,1)).astype(np.float32),(0,0),3)*12
    gy,gx=np.gradient(hgt); light=np.clip(1+(gx+gy)*.13,.87,1.09)*(1-.13*np.exp(-(dist/3.5)**2))
    puff[sl]=np.where(mm>0,light,puff[sl])
    er=cv2.erode(np.pad(mm,2),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(19,19)))[2:-2,2:-2]
    cs,_=cv2.findContours(er,cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE)
    for c in cs:
        p=c[:,0,:].astype(np.float32)+(sl[1].start,sl[0].start); dashes(np.vstack([p,p[:1]]))
img*=puff[...,None]
img*=(1+noise(6,.7)*.017+noise(.7,6)*.017)[...,None]
lum=img@np.array([.3,.59,.11],np.float32)
thread=np.where(lum[...,None]>170,img*.74,img+(250-img)*.6)
k=(st.astype(np.float32)/255*.8)[...,None]; img=img*(1-k)+thread*k
# bound edge, straight along the cloth's own sides
side=1024-np.maximum(np.abs(fx),np.abs(fy))
bind=fabric('dot','1f5f72','4d8c97',26,np.pi/4)
img=np.where((side<62)[...,None],bind,img)
img*=(1-.3*np.exp(-((side-66)/5.0)**2))[...,None]
st[:]=0
for d in (22,44):
    a,b=d/U,S-d/U; P=np.array([(a,a),(b,a),(b,b),(a,b),(a,a)],np.float32)
    for p0,p1 in zip(P,P[1:]): dashes(np.linspace(p0,p1,200))
k=(st.astype(np.float32)/255*.85)[...,None]; img=img*(1-k)+C('ffedc8')*k
b=io.BytesIO(); Image.fromarray(np.clip(img,0,255).astype(np.uint8)).save(b,'JPEG',quality=92)
(HERE/'art'/'sunrise.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 2048 2048"><image width="2048" height="2048" href="data:image/jpeg;base64,%s"/></svg>'%base64.b64encode(b.getvalue()).decode())

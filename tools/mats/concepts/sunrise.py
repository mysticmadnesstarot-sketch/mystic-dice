"""Beach Sunrise altar mat: flat printed cloth with running-stitch quilting and a bound edge. The middle is left calm for cards.
Run: python3 tools/mats/concepts/sunrise.py -> tools/mats/art/sunrise.svg, then tools/mats/make_mats.py sunrise"""
import io, base64, pathlib
import numpy as np, cv2
from PIL import Image
HERE=pathlib.Path(__file__).resolve().parents[1]
S=2400; D=1448.15; U=2048/S; rng=np.random.default_rng(12)
fy,fx=(np.mgrid[0:S,0:S].astype(np.float32)+.5)*U-1024
r2=np.float32(np.sqrt(.5))
X=(fx-fy)*r2; Y=(fx+fy)*r2           # upright coordinates, as the mat is seen on the table
def C(h): return np.array([int(h[i:i+2],16) for i in (0,2,4)],np.float32)
def ramp(t,stops):
    pos=[p for p,_ in stops]; cols=np.array([C(c) for _,c in stops])
    return np.dstack([np.interp(t,pos,cols[:,i]) for i in range(3)]).astype(np.float32)
def put(mask,col,a=1.0):
    k=(mask.astype(np.float32)*a)[...,None]; np.copyto(img,img*(1-k)+C(col)*k)
def cover(d): return np.clip(.5-d/U,0,1)   # antialiased inside of a signed distance
H=-120.0                                 # horizon
sx,sy=X,Y-H; rad=np.hypot(sx,sy); ang=np.arctan2(sy,sx)
# sky
img=ramp(Y,[(-1448,'3f5fa8'),(-950,'6f86c4'),(-620,'b79fc9'),(-420,'f2a9a4'),(-260,'fbc79a'),(H,'ffe3a0')])
ray=((ang+np.pi)/(np.pi/22))%2
put(cover((np.abs(ray-1)-.5)*rad*(np.pi/22))*np.clip((rad-330)/80,0,1)*np.clip((1250-rad)/600,0,1),'fff0c4',.34)
for r,w,a in ((350,16,.9),(400,7,.7),(445,4,.5)): put(cover(np.abs(rad-r)-w/2),'fff4cf',a)
put(cover(rad-300),'ffd45c'); put(cover(rad-232),'ffe58a'); put(cover(rad-160),'fff3c0')
# long flat clouds
def capsule(cx,cy,hw,hh): return np.hypot(np.maximum(np.abs(X-cx)-hw,0),Y-cy)-hh
for cx,cy,hw,col in ((-590,-430,170,'ffd9c4'),(-470,-396,120,'ffd9c4'),(610,-500,190,'f9c6c0'),(500,-464,110,'f9c6c0'),(-300,-800,150,'d9c2df'),(330,-840,110,'d9c2df')):
    put(cover(capsule(cx,cy,hw,19)),col)
def stroke(pts,w,col,a=1.0):
    p=((np.asarray(pts,np.float32))@np.array([[r2,-r2],[r2,r2]],np.float32)+1024)/U
    m=np.zeros((S,S),np.uint8); cv2.polylines(m,[p.astype(np.int32)],False,255,max(1,int(w/U)),cv2.LINE_AA); put(m/255,col,a)
for x,y,s in ((-400,-640,1.0),(-310,-690,.7),(430,-660,.8)):
    t=np.linspace(0,1,20)
    for side in (-1,1): stroke(np.c_[x+side*t*62*s,y-np.sin(t*np.pi*.8)*30*s],9*s,'3f4f86')
# sea
sea=cover(H-Y)
water=ramp(Y,[(H,'2f8fa8'),(120,'2aa3ae'),(380,'58c2bd'),(520,'9bdccc')])
np.copyto(img,img*(1-sea[...,None])+water*sea[...,None])
put(cover(np.abs(Y-H)-4),'fff4cf')
for i,y in enumerate(np.arange(H+34,430,44)):
    half=250*(1-(y-H)/900)+rng.uniform(-40,40)      # the sun's path on the water
    off=rng.uniform(-40,40); put(cover(capsule(off,y,max(20,half*.8),7)),'ffe58a',.95)
    for _ in range(5):
        cx=rng.choice([-1,1])*rng.uniform(half+70,D-(y-H)-150)
        put(cover(capsule(cx,y+rng.uniform(-10,10),rng.uniform(22,80),4.5)),'c9f0e4',.8)
# tide: foam scallops, wet sand, dry sand
def edge(base,amp,per,ph): return base+amp*np.sin(X/per+ph)+amp*.45*np.sin(X/(per*.43)+ph*2.1)
for base,col,ph in ((455,'f4fbf2',0.6),(492,'d8b98e',1.0),(560,'f6dfb4',1.5)):
    put(cover(edge(base,26,125,ph)-Y),col)
put(cover(np.abs(Y-edge(420,22,140,2.6))-5),'e9fbf3',.85)
grain=rng.random((S,S))
put((grain>.988)*cover(edge(600,26,125,1.5)-Y),'d7ac72',.55)
def polygon(pts,col):
    p=((np.asarray(pts,np.float32))@np.array([[r2,-r2],[r2,r2]],np.float32)+1024)/U
    m=np.zeros((S,S),np.uint8); cv2.fillPoly(m,[p.astype(np.int32)],255,cv2.LINE_AA); put(m/255,col)
def starfish(cx,cy,r,rot):
    a=np.arange(10)*np.pi/5+rot; rr=np.where(np.arange(10)%2==0,r,r*.42); P=np.c_[cx+rr*np.cos(a),cy+rr*np.sin(a)]
    polygon(P,'f08a7e'); stroke(np.vstack([P,P[:1]]),7,'b8545a')
    for k in range(5):
        for f in (.2,.42,.64): t=rot+k*2*np.pi/5; stroke([(cx+r*f*np.cos(t),cy+r*f*np.sin(t)),(cx+r*(f+.02)*np.cos(t),cy+r*(f+.02)*np.sin(t))],12,'ffe0d4')
def shell(cx,cy,r,col):
    t=np.linspace(np.pi*1.12,np.pi*1.88,40); rr=r*(1+.05*np.abs(np.sin(np.linspace(0,7*np.pi,40))))
    P=np.vstack([(cx,cy),np.c_[cx+rr*np.cos(t),cy+rr*np.sin(t)],(cx,cy)])
    polygon(P,col); stroke(P,7,'a9745c')
    for k in np.linspace(.12,.88,6): q=np.pi*(1.12+.76*k); stroke([(cx,cy),(cx+r*.9*np.cos(q),cy+r*.9*np.sin(q))],4,'a9745c',.7)
    polygon([(cx-r*.22,cy-4),(cx+r*.22,cy-4),(cx+r*.12,cy+r*.14),(cx-r*.12,cy+r*.14)],col)
starfish(-290,840,108,-1.3); shell(285,900,130,'ffd9c9'); shell(110,1090,66,'fff3e0'); starfish(470,720,48,-.4)
# quilting: a running stitch that follows the rays and the tide
st=np.zeros((S,S),np.uint8)
def dashes(pts,w=5,dash=22,gap=17):
    p=((np.asarray(pts,np.float32))@np.array([[r2,-r2],[r2,r2]],np.float32)+1024)/U
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]
    for s0 in np.arange(0,d[-1]-dash/U,(dash+gap)/U):
        t=np.linspace(s0,s0+dash/U,4); cv2.polylines(st,[np.c_[np.interp(t,d,p[:,0]),np.interp(t,d,p[:,1])].astype(np.int32)],False,255,int(w/U),cv2.LINE_AA)
for r in (520,720,920,1120):
    a=np.linspace(np.pi*1.0,np.pi*2.0,400); dashes(np.c_[r*np.cos(a),H+r*np.sin(a)])
x=np.linspace(-1448,1448,600)
for base,ph in ((60,.3),(250,1.9),(690,.9),(850,2.4),(1010,.2),(1180,1.4)): dashes(np.c_[x,base+18*np.sin(x/125+ph)])
put(st/255,'fffaf0',.5)
# soft puff between the stitches and a woven grain
h=cv2.GaussianBlur((255-st).astype(np.float32)/255,(0,0),5)*7
gy,gx=np.gradient(h); img*=np.clip(1+(gx+gy)*.16,.9,1.08)[...,None]
def noise(a,b):
    n=cv2.GaussianBlur(rng.normal(0,1,(S,S)).astype(np.float32),(0,0),sigmaX=a,sigmaY=b); return n/n.std()
img*=(1+noise(9,1)*.016+noise(1,9)*.016)[...,None]
# bound edge, straight along the cloth's own sides
side=1024-np.maximum(np.abs(fx),np.abs(fy))
put(side<62,'23707f'); put(cover(np.abs(side-64)-3),'ffe9b0')
st[:]=0
for d in (24,88):
    q=1024-d; P=np.array([(-q,-q),(q,-q),(q,q),(-q,q),(-q,-q)],np.float32)
    dashes(P@np.array([[r2,r2],[-r2,r2]],np.float32),4,17,13)     # dashes() rotates back into file space
put(st/255,'fff4d8',.85)
out=Image.fromarray(np.clip(img,0,255).astype(np.uint8)).resize((1600,1600),Image.LANCZOS)
b=io.BytesIO(); out.save(b,'JPEG',quality=92)
(HERE/'art'/'sunrise.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 2048 2048"><image width="2048" height="2048" href="data:image/jpeg;base64,%s"/></svg>'%base64.b64encode(b.getvalue()).decode())

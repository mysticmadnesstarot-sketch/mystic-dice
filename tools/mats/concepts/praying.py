# Praying hands: palm to palm with tasselled prayer beads (no cross: non-denominational), in a halo of light. Takes the palm-reading mat's place.
# Run: python3 praying.py -> /tmp/br/mats2/praying.svg; rasterised to 1200px it is tools/mats/prints/palm.webp
from lib import *
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter
BG='#16424a'; CR='#ecdcb9'; K='#10262c'; GO='#d8a548'
c=Cloth('praying',BG)
def mask_of(P):
    im=Image.new('L',(N,N)); ImageDraw.Draw(im).polygon([((x+D+ST)/ST,(y+D+ST)/ST) for x,y in P],fill=255); return np.array(im)>0
# one half drawn, the other mirrored: clean bold line art, a little hatching
def tf(P,s=1): return (np.asarray(P,float)*[s,1]-[0,-10])*1.12+[0,-95]
def line(P,w,s,taper=(0,0),col=K,n=10): c.add(ribbon(tf(smooth(P,n),s),w,taper),col)
# each hand steps out in three rounded fingertips; the seams below start exactly in the two notches
HAND=[(0,-612),(14,-640),(36,-648),(56,-632),(66,-600),(70,-552),(70,-552),(84,-562),(100,-546),(108,-515),(111,-452),(111,-452),
      (126,-460),(141,-440),(147,-405),(151,-330),(158,-230),
      (178,-120),(210,-10),(228,90),(256,180),(318,258),(430,322),(640,440),(980,660),(760,1010),(470,720),(300,566),(196,488),(104,436),(48,420),(0,416)]
ra=np.hypot(GX,GY+250)
hands=np.zeros((N,N),bool)
for s in (1,-1): hands|=mask_of(tf(HAND,s))
clear=(distance_transform_edt(~hands)*ST>40)&(GY<330)
tone=np.where(dia(150)&clear&(ra>200),.16+.34*ss(850,260,ra),0)
c.add(engrave(spokes(0,-250,180,900,96),tone*(np.clip(ra/420,.35,1.5)),16,lo=.04),GO)
for r,w in ((900,12),(940,4)):
    a=np.linspace(0,2*math.pi,700); P=np.c_[r*np.cos(a),-60+r*np.sin(a)]
    keep=(np.abs(P[:,0])+np.abs(P[:,1])<D-190)
    idx=np.flatnonzero(np.diff(np.r_[0,keep.astype(int),0]))
    for i,j in zip(idx[::2],idx[1::2]):
        if j-i>3: c.add(ribbon(P[i:j],w),GO)
for i in range(24):
    a=i*math.pi/12; x,y=760*math.cos(a),-250+760*math.sin(a)
    if y<300 and abs(x)+abs(y)<D-240 and abs(x)>200: c.add(star(x,y,30 if i%2==0 else 18,8 if i%2==0 else 4,.34),CR)
# hands
for s in (1,-1):
    P=smooth(tf(HAND,s),6); c.add(poly(P),CR)   # open curve, so the two halves meet flat in the middle
    m=mask_of(P); d=distance_transform_edt(m)*ST
    for th in (16,32,52):   # soft shadow just inside the edge
        c.add(contour(gaussian_filter((m&(d<th)).astype(float),1.5),.5,fill=True),K+'" fill-opacity=".09',True)
    c.add(ribbon(P,14),K)
    # two finger seams, each running down from its notch
    line([(70,-556),(68,-500),(72,-420),(80,-330),(92,-250)],10,s,(0,.45))
    line([(111,-456),(111,-390),(117,-300),(128,-210),(144,-130)],10,s,(0,.45))
    # one thumb on each hand, closing back to the middle at its base
    line([(2,-286),(16,-322),(40,-326),(60,-300),(68,-236),(76,-140),(96,-30),(122,50),(140,120),(120,190),(70,244),(4,262)],13,s,(0,.08))
c.add(ribbon(tf([(0,-618),(0,414)]),12),K)
# prayer beads wrapped round the hands, with a tassel hanging between the wrists
def beads(P,step=44,r=17):
    Q=smooth(P,30); d=np.r_[0,np.cumsum(np.hypot(*np.diff(Q,axis=0).T))]
    c.add(ribbon(tf(Q),6),K)
    for t in np.arange(step/2,d[-1],step):
        x,y=tf([(np.interp(t,d,Q[:,0]),np.interp(t,d,Q[:,1]))])[0]
        c.add(dot(x,y,r+7),K); c.add(dot(x,y,r),GO); c.add(dot(x-5,y-5,r*.28),CR)
beads([(-196,-58),(-120,70),(0,140),(120,70),(196,-58)])
beads([(-214,10),(-150,170),(0,262),(150,170),(214,10)])
beads([(0,278),(0,430)])
# a tassel, so the beads could belong to any tradition
x,y=tf([(0,456)])[0]; c.add(dot(x,y,40),K); c.add(dot(x,y,32),GO); c.add(dot(x-9,y-9,9),CR)
# skirt first, then the tied neck and the rounded head over it
skirt=tf(np.vstack([smooth([(-20,532),(-34,600),(-50,690),(-58,770)],8),smooth([(-58,770),(-30,782),(0,786),(30,782),(58,770)],8),
                    smooth([(58,770),(50,690),(34,600),(20,532)],8)]))
c.add(poly(skirt),GO); c.add(ribbon(np.vstack([skirt,skirt[:1]]),9),K)
for k in range(-4,5): line([(k*4,556),(k*8.5,650),(k*12,778-abs(k))],3.4,1,(.15,.25))
head=tf(smooth([(0,480),(22,490),(30,512),(26,532),(-26,532),(-30,512),(-22,490)],8,True)); c.add(poly(head),GO); c.add(ribbon(np.vstack([head,head[:1]]),9),K)
neck=tf([(-28,530),(28,530),(28,550),(-28,550)]); c.add(poly(neck),CR); c.add(ribbon(np.vstack([neck,neck[:1]]),8),K)
# border: a row of small flames
c.add([poly(np.vstack([edge(k,[-1024,1024],0),edge(k,[1024-122,-1024+122],122)])) for k in range(4)],K)
fl=[];inner=[];dots=[]
for k in range(4):
    for i in range(15):
        s=-882+1764*i/14
        P=smooth([(s,28),(s+17,58),(s+20,78),(s,95),(s-20,78),(s-17,58)],6,True); fl.append(poly(edge(k,P[:,0],P[:,1])))
        P=smooth([(s,54),(s+8,72),(s,86),(s-8,72)],5,True); inner.append(poly(edge(k,P[:,0],P[:,1])))
        if i<14: x,y=edge(k,s+63,72)[0]; dots.append(star(x,y,12,4,.34))
c.add(fl,GO); c.add(inner,CR); c.add(dots,CR)
c.add(frame(16,8)+frame(120,8),CR); c.add(frame(108,3)+frame(29,3),GO)
c.save(900)

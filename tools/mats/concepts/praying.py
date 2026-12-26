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
HAND=[(0,-612),(12,-640),(36,-648),(56,-630),(68,-588),(80,-512),(98,-500),(112,-474),(122,-420),(132,-330),(148,-230),
      (178,-120),(210,-10),(228,90),(256,180),(318,258),(430,322),(640,440),(980,660),(760,1010),(470,720),(280,540),(160,434),(66,384),(0,368)]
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
# hands, fading into the cloth below the wrists
c.l.append('<linearGradient id="fg" gradientUnits="userSpaceOnUse" x1="0" y1="1700" x2="0" y2="5600"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#bbb"/><stop offset="1" stop-color="#000"/></linearGradient>'
           '<mask id="fm" maskUnits="userSpaceOnUse" x="-20000" y="-20000" width="40000" height="40000"><rect x="-20000" y="-20000" width="40000" height="40000" fill="url(#fg)"/></mask><g mask="url(#fm)">')
for s in (1,-1):
    P=smooth(tf(HAND,s),6,True); c.add(poly(P),CR)
    m=mask_of(P); d=distance_transform_edt(m)*ST
    for th in (16,32,52):   # soft shadow just inside the edge
        c.add(contour(gaussian_filter((m&(d<th)).astype(float),1.5),.5,fill=True),K+'" fill-opacity=".09',True)
    c.add(ribbon(np.vstack([P,P[:2]]),14),K)
    # second fingertip laid over the first, and the gaps between fingers
    line([(3,-392),(12,-440),(34,-462),(56,-448),(66,-408),(72,-300),(86,-196),(108,-92),(122,-20)],11,s,(0,.3))
    line([(56,-630),(52,-560),(56,-448)],8,s,(0,.3))
    line([(80,-512),(84,-400),(96,-290),(112,-196)],9,s,(0,.4))
    # nails
    line([(14,-586),(20,-622),(36,-626),(46,-590),(44,-566)],6,s,(.15,.15))
    line([(14,-398),(20,-436),(38,-440),(48,-406),(46,-384)],6,s,(.15,.15))
    # thumb and heel of the hand
    line([(0,-60),(14,-104),(36,-108),(54,-80),(66,0),(86,110),(124,200),(184,284),(214,350)],11,s,(0,.35))
    line([(16,-58),(20,-90),(34,-94),(42,-64),(40,-40)],6,s,(.15,.15))
    line([(8,366),(40,330),(62,262),(66,190)],9,s,(0,.5))
    line([(268,262),(292,292),(300,330)],6,s,(.3,.3))   # wrist bone
    for q in ([(30,-292),(48,-286),(62,-298)],[(34,-270),(48,-266),(58,-274)]): line(q,5,s,(.3,.3))
c.add(ribbon(tf([(0,-618),(0,372)]),12),K)
c.l.append('</g>')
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
skirt=tf(smooth([(-16,492),(16,492),(34,560),(62,690),(70,752),(36,736),(14,766),(-12,738),(-38,762),(-68,744),(-60,680),(-32,556)],6,True))
c.add(poly(skirt),GO); c.add(ribbon(np.vstack([skirt,skirt[:1]]),10),K)
for dx in (-42,-22,0,22,42): line([(dx*.18,556),(dx*.6,640),(dx,736)],5,1,(0,.3))
cap=tf([(-24,486),(24,486),(34,548),(-34,548)]); c.add(poly(cap),K)
for q in (502,532): c.add(ribbon(tf([(-28,q),(28,q)]),8),CR)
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

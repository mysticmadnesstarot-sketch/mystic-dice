# Praying hands: two hands pressed together inside a halo of engraved light. Takes the palm-reading mat's place.
# Run: python3 praying.py -> /tmp/br/mats2/praying.svg; rasterised to 1200px it is tools/mats/prints/palm.webp
from lib import *
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter
BG='#16424a'; CR='#ecdcb9'; K='#10262c'; GO='#d8a548'
c=Cloth('praying',BG)
def mask_of(P):
    im=Image.new('L',(N,N)); ImageDraw.Draw(im).polygon([((x+D+ST)/ST,(y+D+ST)/ST) for x,y in P],fill=255); return np.array(im)>0
# one hand (the right one); the left is its mirror
OUT=[(3,-640),(30,-632),(52,-590),(66,-520),(72,-478),(88,-505),(106,-490),(118,-430),(122,-385),(136,-392),(152,-370),(166,-300),
     (184,-200),(212,-70),(232,40),(238,130),(228,215),(226,285),(262,380),(300,470),(3,470)]
THUMB=[(5,-175),(30,-182),(52,-155),(66,-85),(84,0),(122,80),(166,150),(186,235),(150,300),(80,250),(36,150),(12,20),(4,-80)]
FINGERS=[[(34,-590),(38,-470),(40,-330),(52,-200)],[(72,-478),(80,-360),(96,-220),(118,-80),(140,30)],[(122,-385),(132,-270),(156,-130),(186,10),(196,100)]]
def mir(P,s): return np.asarray(P,float)*[s,1]
# halo: rays and rings behind
ra=np.hypot(GX,GY+250)
hands=np.zeros((N,N),bool)
for s in (1,-1): hands|=mask_of(mir(OUT,s))
clear=(distance_transform_edt(~hands)*ST>34)&(GY<400)
tone=np.where(dia(150)&clear&(ra>175),.16+.34*ss(850,250,ra)+.0,0)
c.add(engrave(spokes(0,-250,180,900,120),tone*(np.clip(ra/420,.35,1.5)),15,lo=.04),GO)
for r,w in ((900,12),(930,4),(975,4)):
    a=np.linspace(0,2*math.pi,700); P=np.c_[r*np.cos(a),-60+r*np.sin(a)]
    keep=(np.abs(P[:,0])+np.abs(P[:,1])<D-190)
    idx=np.flatnonzero(np.diff(np.r_[0,keep.astype(int),0]))
    for i,j in zip(idx[::2],idx[1::2]):
        if j-i>3: c.add(ribbon(P[i:j],w),GO)
for i in range(24):
    a=i*math.pi/12; x,y=760*math.cos(a),-250+760*math.sin(a)
    if y<330 and abs(x)+abs(y)<D-240: c.add(star(x,y,30 if i%2==0 else 18,8 if i%2==0 else 4,.34),CR)
# hands: cream paper, engraved roundness, firm outline
for s in (1,-1):
    P=smooth(mir(OUT,s),8,True); c.add(poly(P),CR)
    m=mask_of(P)
    d=distance_transform_edt(m)*ST
    H=gaussian_filter(np.sqrt(np.clip(d/120,0,1))*95,2.5)
    for F in FINGERS:
        Q=smooth(mir(F,s),12); g=Image.new('L',(N,N)); ImageDraw.Draw(g).line([((x+D+ST)/ST,(y+D+ST)/ST) for x,y in Q],fill=255,width=3)
        H-=gaussian_filter(np.array(g,float)/255,4)*42
    t=np.where(m,np.clip(1.02-1.22*shade(H,1.15,-.55,-.5,.66),0,.74),0)
    c.add(engrave(lines(1.25*s if s>0 else -1.25,10,H,.5),t,10,lo=.07,hi=.85),K)
    c.add(ribbon(np.vstack([P,P[:2]]),10),K)
    for F in FINGERS: c.add(ribbon(smooth(mir(F,s),12),8,(.05,.5)),K)
    for x,y,w in ((20,-520,18),(20,-392,22),(58,-430,16),(60,-315,22),(104,-350,14),(112,-232,22),(150,-290,14),(170,-175,22)):
        c.add(ribbon(smooth(mir([(x-w,y),(x,y+7),(x+w,y-2)],s),8),4.5,(.3,.3)),K)
    T=smooth(mir(THUMB,s),8,True); c.add(poly(T),CR)
    tm=mask_of(T); HT=gaussian_filter(np.sqrt(np.clip(distance_transform_edt(tm)*ST/60,0,1))*55,2)
    c.add(engrave(lines(.55*s,10,HT,.5),np.where(tm,np.clip(1.02-1.2*shade(HT,1.2,-.55,-.5,.66),0,.72),0),10,lo=.07),K)
    c.add(ribbon(np.vstack([T,T[:2]]),9),K)
    c.add(ribbon(smooth(mir([(18,-165),(36,-170),(48,-140),(46,-105),(24,-104),(14,-135),(18,-165)],s),8),4),K)
c.add(ribbon([(0,-642),(0,468)],9,(.02,0)),K)
# cuffs and sleeves
for s in (1,-1):
    sl=mir([(4,450),(305,450),(800,1330),(70,1440),(4,900)],s); c.add(poly(sl),K)
    for k in range(5): c.add(ribbon(smooth(mir([(40+k*58,500),(80+k*84,690),(150+k*135,1340)],s),10),5,(.2,.5)),GO)
    cuff=mir([(2,372),(268,372),(326,492),(2,492)],s); c.add(poly(cuff),K)
    c.add(ribbon(mir([(2,372),(268,372)],s),12),GO); c.add(ribbon(mir([(2,492),(326,492)],s),12),GO)
    c.add([star(*p,20,8,.36) for p in mir([(45,432),(115,432),(185,432),(255,432)],s)],CR)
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

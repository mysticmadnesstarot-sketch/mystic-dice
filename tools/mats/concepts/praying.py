# Praying hands: two hands pressed together inside a halo of engraved light. Takes the palm-reading mat's place.
# Run: python3 praying.py -> /tmp/br/mats2/praying.svg; rasterised to 1200px it is tools/mats/prints/palm.webp
from lib import *
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter
BG='#16424a'; CR='#ecdcb9'; K='#10262c'; GO='#d8a548'
c=Cloth('praying',BG)
def mask_of(P):
    im=Image.new('L',(N,N)); ImageDraw.Draw(im).polygon([((x+D+ST)/ST,(y+D+ST)/ST) for x,y in P],fill=255); return np.array(im)>0
# three-quarter view: the near hand in front, the far hand's fingers showing behind it
def tf(P):
    Q=(np.asarray(P,float)-[0,-80])*1.3; a=math.radians(11); co,si=math.cos(a),math.sin(a)
    return np.c_[Q[:,0]*co-Q[:,1]*si, Q[:,0]*si+Q[:,1]*co-130]
def finger(spine,widths):
    """outline of a tapered, round-tipped finger; spine runs tip -> base"""
    S=smooth(spine,14); n=len(S); w=np.interp(np.linspace(0,1,n),np.linspace(0,1,len(widths)),widths)/2
    T=np.gradient(S,axis=0); T/=np.hypot(*T.T)[:,None]; Nn=np.c_[-T[:,1],T[:,0]]
    L=S+Nn*w[:,None]; R=S-Nn*w[:,None]
    a0=math.atan2(Nn[0,1],Nn[0,0]); cap=np.array([S[0]+w[0]*np.array((math.cos(a0+t),math.sin(a0+t))) for t in np.linspace(0,math.pi,18)])
    if np.dot(cap[9]-S[0],T[0])>0: cap=np.array([S[0]+w[0]*np.array((math.cos(a0-t),math.sin(a0-t))) for t in np.linspace(0,math.pi,18)])
    return np.vstack([R[::-1],cap[::-1],L]), L, R
def engraved(parts,width,dark=0,ang=1.25,creases=()):
    """fill the union of some shapes as one rounded form with engraved shading and a firm outline"""
    m=np.zeros((N,N),bool)
    for P in parts: m|=mask_of(tf(P))
    H=gaussian_filter(np.sqrt(np.clip(distance_transform_edt(m)*ST/width,0,1))*width*.75,2.5)
    c.add(contour(gaussian_filter(m.astype(float),1.2),.5,fill=True),CR,True)
    t=np.where(m,np.clip(1.02+dark-1.22*shade(H,1.15,-.55,-.5,.66),0,.76),0)
    c.add(engrave(lines(ang,10,H,.5),t,10,lo=.07,hi=.85),K)
    c.add(contour(gaussian_filter(m.astype(float),1.2),.5,11),K)
def crease(x,y,w,sag=8): c.add(ribbon(smooth(tf([(x-w,y),(x,y+sag),(x+w,y-3)]),10),5,(.3,.3)),K)
ra=np.hypot(GX,GY+250)
# near hand: index, middle, ring, little (spines tip -> base)
F=[([(62,-590),(48,-400),(34,-220),(28,40)],[50,62,74,118]),
   ([(-8,-640),(-32,-440),(-46,-250),(-38,40)],[52,64,76,118]),
   ([(-86,-535),(-108,-360),(-112,-180),(-74,70)],[50,62,74,112]),
   ([(-150,-372),(-162,-230),(-150,-80),(-88,130)],[46,56,66,100])]
FAR=[([(226,-452),(190,-300),(150,-150),(90,40)],[48,60,72,100]),
     ([(196,-590),(166,-420),(130,-240),(80,0)],[52,64,76,110]),
     ([(128,-650),(108,-470),(86,-290),(50,0)],[52,64,76,110])]
FARPALM=smooth([(40,-60),(120,-90),(176,0),(226,160),(214,330),(190,440),(60,446),(40,120)],10,True)
PALM=smooth([(-128,-10),(-40,-70),(60,-40),(140,60),(160,210),(128,330),(112,440),(-104,446),(-132,300),(-164,120)],10,True)
THUMB=([(92,-262),(112,-150),(146,-30),(160,110),(118,250),(30,372)],[52,70,82,118,160,190])
shapes=[finger(*f) for f in F]; farshapes=[finger(*f) for f in FAR]; th=finger(*THUMB)
hands=np.zeros((N,N),bool)
for P in [x[0] for x in shapes+farshapes]+[PALM,th[0],FARPALM]: hands|=mask_of(tf(P))
# halo: rays and rings behind
clear=(distance_transform_edt(~hands)*ST>38)&(GY<430)
tone=np.where(dia(150)&clear&(ra>175),.16+.34*ss(850,250,ra),0)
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
# sleeve behind the wrist, then far hand, near hand, thumb, cuff
W=tf([(-108,430),(116,424)])
sl=np.array([W[0],W[1],(W[1][0]+40,900),(330,1420),(-700,1420),(-520,930)]); c.add(poly(sl),K)
for k in range(7):
    f=k/6; a=W[0]*(1-f)+W[1]*f
    c.add(ribbon(smooth([a+[0,60],((-440+470*f),960),((-620+880*f),1400)],14),5,(.2,.3)),GO)
F0=tf([(60,430),(196,424)]); c.add(poly(np.array([F0[0],F0[1],(330,860),(640,1420),(100,1420)])),K)
engraved([x[0] for x in farshapes]+[FARPALM],55,.14,1.05)
for x in farshapes[:2]: c.add(ribbon(tf(x[1][:int(len(x[1])*.8)]),9,(0,.45)),K)
c.add(poly(tf([(56,416),(200,408),(214,478),(70,492)])),K); c.add(ribbon(tf([(56,416),(200,408)]),12),GO)
engraved([x[0] for x in shapes]+[PALM],70)
for i,(P,L,R) in enumerate(shapes[1:],1):
    front=shapes[i-1]
    e=max((front[1],front[2]),key=lambda q:-q[:,0].mean())
    e=e[:int(len(e)*.86)]; c.add(ribbon(tf(e),9,(0,.45)),K)
e=min((shapes[0][1],shapes[0][2]),key=lambda q:-q[:,0].mean())
for (x,y,w) in ((46,-440,20),(32,-262,24),(-34,-482,20),(-48,-292,24),(-106,-396,19),(-110,-222,23),(-160,-252,17),(-154,-116,20)):
    crease(x,y,w); crease(x+1,y+16,w*.7,6)
engraved([th[0]],62,-.02,.5)
crease(128,-118,26); crease(150,70,30)
c.add(ribbon(tf(smooth([(92,-278),(106,-258),(108,-220),(94,-206),(80,-224),(80,-258),(92,-278)],10)),4),K)
cuff=np.vstack([tf([(-132,404),(138,396)]),tf([(162,492),(-160,504)])]); c.add(poly(cuff),K)
c.add(ribbon(tf([(-132,404),(138,396)]),14),GO); c.add(ribbon(tf([(-160,504),(162,492)]),14),GO)
c.add([star(*p,22,8,.36) for p in tf([(-96,453),(-32,451),(32,449),(96,447)])],CR)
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

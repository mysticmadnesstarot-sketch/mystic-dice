from lib import *
from scipy.ndimage import gaussian_filter
BG='#86aca0'; K='#13242b'; CO='#c04a2e'; CR='#f1e5c8'
c=Cloth('the-deep',BG)
CX,CY=0,-700
rn=random.Random(4)
def spiral(P,turn,r0,turns=1.6,sh=.16):
    """continue a path into a tightening curl"""
    P=np.asarray(P,float); d=P[-1]-P[-4]; a=math.atan2(d[1],d[0]); o=[P[-1]]; r=r0; th=0
    while th<turns*2*math.pi:
        s=9; a+=turn*s/r; th+=s/r; r=max(9,r*(1-sh*s/r0)); o.append(o[-1]+s*np.array([math.cos(a),math.sin(a)]))
    return np.vstack([P,o[1:]])
def resample(P,s=7.5):
    L=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; t=np.arange(0,L[-1],s); return np.c_[np.interp(t,L,P[:,0]),np.interp(t,L,P[:,1])]
def arm(pts,turn,r0,w0,side,turns=1.5,w1=5,pw=.85):
    P=resample(spiral(smooth(pts,14),turn,r0,turns)); n=len(P)
    for _ in range(3): P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4
    u=np.linspace(0,1,n); W=w1+(w0-w1)*(1-u)**pw
    T=np.gradient(P,axis=0); T/=np.hypot(*T.T)[:,None]; NN=np.c_[-T[:,1],T[:,0]]
    a,b=P+NN*W[:,None],P-NN*W[:,None]; sil=np.vstack([a,b[::-1]])
    c.add(ribbon(P,2*W+26,jit=0),BG); c.add(poly(sil+[5,4]),CO)
    g=[]; v=np.linspace(-1,1,15); Lx,Ly=-.62,-.78
    for i in range(1,n-1):
        w=W[i]; q=P[i]+NN[i]*(v*w)[:,None]+T[i]*(np.sqrt(1-v*v*.98)*w*.33)[:,None]
        nl=(NN[i,0]*Lx+NN[i,1]*Ly)*v + .28*np.sqrt(1-v*v)
        t=np.clip(.34-.75*nl,.0,.95); t=t+.35*np.abs(v)**8
        on=t>.09
        t=np.where(on,t*6.9,0)
        m=np.flatnonzero(on)
        if len(m)>2: g.append(ribbon(q[m[0]:m[-1]+1],t[m[0]:m[-1]+1],(.08,.08)))
    c.add(g,K); 
    # suckers down the inner side
    s=0;i=6;bk=[];ck=[];kk=[]
    while i<n-4:
        w=W[i]; r=w*.27
        if r<2.2: break
        for off,sc in((.66,1.),(.22,.78)):
            if off<.3 and w<16: continue
            p=P[i]+NN[i]*side*w*off+(T[i]*r*1.0 if off<.3 else 0); q=r*sc
            bk.append(dot(*p,q*1.22)); ck.append(dot(*p,q)); kk.append(dot(p[0],p[1],q*.50))
        i+=max(2,int(round(r*2.5/7.5)))
    c.add(bk,K); c.add(ck,CR); c.add(kk,CO)
    c.add(ribbon(a,np.clip(W*.13,4,9)),K); c.add(ribbon(b,np.clip(W*.13,4,9)),K); 
# the water: rings spreading out from the middle of the cloth
n1=noise(420,6,3); n2=noise(170,9,2)
w_=.5+.5*np.sin(RR/47+5*n1+.8*np.sin(5*TH+RR/200)); tone=np.where(dia(134),.07+(.10+.40*ss(330,900,RR))*w_**2.2,0)
crest=np.where(dia(134),ss(.72,1,.5+.5*np.sin(RR/47+5*n1+.8*np.sin(5*TH+RR/200)+2.4))*.5*ss(150,500,RR),0)
D_=46*n1
c.add(engrave(rings(0,0,18,1330,12.5,D_),tone,12.5,lo=.03),K); c.add(engrave(rings(0,0,24.2,1330,12.5,D_),crest,12.5,lo=.08),CR)
# seabed corals in the lower half, along the hem
def coral(x,y,a,l,d,w,col,out):
    if d==0 or l<9: out.append(dot(x,y,w*.75)); return
    P=[(x,y)]; aa=a
    for i in range(6): aa+=rn.uniform(-.16,.16); P.append((P[-1][0]+math.cos(aa)*l/6,P[-1][1]+math.sin(aa)*l/6))
    out.append(ribbon(smooth(P,3),np.linspace(w,w*.76,19)[:len(smooth(P,3))] if len(smooth(P,3))==19 else w))
    for s in((-1,1) if rn.random()<.86 else (-1,0,1)): coral(*P[-1],aa+s*rn.uniform(.28,.52),l*rn.uniform(.74,.90),d-1,w*.76,col,out)
base=lambda x:D-184-abs(x)
def fan(x,l,a,d,w,col,halo=True):
    st=rn.getstate(); 
    if halo: o=[]; coral(x,base(x)+16,a,l,d,w+20,col,o); 
    rn.setstate(st); o2=[]; coral(x,base(x)+16,a,l,d,w,col,o2)
    c.l.append('<path fill="%s" stroke="%s" stroke-width="150" stroke-linejoin="round" paint-order="stroke" d="%s"/>'%(BG,BG,''.join(o2))); c.add(o2,col)
for f in(-1,1):
    fan(f*930,96,-math.pi/2-f*.15,6,22,K); fan(f*640,118,-math.pi/2-f*.05,6,26,K); fan(f*330,100,-math.pi/2+f*.12,6,24,K)
    fan(f*785,84,-math.pi/2-f*.05,6,21,CR); fan(f*480,92,-math.pi/2+f*.05,6,22,CR); fan(f*1060,60,-math.pi/2-f*.1,5,17,CR); fan(f*190,80,-math.pi/2+f*.25,5,20,CR)
# arms: back pair first
J=lambda P,f:[(f*(x+(rn.uniform(-14,14) if i>1 else 0)),y+(rn.uniform(-14,14) if i>1 else 0)) for i,(x,y) in enumerate(P)]
for f in(-1,1): arm(J([(60,-745),(190,-775),(310,-742),(430,-735)],f),f*-1,66,50,f,1.5)
for f in(-1,1): arm(J([(60,-680),(260,-650),(520,-560),(740,-400),(900,-200)],f),f*-1 if 0 else f*1,150,84,-f*1,1.7)
for f in(-1,1): arm(J([(50,-670),(230,-590),(450,-420),(600,-160),(650,110),(740,300)],f),f*-1,150,92,f*1,1.75)
for f in(-1,1): arm(J([(30,-660),(150,-560),(340,-400),(480,-160),(505,110),(430,360),(290,560)],f),f*(1 if f>0 else 1),135,96,f*1,1.8)
# mantle and head
c.add(poly(smooth([(-150,-690),(150,-690),(118,-610),(62,-566),(0,-545),(-62,-566),(-118,-610)],8,True)),K)
Y=GY-CY; X=GX
# profile of half width against height
yy=np.array([-440,-425,-395,-340,-270,-190,-120,-60,-10,40,85,120]); hw=np.array([4,62,112,160,186,186,164,132,128,140,120,30])
hwf=np.interp(np.arange(-440,121,4),yy,hw); hwf=np.convolve(np.pad(hwf,6,'edge'),np.ones(13)/13,'valid'); ys=np.arange(-440,121,4)
ys=ys.astype(float); hwf[0]=0
sil=np.vstack([np.c_[hwf,ys+CY],np.c_[-hwf,ys+CY][::-1]])
c.l.append('<path fill="%s" stroke="%s" stroke-width="260" stroke-linejoin="round" d="%s"/>'%(BG,BG,poly(sil[:240])))
c.add(poly(sil+[5,4]),CO)
g=[];v=np.linspace(-1,1,41)
for y in np.arange(-432,112,8.2):
    w=np.interp(y,ys,hwf); yy_=y+np.sqrt(1-v*v)*w*.16; nl=-.62*v+.5*np.sqrt(1-v*v)-.55*(y+190)/420*1.0*-1*0
    top=np.clip((-y-300)/150,0,1); t=.50-.62*nl+.10*np.sin(v*9+y/60)*0-.15*top+.5*np.abs(v)**10+.05
    # folds and mottling on the mantle
    xs=v*w; mt=samp(n2,xs,yy_+CY); t=t+.35*np.clip(mt-.12,0,.5); t=np.clip(t,0,.95); m=t>.07; t=np.where(m,t*7.6,0)
    e=np.flatnonzero(np.diff(np.r_[0,m.astype(int),0]))
    for a,b in zip(e[::2],e[1::2]):
        if b-a>2: g.append(ribbon(np.c_[xs,yy_+CY][a:b],t[a:b],(.08,.08)))
c.add(g,K)
# pale spots in rows on the mantle
sp=[]
for (x,y,r) in((-70,-330,17),(-18,-352,13),(30,-318,18),(-104,-262,14),(-48,-268,22),(14,-246,15),(74,-262,20),(-84,-196,18),(-22,-196,13),(42,-184,20),(112,-206,14),(-120,-140,11),(-56,-130,16),(6,-126,12),(66,-122,15),(-6,-300,9),(108,-150,9)): sp.append((x,y+CY,r))
c.add([dot(x,y,r*1.35) for x,y,r in sp],CO); c.add([circle(x,y,r*1.2,4) for x,y,r in sp],K); c.add([dot(x,y,r*.72) for x,y,r in sp],CR)
c.add(ribbon(sil[:len(ys)],10),K); c.add(ribbon(sil[len(ys):],10),K)
# eyes: raised lids, level slit pupils
for f in(-1,1):
    ex,ey=f*92,CY-22; 
    lid=smooth([(-66,8),(-46,-34),(0,-52),(46,-34),(66,8),(44,40),(0,50),(-44,40)],7,True)+[ex,ey]; c.add(poly(lid+[4,3]),CO); c.add(ribbon(np.vstack([lid,lid[:1]]),9),K)
    for q in(.86,): c.add(ribbon((lid[4:30]-[ex,ey])*q+[ex,ey],4,(.3,.3)),K)
    e=smooth([(-44,4),(-24,-22),(0,-29),(24,-22),(44,4),(24,24),(0,29),(-24,24)],7,True)+[ex,ey]; c.add(poly(e),CR); c.add(ribbon(np.vstack([e,e[:1]]),7),K)
    c.add(dot(ex,ey+1,24),CO); c.add(circle(ex,ey+1,24,5),K)
    p=smooth([(-27,0),(-20,-9),(0,-7),(20,-9),(27,0),(20,9),(0,8),(-20,9)],5,True)+[ex,ey+1]; c.add(poly(p),K); c.add(dot(ex-12,ey-12,5),CR)
c.add([ribbon(smooth([(-34,CY+s),(0,CY+s+12),(34,CY+s)],6),5,(.4,.4)) for s in(22,40,58)],K)
# nautilus in the lower point
nx,ny,ns=8,985,150
th=np.linspace(0,2*math.pi*2.45,260); b=.178; rr=ns*np.exp(-b*th); a0=-.35
sp1=np.c_[nx+rr*np.cos(a0-th),ny+rr*np.sin(a0-th)]
one=int(260/2.45); shell=np.vstack([sp1[:one+1]]); 
c.l.append('<path fill="%s" stroke="%s" stroke-width="300" stroke-linejoin="round" d="%s"/>'%(CR,BG,poly(shell))); c.add(poly(shell),CR)
g=[ribbon(sp1,np.linspace(9,3,260))]
for i in range(0,250-one,4 if 1 else 5):
    if i<10: continue
    A,B=sp1[i],sp1[i+one]; mid=(A+B)/2; d=sp1[max(0,i-3)]-sp1[i]; d=d/np.hypot(*d); g.append(ribbon(smooth([A,mid+d*np.hypot(*(A-B))*.22,B],6),max(2,6*math.exp(-b*th[i])),(.02,.3)))
c.add(g,K)
st=[]
for i in range(6,one+40,9):
    A,B=sp1[i],sp1[i+one] if i+one<260 else sp1[-1]; o=(A+(B-A)*.03); e=A+(B-A)*(.42+.12*math.sin(i)); n=(sp1[i+5]-A); n=n/np.hypot(*n); w=np.hypot(*(A-B))*.10
    st.append(poly(np.vstack([smooth([o-n*w,(o+e)/2-n*w*.55,e],5),smooth([e,(o+e)/2+n*w*.8,o+n*w*1.3],5)])))
c.add(st,CO)
# fingers of the nautilus
c.add([ribbon(smooth([(nx+128,ny-40-i*9),(nx+168+i*4,ny-52-i*16),(nx+196,ny-40-i*19)],8),9,(0,.7)) for i in range(0)],K)
# border: running wave
c.add([poly(np.vstack([edge(k,[-1024,1024],0),edge(k,[1024-126,-1024+126],126)])) for k in range(4)],K)
wv=[];wd=[]
for k in range(4):
    n=18; w=1790/n; ed=(lambda S,d,k=k:edge(k,(-1 if k in(2,3) else 1)*np.asarray(S,float),d))
    for i in range(n):
        s=-895+i*w; th=np.linspace(0,2*math.pi*1.35,34); r=25*np.exp(-.20*th); cx,cy=s+w*.52,56
        sx=np.r_[np.linspace(s-w*.12,cx-26,8)[:-1],cx-r*np.cos(th)]; dd=np.r_[np.interp(np.linspace(0,1,8),[0,.3,.7,1],[102,92,72,58])[:-1],cy-r*np.sin(th)]
        wv.append(ribbon(ed(sx,dd),np.r_[np.linspace(15,12,7),np.linspace(12,4,34)])); 
        wd.append(dot(*ed(s+w*.98,42)[0],5)); wv.append(ribbon(ed(np.linspace(s-w*.02,s+w*.74,8),np.array([104,101,98,96,95,95,97,100])),7,(.4,.4)))
c.add(wv,CR);c.add(wd,CO)
c.add(frame(18,8)+frame(118,7),CR); c.add(frame(130,3),K)
c.save(1000,.35)

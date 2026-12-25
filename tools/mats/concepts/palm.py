from lib import *
BG='#6f2118'; CR='#ecdcb9'; K='#2a130f'; GO='#cf9a45'
c=Cloth('palm',BG)
S=900; CX,CY=35,50
X=(GX-CX)/S; Y=(GY-CY)/S
sd,H,ff,th=hand(X,Y)
g=lambda x,y,sx,sy:np.exp(-((X-x)/sx)**2-((Y-y)/sy)**2)
body=1-ss(-.02,.06,-ff)
H=H+(.055*g(-.22,.42,.15,.22)+.05*g(.20,.50,.12,.2)+.03*g(-.22,.10,.09,.07)+.03*g(-.03,.08,.08,.07)+.03*g(.14,.10,.08,.07)+.03*g(.28,.18,.07,.07)-.05*g(0,.34,.13,.16))
W=.87
c.add(contour(np.where(dia(-60),sd,1),0,fill=True) if 0 else '',CR)
# hand paper block (slightly off register), clipped at the foot by border later
gC=contour_generator(ax,ax,sd); Ps=max(gC.lines(0),key=len); c.add(poly(Ps[::2]+[5,4]),CR)
# engraving
from scipy.ndimage import gaussian_filter
sh=shade(gaussian_filter(H,2)*S,1.25,-.55,-.55,.62)
rim=ss(-.05,-.004,sd)*ss(-.4,.6,(X+Y*.4))
t=np.where((sd<0)&(Y<W),np.clip(.98-1.12*sh,0,.8)*.95+.28*rim+.035,0)
calm=1-.55*np.exp(-((X/.36)**2+((Y-.32)/.26)**2)); t=t*np.where(ff<-.0,1,calm)
fp=[];
def T(P): return np.asarray(P,float)*S+[CX,CY]
tips={}
for nm,(p,r) in list(FING.items())+[('thumb',THUMB)]:
    p=np.array(p); d=p[-1]-p[-2]; an=math.atan2(d[1],d[0]); ctr=p[-1]-d*.10
    tips[nm]=(p[-1],an,r[-1])
    dx,dy=X-ctr[0],Y-ctr[1]; u=dx*math.cos(an)+dy*math.sin(an); v=-dx*math.sin(an)+dy*math.cos(an)
    R_=r[-1]; q=np.hypot(u/1.45,v)
    t=np.where(q<R_*.80,0,t)
    for i,k in enumerate(np.arange(.10,.80,.105)):
        a=np.linspace(0,2*math.pi,50); wob=1+.05*np.sin(3*a+i)+.04*np.sin(2*a+i*.7); uu=1.45*R_*k*np.cos(a)*wob+.012*np.cos(a*2)*k; vv=R_*k*np.sin(a)*wob
        fp.append(ribbon(T(np.c_[ctr[0]+uu*math.cos(an)-vv*math.sin(an),ctr[1]+uu*math.sin(an)+vv*math.cos(an)]),3.0,jit=.25))
c.add(engrave(lines(.12,9.5,H*S,.5),t,9.5,lo=.05,hi=.9),K); c.add(fp,K)
q=Ps[::2]; e=np.flatnonzero(q[:,1]>CY+.87*S)
m=(q[:,1]<=CY+.87*S); q=np.roll(q,-(e[len(e)//2]),axis=0); m=np.roll(m,-(e[len(e)//2])); q=q[m]; c.add(ribbon(q,10),K)
# creases at the joints
cr=[]
for nm,(p,r) in list(FING.items())+[('thumb',THUMB)]:
    p=np.array(p)
    for j in ((0,1,2) if nm!='thumb' else (2,)):
        d=p[min(j+1,3)]-p[j]; u=d/np.hypot(*d); n=np.array([-u[1],u[0]])
        for o,ww in((-.007,6),(.012,4)):
            s=np.linspace(-1,1,12)[:,None]; b=p[j]+u*(o+(.0 if j else -.035)); cr.append(ribbon(T(b+n*r[j]*.86*s-u*.014*(1-s**2)),ww,(.25,.25)))
c.add(cr,K)
# the lines
LN=[([(.36,.20),(.27,.245),(.14,.235),(.02,.185),(-.10,.12),(-.165,.045)],17),      # heart
 ([(-.335,.225),(-.20,.225),(-.05,.27),(.10,.33),(.23,.42)],15),                      # head
 ([(-.335,.215),(-.22,.27),(-.12,.38),(-.075,.52),(-.09,.66),(-.13,.76)],17),          # life
 ([(.0,.76),(.015,.62),(.0,.45),(-.02,.30),(-.045,.12)],10),                           # fate
 ([(.13,.72),(.155,.55),(.16,.40),(.15,.17)],6),([(.21,.74),(.27,.55),(.29,.36),(.29,.22)],5),
 ([(.36,.155),(.33,.16),(.30,.152)],6),([(.365,.125),(.335,.13),(.31,.122)],5)]
L=[]
for p,w in LN: L.append(ribbon(smooth(T(p),12),w,(.12,.4)))
rs=np.random.RandomState(3)
for p,w in LN[:3]:
    q=smooth(T(p),12)
    for i in range(6,len(q)-4,7):
        a=rs.uniform(-1,1); d=q[i+2]-q[i]; an=math.atan2(d[1],d[0])+(.7 if rs.rand()<.5 else -.7); l=rs.uniform(16,38); L.append(ribbon([q[i],q[i]+[l*.5*math.cos(an),l*.5*math.sin(an)],q[i]+[l*math.cos(an+.2),l*math.sin(an+.2)]],4.5,(0,.8)))
c.add(L,BG)
# aura: echo lines following the hand
q=sd*S; n1=noise(260,5,3)
cur=[]; gg=contour_generator(ax,ax,gaussian_filter(q,5)); 
k=30.
while k<1100:
    for P in gg.lines(k):
        if len(P)>12: cur.append(P[::2])
    k+=14
aur=dia(126)&(q>20)
SEAL=dict(jup=(-.335,-.955),sat=(-.085,-1.11),sol=(.205,-.985),mer=(.475,-.715),ven=(-.80,-.29),lun=(.50,.42),mar=(-.56,.50))
tone=np.where(aur,.20+.42*ss(40,520,q)*(.6+.4*np.sin(q/52.))+.15*n1,0)
seals={k:T([v])[0] for k,v in SEAL.items()}; SR=60
for p in seals.values(): tone=np.where(np.hypot(GX-p[0],GY-p[1])<SR+12,0,tone)
c.add(engrave(cur,tone,14,lo=.06),GO)
# planet seals (own drawing of the astronomers' signs)
def gl(k,x,y,s):
    o=[];A=lambda P,w=.17,tp=(0,0):o.append(ribbon(np.asarray(P,float)*s+[x,y],w*s,tp,jit=.04)); C=lambda a,b,r,w=.17,a0=0,a1=2*math.pi:o.append(circle(x+a*s,y+b*s,r*s,w*s,a0=a0,a1=a1))
    if k=='sol': C(0,0,.62); o.append(dot(x,y,.17*s))
    if k=='ven': C(0,-.32,.40); A([(0,.08),(0,.92)]); A([(-.34,.5),(.34,.5)])
    if k=='mer': C(0,-.12,.33); A([(0,.2),(0,.92)]);A([(-.3,.58),(.3,.58)]); C(0,-.78,.33,a0=.0,a1=math.pi)
    if k=='mar': C(-.16,.18,.46); A([(.17,-.15),(.70,-.68)]); A([(.24,-.70),(.72,-.70),(.72,-.22)])
    if k=='jup': A(smooth([(-.50,-.52),(-.28,-.80),(.02,-.62),(-.04,-.22),(-.50,.26)],8)); A([(-.52,.27),(.58,.27)]); A([(.28,-.72),(.28,.82)])
    if k=='sat': A([(-.18,-.88),(-.18,.42)]); A([(-.48,-.55),(.18,-.55)]); A(smooth([(-.18,-.02),(.12,-.24),(.38,-.02),(.26,.34),(.14,.62),(.40,.76)],8))
    if k=='lun':
        a=np.linspace(math.radians(60),math.radians(300),30); P=np.c_[.78*np.cos(a)+.18,.78*np.sin(a)]; b=np.linspace(math.radians(285),math.radians(75),30); o.append(poly(np.vstack([P,np.c_[.70*np.cos(b)+.36+.0,.70*np.sin(b)]])*s+[x,y]))
    return o
for k,(x,y) in seals.items():
    c.add(dot(x,y,SR+3),CR); c.add(circle(x,y,SR-3,6)+circle(x,y,SR-13,2.5),K); c.add([ribbon([(x+math.cos(a)*(SR-3),y+math.sin(a)*(SR-3)),(x+math.cos(a)*(SR-12),y+math.sin(a)*(SR-12))],3) for a in np.arange(36)*math.pi/18],K); c.add(gl(k,x,y,34),BG)
# the eye in the palm
ex,ey=T([(.03,.345)])[0]; ew=150
al=np.vstack([smooth([(-1,0),(-.55,-.36),(0,-.52),(.55,-.36),(1,0)],10),smooth([(1,0),(.55,.34),(0,.46),(-.55,.34),(-1,0)],10)])*ew+[ex,ey]
c.add(poly(al+(al-[ex,ey])*.16),CR); c.add(ribbon(al,11),K)
c.add(ribbon(smooth([(-1.0,-.22),(-.55,-.56),(0,-.72),(.55,-.56),(1.0,-.22)],10)*ew+[ex,ey],7,(.3,.3)),K)
c.add([ribbon(np.array([(math.cos(a)*ew*(.2+.9*abs(math.cos(a))),-math.sin(a)*ew*.78),(math.cos(a)*ew*(.2+1.02*abs(math.cos(a))),-math.sin(a)*ew*(1.02 if i%2 else .93))])+[ex,ey],6,(0,.7)) for i,a in enumerate(np.linspace(.35,math.pi-.35,15))],K)
c.add(dot(ex,ey-4,ew*.40),GO); c.add(circle(ex,ey-4,ew*.40,7),K); c.add([ribbon([(ex+math.cos(a)*ew*.19,ey-4+math.sin(a)*ew*.19),(ex+math.cos(a)*ew*(.36 if i%2 else .30),ey-4+math.sin(a)*ew*(.36 if i%2 else .30))],4.5,(0,.6)) for i,a in enumerate(np.arange(40)*math.pi/20)],K); c.add(dot(ex,ey-4,ew*.18),K); c.add(dot(ex-13,ey-20,8),CR)
# bracelets and cuff
def arc(y,b=22): 
    x=np.linspace(-.232*S-6,.232*S+6,30); return np.c_[x+CX,CY+y*S+b*(1-(x/(.232*S))**2)]
c.add([ribbon(arc(v),w,(.15,.15)) for v,w in((.775,7),(.80,5),(.822,7))],BG)
cu=np.vstack([arc(.86)+[0,0],arc(1.7)[::-1]]); c.add(poly(cu),K)
c.add([ribbon(arc(v),w) for v,w in((.86,9),(.885,4),(1.0,4),(1.025,9),(1.16,4))],GO)
a1=arc(.942); c.add([star(*a1[i],22,8,.36) for i in range(2,29,4)],GO); a2=arc(1.09); c.add([dot(*a2[i],8) for i in range(1,30,3)],CR)
c.add([star(*p,20,8,.36) for p in arc(1.09)[3:28:6]],GO) if 0 else None
# border: a row of watching eyes
c.add([poly(np.vstack([edge(k,[-1024,1024],0),edge(k,[1024-122,-1024+122],122)])) for k in range(4)],K)
b=[];go=[];kk=[]
n=15
for k in range(4):
    for i in range(n):
        s=-882+1764*i/(n-1); P=lambda q:edge(k,s+np.asarray(q)[:,0],70-np.asarray(q)[:,1])
        al=np.vstack([smooth([(-42,0),(-20,-16),(0,-21),(20,-16),(42,0)],5),smooth([(42,0),(20,14),(0,18),(-20,14),(-42,0)],5)]); b.append(poly(P(al)))
        x,y=edge(k,s,71)[0]; go.append(dot(x,y,15)); kk.append(dot(x,y,7)); kk.append(circle(x,y,15,3))
        b.append(ribbon(P(smooth([(-38,-14),(0,-32),(38,-14)],6)),5,(.4,.4)))
        for q in(-24,-12,0,12,24): b.append(ribbon(P([(q,24+(-abs(q)*.25)),(q*1.15,34-abs(q)*.25)]),4,(0,.6)))
        if i<n-1: go.append(star(*edge(k,s+63,70)[0],13,4,.34))
c.add(b,CR);c.add(go,GO);c.add(kk,K)
c.add(frame(16,8)+frame(120,8),CR); c.add(frame(108,3)+frame(29,3),GO)
c.save(900)

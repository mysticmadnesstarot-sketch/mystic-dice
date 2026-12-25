from lib import *
CRM='#ead9b4'; K='#1d1612'; RED='#a8361f'; OC='#d09a3c'
c=Cloth('sun-and-moon',CRM)
A=(0,-655); B=(0,655); R=238
def wavy(x): return 26*np.abs(np.sin(x/92))-0
hor=lambda x: 6-30*np.abs(np.sin((x)/118.))-14*np.abs(np.sin(x/59.+.6))
inner=dia(118)
night=GY>hor(GX)
# --- night block, solid
xs=np.arange(-D,D+1,6); c.add(poly(np.vstack([np.c_[xs,hor(xs)],[D,D],[-D,D]])),K)
# --- day: rays cut to the border
ra=np.hypot(GX-A[0],GY-A[1]); th=np.arctan2(GY-A[1],GX-A[0])
nr=24
OUT=[];FI=[];RD=[]
occ=ra<R+18
def reach(a,mx):
    q=np.arange(R,1500,6); x=A[0]+q*np.cos(a); y=A[1]+q*np.sin(a); ok=(np.abs(x)+np.abs(y)<D-165)&(y<hor(x)-34)
    return min(mx,q[np.argmin(ok)] if not ok.all() else mx)
rr=np.random.RandomState(4); masks=np.zeros((N,N),bool)
from PIL import Image,ImageDraw
im=Image.new('L',(N,N)); dr=ImageDraw.Draw(im)
def mask(P): dr.polygon([((x+D+ST)/ST,(y+D+ST)/ST) for x,y in P],fill=255,outline=255)
for i in range(nr):
    a=i*2*math.pi/nr+math.pi/2
    if i%2==0:
        L=reach(a,560); w=.098
        p=lambda s,q:(A[0]+q*math.cos(a+s),A[1]+q*math.sin(a+s)); r0=R+20
        P=np.array([p(-w,r0),p(0,L),p(w,r0)]); mask(P+(P-P.mean(0))*.04); FI.append(poly(P+[4,3])); OUT.append(ribbon(P[:2],8,(0,.12))); OUT.append(ribbon(P[1:][::-1],8,(0,.12))); OUT.append(ribbon([p(0,r0),p(0,L)],5,(0,.3)))
        # shaded half
        for t in np.linspace(.02,.93,int((L-r0)/9)):
            q=r0+(L-r0)*t; e=np.array(p(0,q)); f=np.array(p(w*(1-t)*(r0/q)**.55*.98,q-6)); OUT.append(ribbon([e,(e+f)/2,f],5.2*(1-.45*t),(.05,.35)))
    else:
        L=reach(a,480); t=np.linspace(0,1,40); r0=R+20; q=r0+(L-r0)*t
        aa=a+.085*np.sin(t*8.2)*t**.3*(.55+.45*t)*(260/q)**.25; hw=.088*r0*(1-t)**.75+.2
        C=np.c_[A[0]+q*np.cos(aa),A[1]+q*np.sin(aa)]; T=np.gradient(C,axis=0); T/=np.hypot(*T.T)[:,None]; Nn=np.c_[-T[:,1],T[:,0]]
        l,r=C+Nn*hw[:,None],C-Nn*hw[:,None]; P=np.vstack([l,r[::-1]]); mask(P); RD.append(poly(P+[4,3])); OUT.append(ribbon(l,7.5));OUT.append(ribbon(r,7.5)); OUT.append(ribbon(C[:26]+Nn[:26]*hw[:26,None]*.35,6,(.05,.8)))
occR=np.array(im)>0
from scipy.ndimage import binary_dilation
occR=binary_dilation(occR,iterations=3)
c.add(FI,OC); c.add(RD,RED)
# sky behind the sun: radiating cuts
tone=np.where(inner&~night&~occR&(ra>R+30)&(GY<hor(GX)-20),.20+.40*ss(R+60,R+620,ra)+.10*np.sin(ra/26.),0)
sp=spokes(*A,R+30,1500,220)
c.add(engrave(sp,tone*(np.clip(ra/560,.45,1.6)),15,lo=.05,hi=1.2),K); c.add(OUT,K)
# --- faces
def face(cx,cy,r,moonf,ink,pap):
    X=(GX-cx)/r;Y=(GY-cy)/r;q=np.hypot(X,Y); aX=np.abs(X)
    G=lambda x,y,sx,sy:np.exp(-((aX-x)/sx)**2-((Y-y)/sy)**2)
    H=.62*np.sqrt(np.clip(1-(q*.97)**2,0,1))+.20*np.exp(-(X/.10)**2)*ss(-.38,.16,Y)*(1-ss(.20,.33,Y))+.09*G(0,.24,.17,.08)
    H=H-.12*G(.33,-.12,.20,.12)+.11*G(.40,.24,.20,.17)+.07*G(.30,-.40,.28,.08)+.09*G(0,.55,.22,.09)-.05*G(0,.67,.18,.04)+.12*G(0,.80,.17,.10)-.04*G(.32,.52,.06,.07)
    sh=shade(H*r,1,-.62,-.5,.62); t=np.clip(1.05-1.25*sh,0,.9)
    if moonf: t=np.clip(t+.40*ss(-.05,.75,X+.12*np.cos(Y*3)),0,.86)
    eye=G(.335,-.12,.20,.085)+0; t=np.where(q<.985,t*(1-(.55 if moonf else .95)*ss(.35,.7,eye))*(1-.75*ss(.35,.8,G(0,.385,.17,.055)))*(1-.8*ss(.4,.8,G(0,.525,.27,.07))),0)
    c.add(dot(cx,cy,r),pap)
    if 0: c.add([dot(cx+s*.42*r+4,cy+.27*r+3,r*.085) for s in(-1,1)],OC)
    L=smooth([(0,.465),(.08,.435),(.17,.475),(.275,.51),(.17,.585),(.0,.625),(-.17,.585),(-.275,.51),(-.17,.475),(-.08,.435)],6,True)
    c.add(poly(L*r+[cx+3,cy+3]),RED)
    c.add(engrave(lines(.0 if not moonf else .0,10.5,H*r,.35),t,10.5,lo=.09,hi=.9),ink)
    S=[]; W=r*.036
    def p(P,w,tp=(.2,.35)):
        for f in(-1,1): S.append(ribbon(smooth(np.array(P)*[f*r,r]+[cx,cy]),w*W,tp))
    p([(.66,-.25),(.46,-.41),(.25,-.39),(.13,-.25),(.095,-.02),(.10,.14)],1.25,(.25,.5))
    p([(.62,-.28),(.45,-.455),(.24,-.42)],1.5,(.5,.4))
    p([(.115,.14),(.175,.21),(.16,.285),(.08,.27),(.035,.315),(0,.32)],1.05,(.2,.02))
    if moonf:
        p([(.13,-.13),(.22,-.055),(.35,-.03),(.47,-.065),(.56,-.15)],1.7,(.25,.25)); p([(.17,-.20),(.33,-.285),(.52,-.21)],.7)
        for q0 in np.linspace(.2,.52,8): 
            y0=-.03-((q0-.35)/.21)**2*.075; p([(q0,y0),(q0+(q0-.32)*.16,y0+.065)],.6,(0,.7))
    else:
        p([(.125,-.09),(.20,-.175),(.335,-.215),(.47,-.17),(.565,-.075)],1.7,(.2,.2)); p([(.14,-.085),(.25,-.025),(.36,-.015),(.48,-.045),(.555,-.08)],.8); p([(.15,-.23),(.33,-.29),(.54,-.21)],.7)
        for f in(-1,1): S.append(circle(cx+f*.345*r,cy-.118*r,r*.083,W*.7)); S.append(dot(cx+f*.345*r,cy-.118*r,r*.047))
    p([(.19,.06),(.33,.10),(.48,.05)],.7,(.4,.5))
    p([(.215,.26),(.335,.36),(.375,.50)],1.0,(.35,.5)); p([(.40,.52),(.37,.63),(.26,.74)],.7,(.5,.5))
    p([(.30,.50),(.17,.518),(.07,.505),(0,.522)],1.35,(.15,0)); p([(0,.465),(.08,.435),(.17,.475),(.275,.508)],.75,(0,.4)); p([(.215,.565),(.12,.61),(0,.625)],.95,(.5,0))
    p([(0,.70),(.09,.72),(.14,.77)],.8,(0,.6))
    c.add(S,ink)
    c.add(circle(cx,cy,r,W*1.5),ink)
face(*A,R,False,K,CRM)
c.add(circle(*A,R+15,5),K)
# --- moon: halo of engraved light, crescent horn, stars
rb=np.hypot(GX-B[0],GY-B[1]); nmask=inner&night&(GY>hor(GX)+26)
c.add(circle(*B,R+4,9),CRM)
rs=np.random.RandomState(12); stars=[];pos=[]
tries=0
while len(pos)<46 and tries<9000:
    tries+=1; x,y=rs.uniform(-1200,1200),rs.uniform(30,1250)
    if abs(x)+abs(y)>D-225 or math.hypot(x-B[0],y-B[1])<R+118 or (abs(x)<470 and y<265): continue
    r=rs.choice([13,18,26,36],p=[.35,.3,.2,.15])
    if any(math.hypot(x-a,y-b)<r+s+34 for a,b,s in pos): continue
    pos.append((x,y,r))
clr=np.ones((N,N),bool)
for x,y,r in pos: clr&=np.hypot(GX-x,GY-y)>r+9
sw=noise(480,6,2)
tone=np.where(nmask&clr&(rb>R+112),(.10+.55*np.exp(-(rb-R-90)/170))+.16*(.5+.5*np.sin(rb/33+5*sw)),0)
c.add(engrave(rings(*B,R+28,1500,13),tone,13,lo=.05),CRM)
c.add([star(x,y,r,8 if r>20 else 6,.40,rs.rand()) for x,y,r in pos],CRM); c.add([dot(x,y,r*.22) for x,y,r in pos if r>20],K)
# small waves of dark light round the moon
g=[]
for i in range(48):
    a=i*2*math.pi/48; t=np.linspace(0,1,14); L=(88 if i%2 else 52); q=R+22+L*t; aa=a+(.03*np.sin(t*6) if i%2 else 0*t); g.append(ribbon(np.c_[B[0]+q*np.cos(aa),B[1]+q*np.sin(aa)],12,(0,.95)))
c.add([dot(*B,R+22)] if 0 else [],K); c.add(g,OC)
face(*B,R,True,K,CRM)
# clouds along the seam
c.add([ribbon(np.c_[xs,hor(xs)-o],w,jit=.15) for o,w in((0,9),(17,5),(30,3))],K); c.add([ribbon(np.c_[xs,hor(xs)+o],w,jit=.15) for o,w in((17,6),(32,3))],CRM)
# --- border: flames by day, moon phases by night
band=lambda k:np.vstack([edge(k,[-1024,1024],0),edge(k,[1024-116,-1024+116],116)])
for k in(0,3): c.add(poly(band(k)),CRM)
for k in(1,2): c.add(poly(band(k)),K)
fl=[];fk=[]
for k in(0,3):
    n=22
    for i in range(n):
        s=-896+1792*(i+.5)/n; w=1792/n
        P=smooth([(s-w*.48,102),(s-w*.30,66),(s-w*.10,58),(s+w*.10,34),(s+w*.12,62),(s+w*.40,72),(s+w*.48,102)],5); fk.append(poly(edge(k,P[:,0],P[:,1])))
        P=smooth([(s-w*.2,99),(s-w*.02,74),(s+w*.06,62),(s+w*.14,80),(s+w*.2,99)],5); fl.append(poly(edge(k,P[:,0]+1,P[:,1])))
c.add(fk,K); c.add(fl,OC)
mo=[];mk=[]
for k in(1,2):
    n=17
    for i in range(n):
        s=-890+1780*i/(n-1); x,y=edge(k,s,68)[0]; r=25; ph=i/(n-1)*2*math.pi
        mo.append(circle(x,y,r,3.5)); f=math.cos(ph); a=np.linspace(-math.pi/2,math.pi/2,16); sg=1 if ph<=math.pi else -1
        lit=np.vstack([np.c_[x+sg*r*np.cos(a),y+r*np.sin(a)],np.c_[x+sg*r*f*np.cos(a),y+r*np.sin(a)][::-1]])
        if 0<i<n-1: mo.append(poly(lit))
        if i<n-1: q=edge(k,s+1780/(n-1)/2,68)[0]; mo.append(star(*q,12,4,.3))
c.add(mo,CRM)
def fr(ks,d,w,col): c.add([ribbon(edge(k,np.linspace(-1024+d-w/2,1024-d+w/2,90),d),w,jit=.09) for k in ks],col)
for ks,col in(((0,3),K),((1,2),CRM)): fr(ks,20,12,col); fr(ks,108,8,col); fr(ks,120,3,col)
x,y=0,-D+82
c.add([dot(0,-D+88,17)]+[ribbon([(26*math.cos(a),-D+88+26*math.sin(a)),(40*math.cos(a),-D+88+40*math.sin(a))],8,(0,.7)) for a in np.arange(12)*math.pi/6],K)
c.save(1500)

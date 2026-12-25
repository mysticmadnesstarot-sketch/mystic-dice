from lib import *
from PIL import Image,ImageDraw
BG='#0f2420'; CR='#e6dfc3'; SG='#6f9a78'; RO='#c2566a'; MD='#2f5a4c'
c=Cloth('night-garden',BG)
im=Image.new('L',(N,N)); dr=ImageDraw.Draw(im)
def mk(P): dr.polygon([((x+D+ST)/ST,(y+D+ST)/ST) for x,y in P],fill=255)
def shp(P,col,halo=9):
    P=np.asarray(P); mk(P); d=poly(P)
    if halo: c.l.append('<path fill="%s" stroke="%s" stroke-width="%d" stroke-linejoin="round" paint-order="stroke" d="%s"/>'%(col,BG,halo*20,d))
    else: c.add(d,col)
def stem(P,w,col=SG,halo=6,tp=(0,.6)):
    P=np.asarray(P); 
    if halo: c.add(ribbon(P,w+2*halo,jit=0),BG)
    c.add(ribbon(P,w,tp),col); 
    for p in P[::3]: q=(p[0]+D+ST)/ST,(p[1]+D+ST)/ST; dr.ellipse([q[0]-3,q[1]-3,q[0]+3,q[1]+3],fill=255)
R=random.Random(9)
def leaf(x,y,a,l,w=.42,col=SG,n=6,curl=.12,half=True):
    t=np.linspace(0,1,15); h=np.sin(np.pi*t**.78)**.9*w*l*.5; cy=curl*l*np.sin(np.pi*t)*(1 if math.cos(a)>0 else -1)
    M=lambda P:rot(P,a,1,x,y); shp(M(np.vstack([np.c_[t*l,cy+h],np.c_[t*l,cy-h][::-1]])),col)
    g=[ribbon(M(np.c_[t*l*.96,cy]),l*.034,(0,.7))]
    for i in range(1,n+1):
        q=i/(n+1.3); hh=np.interp(q,t,h); y0=np.interp(q,t,cy)
        for s in(-1,1): g.append(ribbon(M(smooth([(q*l,y0),(q*l+hh*.40,y0+s*hh*.48),(q*l+hh*.62,y0+s*hh*.84)],4)),l*.020,(0,.6)))
        if half and i<n: 
            q2=q+.5/(n+1.3); h2=np.interp(q2,t,h); y2=np.interp(q2,t,cy); g.append(ribbon(M([(q2*l+h2*.25,y2+h2*.35),(q2*l+h2*.5,y2+h2*.8)]),l*.011,(.3,.5)))
    c.add(g,BG)
def fern(x,y,a,l,bend,col=SG,wid=.30,n=22):
    t=np.linspace(0,1,46); aa=a+bend*t**1.7; P=np.c_[x+np.cumsum(np.cos(aa))*l/46,y+np.cumsum(np.sin(aa))*l/46]
    stem(P,l*.022,col,4)
    for i in range(3,n+1):
        q=i/(n+1); k=int(q*45); th=aa[k]; L=l*wid*math.sin(math.pi*min(1,.18+q*.82))**.75*(1-.25*q)
        for s in(-1,1):
            b=th+s*(1.18-.35*q); u=np.linspace(0,1,9); h=np.sin(np.pi*u**.6)*L*.13; cv=-s*0+ .10*L*u**2*(-s)
            shp(rot(np.vstack([np.c_[u*L,cv+h],np.c_[u*L,cv-h][::-1]]),b,1,*P[k]),col,3); c.add(ribbon(rot(np.c_[u*L*.85,cv*.8],b,1,*P[k]),L*.035,(0,.7)),BG)
def bell(x,y,s,f,col=RO):
    M=lambda P:rot(P,f*-.42 if f else 0,s,x,y,f or 1)
    B=smooth([(-.10,0),(.10,0),(.22,.18),(.30,.50),(.36,.80),(.50,1.0),(.30,1.10),(.12,1.06),(0,1.16),(-.14,1.06),(-.32,1.08),(-.46,.98),(-.32,.78),(-.27,.48),(-.20,.18)],5,True); shp(M(B),col,5)
    th=np.c_[.33*np.cos(np.linspace(0,6.28,22)),.955+.095*np.sin(np.linspace(0,6.28,22))]; c.add(poly(M(th)),CR); c.add([dot(*M([(px,py)])[0],s*.035) for px,py in((-.17,.95),(-.05,.985),(.08,.94),(.19,.97),(-.02,.92))],RO)
    c.add([ribbon(M(smooth([(q*.35,.14),(q*.8,.45),(q*1.15,.78)],5)),s*.032,(.2,.6)) for q in(.24,.12,-.02)],BG)
    c.add(ribbon(M(smooth([(-.13,.12),(-.18,.42),(-.23,.72)],5)),s*.05,(.3,.5)),CR)
    K=smooth([(-.13,.10),(-.09,-.06),(.09,-.06),(.13,.10),(0,.17)],4,True); c.add(poly(M(K)),SG)
def foxglove(x,y,h,lean,f=1,n=13,s=80):
    P=smooth([(x,y),(x+lean*.35,y-h*.4),(x+lean*.8,y-h*.8),(x+lean*1.15,y-h)],14); stem(P,13,SG)
    for q in(.03,.10,.17,.24): 
        p=P[int(q*(len(P)-1))]
        for sd in(-1,1): leaf(*p,-math.pi/2+sd*(1.05+R.uniform(-.1,.15)),h*(.36-q*.75),.40,SG)
    for i in range(n)[::-1]:
        q=.34+.62*i/n; p=P[int(q*(len(P)-1))]; z=s*(1-.72*(i/n)**1.2); sd=1 if i%2 else -1
        if i>n-4: shp(rot(smooth([(0,0),(.2,.2),(.16,.5),(0,.62),(-.16,.5),(-.2,.2)],4,True),-sd*.7,z,*p),SG,3)
        else: bell(p[0]+sd*z*.10,p[1],z,sd)
def mushroom(x,y,s,lean=0,col=RO):
    M=lambda P:rot(P,lean,s,x,y)
    st=smooth([(-.12,0),(-.10,-.4),(-.09,-.85),(.09,-.85),(.10,-.4),(.15,0),(.05,.05),(-.05,.05)],5,True); shp(M(st),CR)
    c.add([ribbon(M([(q,-.08),(q*.8,-.62)]),s*.018,(.2,.7)) for q in(.0,.035,.065,.09)],BG)
    shp(M(smooth([(-.17,-.50),(-.10,-.60),(.10,-.60),(.19,-.49),(.10,-.44),(0,-.47),(-.10,-.44)],4,True)),CR,2)
    gill=smooth([(-.55,-.80),(-.3,-.72),(0,-.695),(.3,-.72),(.55,-.80),(0,-.90)],6,True); shp(M(gill),CR); c.add([ribbon(M([(q*.17,-.84),(q*.52,-.745-.0*abs(q)-.03*q*q)]),s*.017,(.1,.1)) for q in np.linspace(-.98,.98,21)],BG)
    cap=smooth([(-.60,-.79),(-.56,-1.02),(-.36,-1.26),(0,-1.38),(.36,-1.26),(.56,-1.02),(.60,-.79),(.32,-.85),(0,-.875),(-.32,-.85)],6,True); shp(M(cap),col,2)
    for v in np.linspace(-1,1,17):
        c.add(ribbon(M(smooth([(v*.55,-.88+.035*(1-v*v)-.02),(v*.47,-1.02-.05*(1-v*v)),(v*.30,-1.17-.08*(1-v*v))],5)),s*.03,(.05,.85)),BG)
    c.add(ribbon(M(smooth([(-.44,-1.06),(-.30,-1.21),(-.10,-1.30)],6)),s*.05,(.4,.5)),CR)
    c.add([ribbon(M(smooth([(.57-i*.05,-.83-.01*i),(.52-i*.05,-1.02-i*.012),(.40-i*.05,-1.16-i*.022)],5)),s*.017,(.2,.7)) for i in range(5)],BG)
def moonflower(x,y,r,a0=0):
    a=np.linspace(0,2*math.pi,70,endpoint=False); q=r*(1+.085*np.cos(5*(a-a0))-.03*np.cos(10*(a-a0))); shp(np.c_[x+q*np.cos(a),y+q*np.sin(a)],CR)
    g=[]
    for i in range(5):
        b=a0+i*2*math.pi/5; pr=lambda th,q:(x+q*r*math.cos(b+th),y+q*r*math.sin(b+th))
        for sg in(-1,1): g.append(ribbon(smooth([pr(sg*.36,.17),pr(sg*.13,.50),pr(0,1.0)],7),r*.028,(.1,.5)))
        for k in range(-5,6):
            th=k*.062+math.pi/5; l0=.93-.02*abs(k); g.append(ribbon([pr(th,l0),pr(th*1.0,.52+.055*abs(k)-.05*(k%2))],r*.020,(0,.85)))
        for th in(-.05,.05): g.append(ribbon([pr(th*1.6,.42),pr(th*.6,.75)],r*.012,(.3,.6)))
    c.add(g,BG); c.add(dot(x,y,r*.17),BG); c.add([dot(x+r*.09*math.cos(q),y+r*.09*math.sin(q),r*.032) for q in np.arange(5)*1.2566]+[dot(x,y,r*.03)],RO)
def heart(x,y,a,l,col=SG):
    P=smooth([(0,0),(-.10,.20),(-.02,.42),(.22,.46),(.52,.33),(.80,.14),(1.02,0),(.80,-.14),(.52,-.33),(.22,-.46),(-.02,-.42),(-.10,-.20)],5,True); M=lambda Q:rot(Q,a,l,x,y); shp(M(P),col)
    g=[ribbon(M([(0,0),(.5,0),(.92,0)]),l*.034,(0,.7))]
    for q,e in((.03,(-.02,.33)),(.05,(.20,.38)),(.20,(.42,.31)),(.38,(.60,.22)),(.56,(.76,.12))):
        for s in(-1,1): g.append(ribbon(M(smooth([(q,0),((q+e[0])/2+.05,s*e[1]*.55),(e[0],s*e[1])],4)),l*.022,(0,.6)))
    c.add(g,BG)
def bud(x,y,a,l):
    P=smooth([(0,0),(.25,.10),(.62,.17),(1.0,.0),(.62,-.17),(.25,-.10)],5,True); M=lambda Q:rot(Q,a,l,x,y); shp(M(P),CR); c.add([ribbon(M(smooth([(.3,.05*s),(.6,.09*s+.03),(.92,.01)],4)),l*.03,(.2,.3)) for s in(-1,.2,1)],BG); shp(M(smooth([(0,-.09),(.2,-.10),(.34,0),(.2,.10),(0,.09)],4,True)),SG,0)
lim=D-190
# ground: night air as fine horizontal cuts, darker round the plants
n1=noise(400,3,3); air=np.where(dia(120),.13+.10*n1+.10*(.5+.5*np.sin(GY/46+4*n1)),0)
MOONY=-860; mr=np.hypot(GX,GY-MOONY); air=np.where(mr<262,0,air+.16*np.exp(-(mr-262)/420))
air=np.where((dia(120))&(mr>262),.10+.55*np.exp(-(mr-262)/300)+.13*(.5+.5*np.sin(mr/38+3*n1)),0)
airL=engrave(rings(0,MOONY,268,2300,13,30*n1),air,13,lo=.03); c.add(airL,MD)
# moon behind the moth
q=mr/232; z=np.sqrt(np.clip(1-q*q,0,1)); mar=noise(150,33,3); mt=np.where(q<1,np.clip(.9-.55*ss(.0,.45,mar)-.25*ss(.1,.9,(GX/232+.0)),.1,.95),0)
c.add(dot(0,MOONY,256),BG); c.add(engrave(lines(-.3,7.5,z*232,.3),mt,7.5),CR); c.add(circle(0,MOONY,235,6)+circle(0,MOONY,249,2.5),CR); mk([(252*math.cos(a),MOONY+252*math.sin(a)) for a in np.linspace(0,6.28,40)])
base=lambda x:D-185-abs(x)
# back row
for f in(-1,1):
    j=lambda v:R.uniform(-v,v)
    fern(f*930,base(930)+10,-math.pi/2-f*.2+j(.05),620,-f*.85); fern(f*1120,base(1120),-math.pi/2+f*.0+j(.05),300,f*-.6,MD)
    fern(f*640,base(640)+10,-math.pi/2-f*.12+j(.04),800,-f*.65,MD); fern(f*430,base(430),-math.pi/2-f*.10+j(.04),560,-f*.8,MD)
    fern(f*250,base(250),-math.pi/2+f*.35,360,f*.9,SG)
    foxglove(f*800,base(800)+20,820+j(25),f*-70+j(12),f,14,112)
    foxglove(f*985,base(985)+20,560+j(15),f*-30,f,10,84)
    foxglove(f*575,base(575)+20,560+j(25),f*20+j(10),f,11,92)
    leaf(f*700,base(700),-math.pi/2+f*.25,310,.40); leaf(f*700,base(700),-math.pi/2-f*.45,230,.38); leaf(f*330,base(330)+10,-math.pi/2+f*.5,300,.42); leaf(f*330,base(330)+10,-math.pi/2-f*.25,320,.42)
    mushroom(f*395,base(395)-5,140,f*.06); mushroom(f*505,base(505)+5,120,f*.2); mushroom(f*705,base(705)-5,150,f*-.05); 
fern(0,base(0)-40,-math.pi/2-.55,430,-.5); fern(0,base(0)-40,-math.pi/2+.55,430,.5)
fern(0,base(0)-20,-math.pi/2,470,.0,SG,.26)
mushroom(-135,base(135)-20,205,-.1); mushroom(140,base(140)-10,250,.06); mushroom(5,base(0)-70,150,0)
# hanging vines
for f in(-1,1):
    pts=[(f*325,-915),(f*350,-880),(f*390,-840),(f*460,-780),(f*560,-660),(f*700,-560),(f*800,-420),(f*930,-330),(f*1020,-190),(f*1110,-110)]
    P=smooth([(x+R.uniform(-14,14),y+R.uniform(-14,14)) for x,y in pts],12); stem(P,11,SG)
    P2=smooth([(f*420,-810),(f*430,-690),(f*370,-590),(f*400,-480),(f*340,-390)],12); stem(P2,8); P3=smooth([(f*640,-600),(f*600,-480),(f*640,-380),(f*590,-300)],12); stem(P3,8)
    for i in range(4,len(P)-3,7):
        d=P[i+1]-P[i]; an=math.atan2(d[1],d[0]); sd=1 if (i//7)%2 else -1; heart(*P[i],an+sd*R.uniform(.8,1.2),R.uniform(120,165),SG if (i//7)%3 else MD)
    for PP in(P2,P3):
        for i in range(8,len(PP)-2,8):
            d=PP[i+1]-PP[i]; an=math.atan2(d[1],d[0]); sd=1 if (i//8)%2 else -1; heart(*PP[i],an+sd*R.uniform(.7,1.1),R.uniform(84,112))
        bud(*PP[-1],math.pi/2+R.uniform(-.3,.3),110)
        t=np.linspace(0,1,40); th=t*11; rr=34*(1-t)+3; s0=PP[len(PP)//2]; stem(np.c_[s0[0]+f*(70*t**.4)+rr*np.cos(th)*t**.3*f,s0[1]+30*t+rr*np.sin(th)*t**.3],4,SG,2,(0,.2))
    for (x,y,r) in((415,-752,112),(610,-575,136),(845,-350,124),(1030,-185,84),(420,-560,74),(640,-385,70)): moonflower(f*x+R.uniform(-8,8),y+R.uniform(-8,8),r,R.random()*2)
# snake, passing through the stems
sx=np.linspace(-760,640,240); u=(sx+760)/1400
path=smooth([(-850,400),(-740,330),(-620,390),(-530,520),(-400,610),(-250,560),(-130,440),(10,395),(130,470),(230,600),(370,640),(500,560),(560,430),(490,320),(360,300)],16)
L=np.r_[0,np.cumsum(np.hypot(*np.diff(path,axis=0).T))]; u=L/L[-1]; W=np.interp(u,[0,.12,.45,.85,.95,1],[4,36,84,76,50,46])
i0=int(len(path)*.0); T=np.gradient(path,axis=0); T/=np.hypot(*T.T)[:,None]; NN=np.c_[-T[:,1],T[:,0]]
c.add(ribbon(path,W+22,jit=0),BG); c.add(ribbon(path,W,jit=0),CR); mk(np.vstack([path+NN*W[:,None]*.6,(path-NN*W[:,None]*.6)[::-1]]))
g=[];ro=[]
S_=np.arange(50,L[-1]-60,60); f_=lambda s:np.array([np.interp(s,L,path[:,0]),np.interp(s,L,path[:,1])]); t_=lambda s:np.array([np.interp(s,L,T[:,0]),np.interp(s,L,T[:,1])])
for i,s in enumerate(S_):
    p=f_(s); t=t_(s); n=np.array([-t[1],t[0]]); w=np.interp(s,L,W)/2; k=min(29,w*.8)
    g.append(poly([p+t*k*1.0,p+n*w*.62,p-t*k*1.0,p-n*w*.62])); ro.append(poly([p+t*k*.45,p+n*w*.28,p-t*k*.45,p-n*w*.28]))
    m=s+30; p=f_(m);t=t_(m);n=np.array([-t[1],t[0]]); w=np.interp(m,L,W)/2
    for sd in(-1,1):
        g.append(poly([p+n*sd*w*.98-t*12,p+n*sd*w*.45,p+n*sd*w*.98+t*12]))
for s in np.arange(30,L[-1]-60,8.8):
    p=f_(s);t=t_(s);n=np.array([-t[1],t[0]]);w=np.interp(s,L,W)/2; g.append(ribbon([p-n*w*.98,p-n*w*.70],2.4,(0,.4)))
c.add(g,BG); c.add(ro,RO)
hx,hy=path[-1]; ha=math.atan2(T[-1][1],T[-1][0]); M=lambda P:rot(P,ha,1.4,hx,hy)
c.add([ribbon(M(smooth([(88,0),(120,4),(150,-2)],5)),5),ribbon(M(smooth([(148,-2),(162,-8),(178,-20)],4)),4,(0,.5)),ribbon(M(smooth([(148,-2),(164,2),(180,12)],4)),4,(0,.5))],RO)
shp(M(smooth([(-22,-17),(4,-25),(34,-31),(62,-23),(90,-8),(92,8),(62,23),(34,31),(4,25),(-22,17)],6,True)),CR,8)
c.add([dot(*M([(48,s*17)])[0],6.2) for s in(-1,1)]+[ribbon(M(smooth([(-10,0),(14,s*12),(40,s*7),(60,0)],5)),4,(.3,.3)) for s in(-1,1)]+[dot(*M([(82,s*4.5)])[0],2) for s in(-1,1)],BG)
# moth on the moon
def moth(x,y,s,a=0,W1=CR,W2=RO):
    bg=[];k=[];eyes=[]
    for f in(-1,1):
        T=lambda P:rot(P,a,s,x,y,f)
        up=smooth([(.05,-.12),(.35,-.52),(.78,-.78),(1.08,-.74),(1.0,-.42),(.82,-.10),(.45,.05),(.08,.06)],8,True)
        lo=smooth([(.05,.02),(.42,.05),(.74,.14),(.78,.42),(.60,.66),(.42,.60),(.34,.78),(.16,.48)],8,True)
        for w,root in((lo,np.array((.05,.05))),(up,np.array((.05,-.05)))):
            shp(T(w),W1 if w is up else W2,7); q=np.vstack([w,w[:1]]); k.append(ribbon(T(root+(q-root)*.90),s*.022)); 
            for j,m in enumerate(np.linspace(5,len(w)-7,24).astype(int)):
                k.append(ribbon(T([root+(w[m]-root)*.80,root+(w[m]-root)*(.45+.12*(j%2))]),s*.026,(0,.9)))
        eyes+=[(T([(.66,-.42)])[0],.15),(T([(.46,.32)])[0],.115)]
        ant=smooth([(.04,-.26),(.14,-.48),(.30,-.66),(.44,-.72)],8); c.add(ribbon(T(ant),s*.075,jit=0),BG); c.add([ribbon(T(ant),s*.026,(0,.5))]+[ribbon(T([ant[i],ant[i]+v]),s*.014,(0,.7)) for i in range(4,len(ant)-1,2) for v in([-.05,-.075],[.08,.02])],CR)
    c.add(k,BG)
    for q,r in eyes: r*=s; c.add(dot(*q,r*1.1),BG); c.add(circle(*q,r*.88,s*.026),CR); c.add(dot(*q,r*.56),RO); c.add(dot(*q,r*.22),CR)
    b=smooth([(0,-.32),(.08,-.22),(.11,-.05),(.09,.25),(.0,.66),(-.09,.25),(-.11,-.05),(-.08,-.22)],8,True); shp(rot(b,a,s,x,y),CR,5); c.add([ribbon(rot(smooth([(-.09,yy),(0,yy+.03),(.09,yy)],4),a,s,x,y),s*.026) for yy in np.arange(-.1,.5,.075)],BG)
moth(0,MOONY+10,196)
moth(-215,-440,72,.5,CR,SG)
# fill the gaps: seeds, sparks, small leaves
from scipy.ndimage import distance_transform_edt as edt
occ=np.array(im)>0; dt=edt(~occ)*ST; dt=np.minimum(dt,(D-190-(np.abs(GX)+np.abs(GY)))*.707)
rs=np.random.RandomState(2); f1=[];f2=[]
cen=lambda x,y:(x/560)**2+((y-20)/330)**2<1
ncen=0
for i in range(9000):
    x,y=rs.uniform(-1250,1250,2); d=samp(dt,x,y)
    if d<44 or ncen>=44: continue
    ncen+=1; r=min(d*.5,rs.choice([10,16,27],p=[.45,.35,.2])); f1.append(star(x,y,r,8 if r>14 else 4,.3,rs.rand())); rad=r+56
    if 1: pass
    elif d<17: continue
    elif cen(x,y):
        if ncen>46 or d<50: continue
        ncen+=1; r=rs.choice([4,6,11]); f1.append(dot(x,y,r) if r<10 else star(x,y,15,4,.28)); rad=42
    elif d>40 and rs.rand()<.5: r=min(d*.62,34); f1.append(star(x,y,r,8,.30,rs.rand())); rad=r+12
    else: r=min(d*.33,rs.uniform(4,9)); (f1 if rs.rand()<.6 else f2).append(dot(x,y,r)); rad=r+9
    dt=np.minimum(dt,np.hypot(GX-x,GY-y)-rad)if 0 else dt
    a=int((y+D+ST)/ST);b=int((x+D+ST)/ST);k=int((rad+130)/ST); sl=np.s_[max(0,a-k):a+k,max(0,b-k):b+k]; dt[sl]=np.minimum(dt[sl],np.hypot(GX[sl]-x,GY[sl]-y)-rad)
c.add([z for z in f1],CR); c.add(f2,RO)
# border: a clipped hedge of leaves and berries
c.add([poly(np.vstack([edge(k,[-1024,1024],0),edge(k,[1024-126,-1024+126],126)])) for k in range(4)],BG)
b=[];be=[];bv=[]
for k in range(4):
    P=np.linspace(-900,900,240); wv=70+13*np.sin(P*2*math.pi/120); b.append(ribbon(edge(k,P,wv),5))
    for i,s in enumerate(np.arange(-885,886,30)):
        up=1 if i%2 else -1; e=lambda Q:edge(k,s+np.asarray(Q)[:,0],70+13*math.sin(s*2*math.pi/120)+np.asarray(Q)[:,1])
        t=np.linspace(0,1,9); h=np.sin(np.pi*t**.8)*8; Q=np.vstack([np.c_[t*38,t*up*25+h],np.c_[t*38,t*up*25-h][::-1]]); b.append(poly(e(Q))); bv.append(ribbon(e([(4,up*2.6),(20,up*13),(32,up*21)]),2.4))
        if i%4==1: be.append(dot(*e([(6,-up*22)])[0],7))
c.add(b,SG);c.add(bv,BG);c.add(be,RO)
c.add(frame(18,8)+frame(118,6),CR); c.add(frame(30,2.5),SG)
c.save(1300)

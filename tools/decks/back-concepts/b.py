import sys; sys.path.insert(0,'/tmp/br/mats2/w')
from lib import *
from scipy.ndimage import gaussian_filter
import random
class Back:
    """art for the upper half; the lower half is the same art turned 180 degrees"""
    def __init__(s,n,wmm,hmm,bg): s.n=n;s.w=wmm*14;s.h=hmm*14;s.bg=bg;s.l=[]
    def add(s,d,c,halo=0,hc=None): s.l.append('<path fill="%s"%s d="%s"/>'%(c,' stroke="%s" stroke-width="%d" stroke-linejoin="round" paint-order="stroke"'%(hc or s.bg,halo*20) if halo else '',d if isinstance(d,str) else ''.join(d)))
    def save(s):
        w,h=s.w,s.h
        o='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="%g" height="%g" viewBox="%g %g %g %g"><defs><clipPath id="c"><rect shape-rendering="crispEdges" x="%g" y="%g" width="%g" height="%g"/></clipPath><g id="h" clip-path="url(#c)" opacity=".999"><g transform="scale(.1)">%s</g></g></defs><rect x="%g" y="%g" width="%g" height="%g" fill="%s"/><use xlink:href="#h"/><use xlink:href="#h" transform="rotate(180)"/></svg>'%(w,h,-w/2,-h/2,w,h,-w/2-50,-h/2-50,w+100,h/2+52,'\n'.join(s.l),-w/2-50,-h/2-50,w+100,h+100,s.bg)
        open('/tmp/br/backs2/%s.svg'%s.n,'w').write(o); print(s.n,len(o)//1024,'KB')
def dot(x,y,r):
    n=8 if r<8 else 16 if r<25 else 32 if r<60 else 120
    a=np.linspace(0,2*math.pi,n,endpoint=False)+.1; return poly(np.c_[x+r*np.cos(a),y+r*np.sin(a)])
def box(x0,y0,x1,y1): return poly([(x0,y0),(x1,y0),(x1,y1),(x0,y1)])
def rband(w,h,a,b): # rectangular ring as 4 strips
    return box(-w+a,-h+a,w-a,-h+b)+box(-w+a,-h+a,-w+b,h)+box(w-b,-h+a,w-a,h)

def tres():
    IV='#f3ead3';BL='#1d3f94';DB='#13265c';GO='#c99a35';RE='#b5342b';WH='#fbf6e8'
    b=Back('tres-riches-heures',70,103,IV); rn=random.Random(3); R=360
    # ivy rinceaux on vellum
    def vine(P,f):
        P=[(x*.87 if y<-130 else x*.905,y*.925) for x,y in P]; q=smooth(P,16); b.add(ribbon(q,6,(0,.3)),BL)
        for i in range(5,len(q)-2,8):
            d=q[i+1]-q[i];a=math.atan2(d[1],d[0]);s=1 if (i//8)%2 else -1
            if abs(q[i][0]+34*math.cos(a+s*1.2)*2.0)>418: s=-s
            if abs(q[i][0]+72*math.cos(a+s*1.2))>424 or math.hypot(*(q[i]+66*np.array([math.cos(a+s*1.2),math.sin(a+s*1.2)])))<374: continue
            e=[q[i],q[i]+18*np.array([math.cos(a+s*.7),math.sin(a+s*.7)]),q[i]+34*np.array([math.cos(a+s*1.2),math.sin(a+s*1.2)])]
            b.add(ribbon(smooth(e,5),3.5),BL); k=(i//8)%3
            if k==2: b.add([dot(*(e[2]+9*np.array([math.cos(t),math.sin(t)])),7) for t in np.arange(5)*1.2566],RE); b.add(dot(*e[2],5),GO)
            else:
                L=smooth([(0,-4),(8,-15),(14,-10),(22,-15),(26,-6),(38,0),(26,6),(22,15),(14,10),(8,15),(0,4)],4,True); L=rot(L,a+s*1.2,1,*e[2]); b.add(poly(L),GO if k else BL); b.add(ribbon(rot([(2,0),(30,0)],a+s*1.2,1,*e[2]),2),IV)
            p=q[i]-30*np.array([math.cos(a+s*1.4),math.sin(a+s*1.4)]); (b.add(dot(*p,6.5),GO) if abs(p[0])<422 and math.hypot(*p)>384 else 0); 
    for f in(-1,1):
        vine([(f*455,0),(f*448,-90),(f*425,-200),(f*400,-300),(f*330,-375),(f*300,-450),(f*350,-520),(f*430,-500),(f*425,-430),(f*385,-440)],f)
        vine([(f*300,-450),(f*268,-540),(f*300,-620),(f*390,-645),(f*445,-590),(f*410,-560)],f)
    # castle on the rim of heaven
    st=[];ro=[];ln=[];wi=[];go=[]
    def tower(x,w,y0,y1,rh,cr=True):
        st.append(box(x-w/2,y1,x+w/2,y0))
        ln.extend(ribbon([(x+w/2-4-j*w*.09,y1+6),(x+w/2-4-j*w*.09,y0)],3.4-.7*j,jit=.2) for j in range(4)); ln.append(ribbon([(x-w/2,y0),(x-w/2,y1)],4))
        o=w*.66; st.append(box(x-o,y1-20,x+o,y1)); ln.append(ribbon([(x-o,y1),(x+o,y1)],5)); 
        for i in range(4): st.append(box(x-o+i*2*o/3.6,y1-32,x-o+i*2*o/3.6+o*.32,y1-18))
        P=[(x-w*.5,y1-24),(x,y1-24-rh),(x+w*.5,y1-24)]; ro.append(poly(P)); ln.append(poly([(x+w*.12,y1-24),(x,y1-24-rh),(x+w*.5,y1-24)])) 
        go.append(ribbon([(x,y1-20-rh),(x,y1-50-rh)],4)); go.append(dot(x,y1-52-rh,6.5))
        for yy in np.arange(y1+22,y0-30,52): wi.append(poly(smooth([(x-6,yy+24),(x-6,yy+8),(x,yy),(x+6,yy+8),(x+6,yy+24)],3)))
    for x,w,y1,rh in((-150,46,-418,66),(150,46,-418,66),(-88,50,-462,74),(88,50,-462,74),(0,80,-505,88)): tower(x,w,-300,y1,rh)
    st.append(box(-185,-388,185,-290)); 
    for i in range(12): st.append(box(-185+i*31.8,-402,-185+i*31.8+19,-386))
    b.add(st,WH,7,DB); b.add(st,WH); b.add(ro,BL,4,DB); b.add(ln,DB); b.add(wi,DB); b.add(go,GO)
    # heavens
    b.add(dot(0,0,R+8),DB); b.add(dot(0,0,R),GO); b.add(dot(0,0,R-12),BL)
    tone=np.where(RR<R-12,.30+.34*ss(150,360,RR),0); b.add(engrave(rings(0,0,218,R-14,9),np.where(RR>214,tone,0),9),DB)
    b.add(circle(0,0,296,6)+circle(0,0,212,8),GO); 
    b.add([star(324*math.cos(a),324*math.sin(a),19 if i%2 else 12,8 if i%2 else 4,.36,a) for i,a in enumerate(np.arange(36)*math.pi/18)],GO)
    for i in range(12):
        a=(i+.5)*math.pi/6;x,y=254*math.cos(a),254*math.sin(a); r=27; b.add(dot(x,y,r+5),DB); 
        ph=(i%6)/5; t=np.linspace(-math.pi/2,math.pi/2,18); f=1-2*ph
        b.add(poly(rot(np.vstack([np.c_[r*np.cos(t),r*np.sin(t)],np.c_[r*f*np.cos(t),r*np.sin(t)][::-1]]) if ph>0 else np.c_[r*np.cos(t),r*np.sin(t)]*[.45,1],a,1,x,y)),WH); b.add(circle(x,y,r,3),GO)
    b.add([ribbon([(216*math.cos(a),216*math.sin(a)),(292*math.cos(a),292*math.sin(a))],3) for a in np.arange(12)*math.pi/6],GO)
    b.add(dot(0,0,206),WH); b.add(dot(0,0,196),RE)
    for i in range(32):
        a=i*math.pi/16
        if i%2==0: b.add(poly([(math.cos(a+s)*q,math.sin(a+s)*q) for s,q in((-.11,96),(0,190),(.11,96))]),GO)
        else:
            t=np.linspace(0,1,18);q=90+90*t;aa=a+.06*np.sin(t*7); b.add(ribbon(np.c_[q*np.cos(aa),q*np.sin(aa)],17,(0,.9)),WH)
    b.add(dot(0,0,100),RE);b.add(dot(0,0,92),GO); b.add([star(0,0,78,16,.55)],WH); b.add(dot(0,0,30),BL); b.add(dot(0,0,13),GO)
    w,h=b.w/2,b.h/2; b.add(rband(w,h,-50,34),BL); b.add(rband(w,h,46,51),GO); b.save()

def borb():
    AM='#dcc18c';K='#1f1a17';TE='#1f7f78';RE='#b3311f';OC='#e0a02c';CR='#f3e7c8'
    b=Back('borbonicus',85,90,AM); w,h=b.w/2,b.h/2; rs=np.random.RandomState(4); f=[]
    for i in range(420):
        x,y=rs.uniform(-w,w),rs.uniform(-h,0); l=rs.uniform(30,110); a=rs.normal(0,.25); t=np.linspace(-1,1,7); f.append(ribbon(np.c_[x+t*l*.5,y+a*t*l*.5+6*np.sin(t*2+i)],rs.uniform(1.2,2.6),(.4,.4)))
    b.add(f,'#c5a468')
    O=lambda P,c,k=7: (b.add(poly(P),c,k/2+0,K))
    def feather(a,L,wd,c,c2,x0=0,y0=-40,r0=120,curl=0):
        t=np.linspace(0,1,24); hw=wd*np.minimum(1,t/.25)**.5*np.where(t>.82,np.sqrt(np.clip(1-((t-.82)/.18)**2,0,1)),1)*(.62+.38*t); y=-(r0+t*(L-r0)); cx=curl*(t**2.4)*L*.10
        P=np.vstack([np.c_[cx+hw,y],np.c_[cx-hw,y][::-1]]); M=lambda Q:rot(Q,a,1,x0,y0); b.add(poly(M(P)),c,4.5,K)
        # tip eye and barbs
        tt=np.linspace(0,2*math.pi,22); ey=-(r0+.86*(L-r0)); b.add(poly(M(np.c_[cx[-4]+wd*.50*np.cos(tt),ey+wd*.62*np.sin(tt)])),c2,2.5,K)
        g=[ribbon(M(np.c_[cx,y][:19]),6,jit=.1)]
        for i in range(4,19,2):
            for s in(-1,1): g.append(ribbon(M([(cx[i]+s*3,y[i]),(cx[i]+s*hw[i]*.86,y[i]-15)]),3.4,(0,.4)))
        b.add(g,K)
    n=11
    for i in list(range(0,n,2))+list(range(1,n,2)):
        u=i/(n-1)*2-1; feather(u*1.30,(462 if i%2==0 else 408)+58*abs(u)*(1 if abs(u)>.5 else 0),41,TE,OC if i%2==0 else RE,curl=u)
    for i in range(12): u=(i+.5)/12*2-1; feather(u*1.36,300,27,RE,CR,r0=100)
    # half rosette of the headdress
    for r,c in((178,OC),(146,CR),(118,TE)):
        a=np.linspace(math.pi,2*math.pi,50); b.add(poly(np.vstack([np.c_[r*np.cos(a)*1.25,-40+r*np.sin(a)],[r*1.25,40],[-r*1.25,40]])),c,3.8,K)
    b.add([dot(162*1.25*math.cos(a),-40+162*math.sin(a),9.5) for a in np.linspace(math.pi+.1,2*math.pi-.1,17)],K)
    ear=smooth([(0,0),(-34,-26),(-42,-74),(-24,-116),(0,-130),(24,-116),(42,-74),(34,-26)],7,True)*[.78,.62]
    for x in(-86,0,86):
        for s in(-1,1): b.add(poly(smooth([(x,-52),(x+s*42,-66),(x+s*40,-108),(x+s*24,-126),(x+s*18,-86)],6,True)),CR if 0 else '#6d9a3a',2.8,K)
        b.add(poly(ear*.92+[x,-56]),OC,2.8,K)
        g=[]
        for rw in range(5):
            for cc in(-1,0,1): g.append(circle(x+cc*13*(1-.09*rw),-70-rw*11.5,5.2,2.2))
        b.add(g,K)
    # the thirteen-day count
    b.add(box(-w-50,-56,w+50,56),K); b.add(box(-w-50,-47,w+50,47),RE)
    xs=np.linspace(-6,6,13)*82
    for x in xs: b.add(dot(x,0,34),K); b.add(dot(x,0,29),CR); b.add(circle(x,0,16,5),K); b.add(dot(x,0,9),TE)
    # stepped edge at the ends of the card
    b.add(box(-w-50,-h-50,w+50,-h+42),K)
    for i in range(-6,7):
        x=i*112; P=[(x-56,-h+42),(x-56,-h+58),(x-38,-h+58),(x-38,-h+76),(x-19,-h+76),(x-19,-h+94),(x+19,-h+94),(x+19,-h+76),(x+38,-h+76),(x+38,-h+58),(x+56,-h+58),(x+56,-h+42)]
        b.add(poly(P),TE if i%2 else RE,2.6,K)
    b.add(box(-w-50,-h-50,w+50,-h+36),OC); b.add(box(-w-50,-h+34,w+50,-h+44),K); b.save()

def leiden():
    BL='#1f3f73';DB='#142a52';OR='#d9602a';GO='#dda73f';CR='#efe0bd';K='#1a1c2c';GR='#8fae9a'
    b=Back('leiden-aratea',78,90,BL); w,h=b.w/2,b.h/2
    n1=noise(300,5,3); t=np.where((np.abs(GX)<w)&(GY<6)&(GY>-h),np.clip(.30+.34*n1+.22*ss(180,650,RR),.06,.7),0)
    b.add(engrave(lines(.06,9,wav=7,ext=900,step=9),t,9,lo=.08,jit=.12),DB)
    # interlaced serpents: strand A and its half-turn twin
    P=smooth([(-92,418),(-105,375),(-150,325),(-192,262),(-215,140),(-205,0),(-150,-130),(0,-245),(150,-330),(205,-405),(150,-478),(40,-470),(5,-405)],22)
    L=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; s=np.arange(0,L[-1],7.); P=np.c_[np.interp(s,L,P[:,0]),np.interp(s,L,P[:,1])]
    for _ in range(4): P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4
    u=np.linspace(0,1,len(P)); W=np.interp(u,[0,.10,.36,.75,.93,1],[5,24,43,44,30,27]); T=np.gradient(P,axis=0);T/=np.hypot(*T.T)[:,None];Nn=np.c_[-T[:,1],T[:,0]]
    def strand(P,T,Nn,fl,m,col):
        q=P[m];ww=W[m]
        if len(q)<4: return
        b.add(ribbon(q,2*ww+24,jit=0),DB); b.add(ribbon(q,2*ww+9,jit=0),K); b.add(ribbon(q,2*ww,jit=0),col)
        nn,tt=Nn[m],T[m]; side=fl
        b.add(poly(np.vstack([q+nn*(side*ww*.98)[:,None],(q+nn*(side*ww*.36)[:,None])[::-1]])),CR)
        g=[];v=np.linspace(-.36,1,9)
        for i in range(1,len(q)-1):
            c_=-side*v*ww[i]; pt=q[i]+nn[i]*c_[:,None]+tt[i]*(np.sqrt(1-v*v*.95)*ww[i]*.42)[:,None]
            if i%2: g.append(ribbon(pt,np.linspace(1.4,5.2,9),(.1,0)))
            if i%3==0: vv=np.linspace(.38,.96,4); g.append(ribbon(q[i]+nn[i]*(side*vv*ww[i])[:,None],3))
        g.append(ribbon(q+nn*(side*ww*.36)[:,None],4)); b.add(g,K)
        b.add([star(*(q[i]-nn[i]*side*ww[i]*.36),17,8,.42) for i in range(11,len(q)-9,17) if ww[i]>22],GO,2.5,K)
    ids=np.arange(len(P))
    A=(P,T,Nn,1); Bq=(-P,-T,Nn*-1,1)
    # upper half only: A passes over at the upper crossing, its twin beneath (and the reverse below)
    strand(*Bq,ids[-P[:,1]<60],OR); strand(*A,ids[P[:,1]<60],OR)
    # head of A: Carolingian dragon-snake with comb and beard
    hx,hy=P[-1];a=math.atan2(T[-1][1],T[-1][0]); M=lambda Q,f=-1:rot(Q,a,1.25,hx,hy,1)
    b.add(ribbon(M(smooth([(84,4),(108,12),(126,0),(142,10)],6)),7,(0,.5)),CR,2.5,K)
    b.add(poly(M(smooth([(0,-26),(-18,-58),(12,-46),(22,-66),(40,-44),(58,-54),(52,-22)],5,True))),GO,3,K)
    b.add(poly(M(smooth([(-10,-26),(24,-36),(58,-28),(96,-14),(104,2),(70,10),(94,18),(84,30),(48,30),(16,28),(-10,26)],6,True))),OR,4,K)
    b.add(ribbon(M(smooth([(102,3),(74,8),(44,4)],5)),6,(0,.5)),K); b.add(dot(*M([(46,-13)])[0],12),CR,2,K); b.add(dot(*M([(49,-12)])[0],5),K)
    b.add([ribbon(M(smooth([(30+i*13,28),(26+i*13,44),(34+i*13,56)],5)),6,(0,.6)) for i in range(3)],GO)
    # gold stars on the night
    for x,y,r in((0,0,58),(-395,-390,30),(-330,-190,24),(-405,-70,18),(-250,-455,20),(-110,-385,24),(345,-250,28),(405,-430,22),(300,-90,20),(-300,-320,14),(420,-130,14),(330,-480,14),(-425,-250,13),(-95,-500,13),(95,-85,16),(-70,-105,12),(290,-350,13)): b.add(star(x,y,r,8,.38),GO,3,K); 
    b.add(dot(0,0,14),OR)
    b.add(rband(w,h,-50,62),OR); b.add(rband(w,h,46,50),CR); b.add(rband(w,h,62,71),K); b.add(rband(w,h,71,79),GO)
    tk=[]
    rng=np.random.RandomState(2)
    for x in np.arange(-w+50,w,7): tk.append(ribbon([(x,-h-2),(x+2,-h+rng.uniform(12,30))],2.4,(0,.5)))
    for y in np.arange(-h+20,8,7):
        for s_ in(-1,1): tk.append(ribbon([(s_*(w+2),y),(s_*(w-rng.uniform(12,30)),y+2)],2.4,(0,.5)))
    b.add(tk,'#9c3514'); b.save()

def dore():
    PA='#ebe4d3';K='#1b222d';OL='#6f7440'
    b=Back('dore-bible',78,98,PA); w,h=b.w/2,b.h/2; rs=np.random.RandomState(9)
    # billowing storm, opening on light
    H=np.zeros((N,N)); el=lambda x,y:math.hypot(x/330.,y/455.)
    n1=noise(260,3,3)
    for i in range(620):
        x,y=rs.uniform(-w-60,w+60),rs.uniform(-h-60,90); e=el(x,y)
        if e<1.02: continue
        r=rs.uniform(48,92)*(1+.75*min(1,(e-1)*1.1)); lift=95*min(1.4,(e-1)*1.6)
        a=max(0,int((y-r+D+ST)/ST));c_=max(0,int((x-r+D+ST)/ST));k=int(2*r/ST)+1; sl=np.s_[a:a+k,c_:c_+k]
        q=((GX[sl]-x)**2+(GY[sl]-y)**2)/r**2; H[sl]=np.maximum(H[sl],np.where(q<1,np.sqrt(np.clip(1-q,0,1))*r*.8+lift,0))
    cl=H>0; Hs=gaussian_filter(H,1.6)
    gy,gx=np.gradient(Hs,ST); d=np.maximum(RR,1); lit=np.clip((gx*GX/d+gy*GY/d)*.62+.30,0,1)   # lit from the opening
    E=np.hypot(GX/330,GY/455); tone=np.where(cl,np.clip(1.02-1.05*lit+.55*ss(1.0,1.6,E)-.30*(1-ss(1,1.3,E)),.05,.95),0)*(GY<8)
    b.add(engrave(lines(.0,8.2,Hs,.62,ext=760,step=6.5),tone,8.2,lo=.09,hi=.95,jit=.06),K)
    
    # rays through the break
    ray=np.where((~cl)&(RR>150)&(GY<8),.08+.42*ss(.45,1.1,E)*(.45+.55*np.sin(TH*18)**2),0)
    b.add(engrave(spokes(0,0,150,560,144,step=8),ray*(RR/330),13,lo=.035,jit=.1),K)
    # olive sprig: one S-shaped branch, its own twin when turned
    st=smooth([(0,0),(78,-72),(100,-180),(40,-285),(-70,-335)],14); st=np.vstack([-st[::-1],st[1:]])
    hs=lambda d,c,k=6:b.add(d,c,k,PA)
    hs(ribbon(st,np.interp(np.linspace(0,1,len(st)),[0,.5,1],[7,18,7])),K)
    lv=[];vn=[];ol=[]
    n=len(st)
    for i in range(n//2+2,n-1,7):
        T=st[min(n-1,i+1)]-st[i-1];a=math.atan2(T[1],T[0]);z=150*(1-.35*(i-n/2)/(n/2))
        for s in(-1,1):
            for tw in(1,-1):
                p=st[i]*tw; aa=a+s*(.72)+(math.pi if tw<0 else 0); t=np.linspace(0,1,14); hh=np.sin(np.pi*t**.85)*z*.15; cv=s*.10*z*np.sin(np.pi*t)
                M=lambda Q:rot(Q,aa,1,*p); hs(poly(M(np.vstack([np.c_[t*z,cv+hh],np.c_[t*z,cv-hh][::-1]]))),K)
                b.add(poly(M(np.vstack([np.c_[t*z,cv+hh*.72],np.c_[t*z,cv+hh*.12][::-1]]))),OL)
                b.add([ribbon(M([(q*z,np.interp(q,t,cv-hh*.15)),((q+.10)*z,np.interp(q,t,cv-hh*.85))]),2.4) for q in np.arange(.14,.84,.09)],PA)
    b.add(ribbon(st,np.interp(np.linspace(0,1,len(st)),[0,.5,1],[6,15,6])),K)
    for i,s in((n//2+7,1),(n//2+19,-1),(n//2+31,1),(n//2+43,-1)):
        T=st[i+1]-st[i];T=T/np.hypot(*T);nn=np.array([-T[1],T[0]])*s
        for tw in(1,-1):
            p=(st[i]+nn*36)*tw; hs(ribbon([st[i]*tw,p],4),K); aa=np.linspace(0,6.28,26); hs(poly(rot(np.c_[21*np.cos(aa),15*np.sin(aa)],math.atan2(nn[1],nn[0]),1,*p)),OL); b.add(ribbon(rot(np.c_[21*np.cos(aa),15*np.sin(aa)],math.atan2(nn[1],nn[0]),1,*p),4),K); b.add(dot(p[0]-5,p[1]-5,4),PA)
    b.save()

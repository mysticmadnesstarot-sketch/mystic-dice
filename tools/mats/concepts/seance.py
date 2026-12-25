from lib import *
BONE='#e9dcc0'; GOLD='#b98d3e'; BG='#241019'
c=Cloth('seance',BG)
# four sitters, one per side, hands flat on the table
occ=np.zeros((N,N),bool); tone=np.zeros((N,N)); Hs=np.zeros((N,N)); outl=[]; extra=[]; cuffs=[]
S=325
GH=np.zeros((N,N)); GT=np.zeros((N,N)); GM=np.zeros((N,N),bool); ghostL=[]
for k in range(4):
    a=k*math.pi/2+math.pi/4   # direction outwards normal of side: up rotated by a
    for f in (-1,1):
        off=a+f*math.radians(23.3); r0=676
        cx,cy=r0*math.sin(off),-r0*math.cos(off)
        th=off+math.pi - f*math.radians(6)
        dx,dy=GX-cx,GY-cy; X=(dx*math.cos(-th)-dy*math.sin(-th))/S*(-f); Y=(dx*math.sin(-th)+dy*math.cos(-th))/S
        # fingers point to centre; thumbs together
        sd,H,ff,tt=hand(X,Y)
        near=sd<.06
        cuff=Y>.74
        m=(sd<0)&~cuff
        ghost=(k==0)
        if not ghost: occ|=(sd<.028)&(Y<1.3)
        sh=shade(H*S,1.5,lx=-.5,ly=-.7)
        t=np.clip(1.02-1.12*sh,0.05,.85)
        if ghost:
            fade=1-ss(.45,1.0,Y); mm=(sd<0); GH=np.where(mm,H*S*fade,GH); GT=np.where(mm,(.13+.95*sh**1.7)*fade,GT); GM|=mm&(fade>.02)
            ghostL.append(contour(np.where((sd<.1)&(Y<.62),sd,1),0,w=4.6)); continue
        tone=np.where(m,.13+.0*t+t*.95,tone); Hs=np.where(m,H*S,Hs)
        F=np.where(cuff,1,sd); F=np.where(near|(sd<.1),F,1)
        outl.append(contour(F,0,w=6.5))
        T=lambda P:rot(np.asarray(P,float),th,S,cx,cy,flip=-f)
        # nails, knuckles, tendons
        for nm,(pts,rad) in list(FING.items())+[('thumb',THUMB)]:
            p=np.array(pts); d=p[-1]-p[-2]; an=math.atan2(d[1],d[0]); r=rad[-1]
            aa=np.linspace(0,2*math.pi,22); nx=r*1.0*np.sign(np.cos(aa))*np.abs(np.cos(aa))**.8; ny=r*.66*np.sin(aa)
            q=np.c_[p[-1][0]+(nx+.012)*math.cos(an)-ny*math.sin(an),p[-1][1]+(nx+.012)*math.sin(an)+ny*math.cos(an)]
            extra.append(ribbon(T(q),3.6))
            for j in ((1,2) if nm!='thumb' else (2,)):
                for o in (-.012,.012):
                    u=d/np.hypot(*d); nn=np.array([-u[1],u[0]]); b=p[j]+u*o*1.6; w=rad[j]*(.55-abs(o)*9)
                    s=np.linspace(-1,1,9)[:,None]; extra.append(ribbon(T(b+nn*w*s+u*.022*(1-s**2)*-.0),2.6,(.4,.4)))
            if nm!='thumb':
                extra.append(ribbon(T(smooth([p[0]+[0,.06],p[0]*[.75,1]+[0,.24],p[0]*[.5,1]+[0,.42]])),3.2,(.4,.6)))
        # lace cuff: scalloped tiers
        for tier,(yy,hw) in enumerate(((.72,.31),(.80,.345),(.89,.38),(.98,.41))):
            n=9; 
            for i in range(n):
                u=(i+.5)/n*2-1; x=u*hw; y=yy-.03*(1-u*u)+.0
                aa=np.linspace(math.pi,2*math.pi,12); r=hw/n*1.02
                sc=np.c_[x+r*np.cos(aa),y+r*1.35*np.sin(aa)]
                P=T(np.vstack([sc,[x+r,y+.1],[x-r,y+.1]])); cuffs.append((poly(P),ribbon(T(sc),5),dot(*T([[x,y-.012]])[0],4.6),ribbon(T([[x,y+.02],[x*1.02,y+.09]]),3)))
        occ|=(np.abs(X)<.42+(Y-.8)*.1)&(Y>.68)&(Y<1.6)
# smoke
n1=noise(420,3,3); n2=noise(300,9,3); n3=noise(900,14,2)
g=ss(30,420,RR)
disp=g*(60*n1+30*np.sin(3*TH+RR/160+n3*3))
sm=.5+.5*np.sin((RR+190*n1+60*np.sin(3*TH+RR/200))/58+2.4*n2)
base=np.where(dia(112),.16+(.10+.50*ss(200,640,RR))*sm**1.6,0)
E_mask=~occ
for x,y in [(0,-1075),(1050,0),(0,1075),(-1050,0)]: E_mask&=np.hypot(GX-x,(GY-y)*(1.25 if y<0 else 1))>(168 if x or y>0 else 0)
E_mask&=~((np.abs(GX)<205)&(GY<-885+np.abs(GX)*.12)&(GY>-1190-np.abs(GX)*.1)&(np.abs(GX)>-1)) if 0 else ~(np.hypot(GX/1.12,GY+1050)<172)
from scipy.ndimage import distance_transform_edt as edt
gd=edt(~(GM&(GT>.02)))*ST; base*=np.where(gd>0,.25+.75*ss(0,75,gd),1)
base=np.where(GM&(GT>.02),np.maximum(GT,.0),base*np.where(GM,.0+1,1))
c.add(engrave(rings(0,0,16,1330,12.5,disp+GH*.42),base*E_mask,12.5,lo=.07,hi=.9),GOLD)
c.add(ghostL,GOLD)
c.add(engrave(lines(.25,7.2,Hs,.55),tone,7.2,lo=.10),BONE); c.add(outl,BONE); c.add(extra,BONE)
for a,b,d,e in cuffs[::-1]: c.add(a,BG); c.add(b+d+e,BONE)
# moth
def moth(x,y,s,a=0):
    g=[];k=[];bg=[]
    for f in(-1,1):
        T=lambda P:rot(P,a,s,x,y,f)
        up=smooth([(.05,-.12),(.35,-.52),(.78,-.78),(1.08,-.74),(1.0,-.42),(.82,-.10),(.45,.05),(.08,.06)],8,True)
        lo=smooth([(.05,.02),(.42,.05),(.74,.14),(.78,.42),(.60,.66),(.42,.60),(.34,.78),(.16,.48)],8,True)
        for w,root in((lo,(.05,.05)),(up,(.05,-.05))):
            bg.append(poly(T(w))); k.append(ribbon(T(np.vstack([w,w[:1]])),s*.03))
            root=np.array(root)
            for q in(.90,.82): k.append(ribbon(T(root+(np.vstack([w,w[:1]])-root)*q),s*.012))
            i=np.linspace(6,len(w)-8,26).astype(int)
            for j,m in enumerate(i):
                e=root+(w[m]-root)*.80; b=root+(w[m]-root)*(.36+.1*(j%2))
                k.append(ribbon(T(np.linspace(e,b,8)),s*.024,(0,.9)))
                k.append(ribbon(T([root+(w[m]-root)*.99,root+(w[m]-root)*.915]),s*.02))
        for (ex,ey,r) in((.66,-.42,.135),(.46,.32,.105)):
            q=T([(ex,ey)])[0]; bg.append(''); g+= [(q,r)]
            k.append(('eye',q,r))
        ant=smooth([(.04,-.26),(.14,-.48),(.30,-.66),(.44,-.72)],8); k.append(ribbon(T(ant),s*.022,(0,.5)))
        for i in range(4,len(ant)-1,2):
            k.append(ribbon(T([ant[i],ant[i]+[-.05,-.075]]),s*.012,(0,.7)));k.append(ribbon(T([ant[i],ant[i]+[.08,.02]]),s*.012,(0,.7)))
    c.add(bg,BG); c.add([z for z in k if isinstance(z,str)],BONE)
    for q,r in g:
        r*=s; c.add(dot(*q,r*1.12),BG); c.add(circle(*q,r,s*.025)+circle(*q,r*.72,s*.014),BONE); c.add(dot(*q,r*.55),GOLD); c.add(dot(*q,r*.24),BG)
    T=lambda P:rot(P,a,s,x,y); body=smooth([(0,-.30),(.075,-.22),(.10,-.05),(.085,.25),(.0,.62),(-.085,.25),(-.10,-.05),(-.075,-.22)],8,True)
    c.add(poly(T(body)),BONE); c.add([ribbon(T(smooth([(-.09,yy),(0,yy+.03),(.09,yy)],4)),s*.022) for yy in np.arange(-.1,.5,.075)],BG)
def medal(x,y,r):
    c.add(dot(x,y,r),BG); c.add(circle(x,y,r-6,7)+circle(x,y,r-20,2.5),GOLD)
moth(0,-1035,185)
# candles at the foot: a lit taper, side points: keyholes with an eye of light
def candle(x,y,s):
    fl=smooth([(0,-1.0),(.13,-.72),(.17,-.52),(.10,-.36),(0,-.31),(-.10,-.36),(-.17,-.52),(-.10,-.74)],8,True)
    T=lambda P:rot(P,0,s,x,y)
    rays=[]
    for i in range(40):
        a=-math.pi/2+(i-19.5)*.142; r0=.42;r1=.62+.16*(i%2)+.05*(i%3)
        rays.append(ribbon(T([(math.cos(a)*r0,-.6+math.sin(a)*r0),(math.cos(a)*r1,-.6+math.sin(a)*r1)]),s*.022,(0,.8)))
    c.add(rays,GOLD); c.add(poly(T(fl)),BONE); c.add(poly(T(np.array([0,-.44])+(fl-[0,-.5])*.45)),GOLD); c.add(ribbon(T([(0,-.42),(.01,-.24)]),s*.03),BG)
    b=[(-.15,-.24),(.15,-.25),(.155,.55),(-.155,.55)]; c.add(poly(T(b)),BONE)
    c.add([ribbon(T([(.15-j*.028,-.2+.06*j),(.15-j*.028,.52)]),s*.019*(1-j*.13),(.1,.02)) for j in range(6)],BG)
    c.add(poly(T(smooth([(-.16,-.25),(-.05,-.21),(.06,-.24),(.16,-.26),(.19,-.12),(.17,.08),(.13,-.06),(.09,-.10),(.05,.02),(.02,-.10),(-.08,-.12),(-.12,.14),(-.17,.0)],6,True))),BONE)
    dish=smooth([(-.42,.52),(0,.58),(.42,.52),(.30,.68),(.10,.74),(-.10,.74),(-.30,.68)],6,True); c.add(poly(T(dish)),BONE)
    c.add([ribbon(T(smooth([(-.33+.03*j,.60+.032*j),(0,.645+.03*j),(.33-.03*j,.60+.032*j)],6)),s*.014,(.2,.2)) for j in range(3)],BG)
candle(0,1040,215)
def keyhole(x,y,s):
    T=lambda P:rot(P,0,s,x,y)
    esc=smooth([(0,-1),(.18,-.80),(.44,-.72),(.52,-.40),(.40,-.10),(.44,.25),(.34,.62),(.14,.76),(0,1),(-.14,.76),(-.34,.62),(-.44,.25),(-.40,-.10),(-.52,-.40),(-.44,-.72),(-.18,-.80)],8,True)
    c.add(poly(T(esc)),BONE); c.add(ribbon(T(np.vstack([esc,esc[:1]])*.88),s*.022),BG)
    a=np.linspace(math.radians(112),math.radians(428),26); h=np.c_[.21*np.cos(a),-.26+.21*np.sin(a)]; c.add(poly(T(np.vstack([h,[.16,.42],[-.16,.42]]))),BG)
    for f in(-1,1):
        for q in (.0,.09,.18): c.add(ribbon(T([(f*(.24+q*.5),.02+q),(f*(.27+q*.25),.44-q*.3)]),s*.02,(.4,.4)),BG)
    al=smooth([(-.15,-.27),(0,-.36),(.15,-.27),(0,-.19)],6,True); c.add(poly(T(al)),GOLD); c.add(dot(x,y-.27*s,s*.055),BG)
keyhole(-1050,0,175); keyhole(1050,0,175)
c.add([poly(np.vstack([edge(k,[-1024,1024],0),edge(k,[1024-114,-1024+114],114)])) for k in range(4)],BG)
# border: a ring of linked keyholes and beads
ruler=0
c.add(frame(26,9)+frame(108,4)+frame(96,2.2),BONE)
b=[];g=[]
for k in range(4):
    m=-1 if k in(2,3) else 1; n=15; sp=1800/(n-1); E=lambda S,d:edge(k,m*np.asarray(S,float),d)
    u=np.linspace(-900,900,420); ph=(u+900)/sp*math.pi
    b.append(ribbon(E(u,67+22*np.cos(ph)),5.5+3.8*np.sin(ph)**2))
    b.append(ribbon(E(u,67+15*np.cos(ph+.5)),1.8+1.8*np.sin(ph+.5)**2))
    for i in range(n):
        s_=-900+i*sp; o=1 if i%2==0 else -1; P=lambda pts:np.vstack([E(s_+p[0],67-o*5+p[1]*o*(-1 if 0 else 1)) for p in pts])
        a=np.linspace(math.radians(115),math.radians(425),16); g.append(poly(P(np.vstack([np.c_[13*np.cos(a),-10+13*np.sin(a)],[10,22],[-10,22]])*[1,-1]-[0,10])))
        if i<n-1: b.append(dot(*E(s_+sp/2,89 if 0 else 67+27)[0],3.6) if 0 else '')
c.add(b,BONE); c.add(g,GOLD)
c.save()

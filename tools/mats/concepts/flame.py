# VIOLET FLAME: a phoenix crowns the cloth, its tail ringing the cards down into the brazier it is reborn from.
from lib import *
BG='#1d1138'; VI='#7650c4'; RO='#dd6a9f'          # 60 ground, 30 violet, 10 cool rose
DIM='#3c2670'; MID='#543694'; LT='#b79bee'; PALE='#f0e6fb'   # shades and tints of the violet
c=Cloth('flame',BG)
rn=np.random.RandomState(11)

def resample(P,s=10.8):
    L=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; t=np.linspace(0,L[-1],max(12,int(L[-1]/s)))
    return np.c_[np.interp(t,L,P[:,0]),np.interp(t,L,P[:,1])]
def curl(P,turn,r0,turns):
    d=P[-1]-P[-4]; a=math.atan2(d[1],d[0]); o=[P[-1]]; r=r0; th=0
    while th<turns*2*math.pi:
        a+=turn*7/r; th+=7/r; r=max(8,r*(1-.2*7/r0)); o.append(o[-1]+7*np.array([math.cos(a),math.sin(a)]))
    return np.vstack([P,o[1:]])
def frames(P):
    T=np.gradient(P,axis=0); T/=(np.hypot(*T.T)+1e-9)[:,None]; return T,np.c_[-T[:,1],T[:,0]]
def spine(pts,wave=0,freq=2.,tc=0,r0=60,turns=.9,ph=0):
    P=resample(smooth(np.array(pts,float),14))
    if wave:
        T,Nn=frames(P); u=np.linspace(0,1,len(P)); P=P+Nn*(wave*np.sin(u*freq*math.pi+ph)*np.sin(math.pi*u))[:,None]
    if tc: P=resample(curl(P,tc,r0,turns))
    return P
def shape(P,w,belly=.24,pw=.8,base=.45):
    u=np.linspace(0,1,len(P))
    return w*(base+(1-base)*ss(0,belly,u))*np.clip(1-u,0,1)**pw+.8
def body(P,W):
    Nn=frames(P)[1]; return np.vstack([P+Nn*W[:,None],(P-Nn*W[:,None])[::-1]])
def tongue(P,w,col=VI,line=BG,core=PALE,hot=None,halo=11,edge_=LT,dens=1.,**k):
    """one engraved flame: halo, fill, hatching that follows the flow, lit core"""
    W=shape(P,w,**k); T,Nn=frames(P); n=len(P); u=np.linspace(0,1,n)
    if halo: c.add(poly(body(P,W+halo)),BG)
    c.add(poly(body(P,W)),col)
    g=[]; m=max(2,int(w/9.5*dens))
    for side,amp in((1,1.),(-1,.62)):
        for j in range(m):
            v=(j+.6)/(m+.2)          # 0 spine .. 1 rim
            a=int(n*(.01+.05*rn.rand())); b=int(n*(.55+.4*v-.12*rn.rand()))
            if b-a<5: continue
            Q=P+Nn*(side*v*W)[:,None]
            th=np.clip(W/(m+.2)*.78*amp*v**1.1,0,9)
            g.append(ribbon(Q[a:b],th[a:b],(.25,.45),jit=.1))
    c.add(g,line)
    c.add(ribbon(P+Nn*(W*.93)[:,None],np.clip(W*.07,1.5,5),(.1,.3)),edge_)
    if core:
        a,b=int(n*.03),int(n*.72)
        Q=P+Nn*(W*.14*np.sin(u*9))[:,None]
        c.add(ribbon(Q[a:b],W[a:b]*.36,(.25,.7)),core)
        if w>34:
            for s in(-1,1): c.add(ribbon((P+Nn*(s*W*.34)[:,None])[a:int(n*.5)],W[a:int(n*.5)]*.085,(.3,.7)),core)
    if hot:
        a,b=int(n*.08),int(n*.44); c.add(ribbon(P[a:b],W[a:b]*.34,(.35,.65)),hot)
        c.add(ribbon(P[a:int(n*.3)],W[a:int(n*.3)]*.09,(.4,.6)),PALE)
def mir(pts,f): return [(f*x,y) for x,y in pts]
def leaf(pts,w,col,line=BG,shaft=PALE,halo=8,barb=13,sm=1.):
    """a sharp engraved plume: halo, fill, barbs raked toward the tip, lit shaft"""
    P=resample(smooth(np.array(pts,float),14),5); n=len(P); u=np.linspace(0,1,n); T,Nn=frames(P)
    W=w*np.clip(1-u,0,1)**.62*(.5+.5*ss(0,.34,u))*(1+.12*np.sin(u*math.pi))+.6
    c.add(poly(body(P,W+halo)),BG); c.add(poly(body(P,W)),col)
    g=[]
    for i in range(2,int(n*.82),max(2,int(barb/5))):
        for sd in(-1,1):
            j=min(n-1,i+int(W[i]*1.1/5)+2)
            q=P[j]+Nn[j]*sd*W[j]*.92
            g.append(ribbon(np.linspace(P[i],q,8),min(5.2,w*.16)*sm,(.05,.85),jit=.1))
    c.add(g,line)
    c.add(ribbon(P[:int(n*.88)],np.linspace(w*.2,1.5,int(n*.88))),line)
    c.add(ribbon(P[:int(n*.8)],np.linspace(w*.1,.8,int(n*.8))),shaft)

# ---------------- ground: heat shimmer and rising smoke
n1=noise(330,4,3); n2=noise(620,8,2)
calm=ss(150,560,RR)
wob=40*n1*calm+17*np.sin(TH*16+RR/90+2*n2)*ss(430,800,RR)
wob=wob+(1-ss(300,430,RR))*ss(40,200,RR)*30*np.abs(np.sin(TH*6+RR/85))**.6
far=ss(590,720,RR)
tone=np.where(dia(112),(.11+.22*calm*(.55+.45*np.sin(RR/63+3*n2)))*(1-far),0)
tone=np.where(RR<425,.13+.17*np.clip(np.sin(RR/34-2.2*np.abs(np.sin(TH*6))),0,1)*ss(60,200,RR),tone)
c.add(engrave(rings(0,0,14,740,15,wob,step=11),tone,15,lo=.03),DIM)
# aura of long flickering rays behind the bird and the fire
ray=np.where(dia(112),far*(.30+.42*np.clip(np.sin(TH*40+2.5*n1+1.3*np.sin(RR/75-TH*9)),0,1)),0)
c.add(engrave(spokes(0,0,590,1450,226,step=14),ray,16,lo=.09),MID)
KB=.875
bird='<g transform="translate(0 %d) scale(%s)">'%(round(-4700*(1-KB)),KB)
c.l.append(bird)
# halo behind the head
HY=-985
c.add(dot(0,HY,205),BG)
for i in range(48):
    a=i*math.pi/24; r1=318 if i%2==0 else 262
    t=np.linspace(0,1,24); q=205+(r1-205)*t; aa=a+(.035*np.sin(t*8) if i%2 else 0)
    P=np.c_[q*np.cos(aa),HY+q*np.sin(aa)]
    if np.all(np.abs(P[:,0])+np.abs(P[:,1])<1340): c.add(ribbon(P,15 if i%2==0 else 10,(0,.9)),LT if i%2==0 else RO)
c.add(engrave(rings(0,HY,20,196,11),np.where(np.hypot(GX,GY-HY)<196,.12+.6*ss(60,196,np.hypot(GX,GY-HY)),0),11,lo=.05),MID)
c.add(circle(0,HY,203,9),LT); c.add(circle(0,HY,224,7),RO)

c.l.append('</g>')
def blaze(pts,w,col,core,amp=22,ph=0,hot=None,licks=2,flip=1,line=BG):
    """a main tongue with side tongues splitting off it, all sharp tipped"""
    P=spine(pts,amp*flip,2.2,ph=ph); T,Nn=frames(P); n=len(P); L=np.hypot(*(P[-1]-P[0]))
    for k in range(licks):
        sd=flip*(1 if k%2==0 else -1); i=int(n*(.14+.22*k)); a=P[i]
        d=T[i]*.75+Nn[i]*sd*.66; e=T[min(n-1,i+n//5)]
        l=L*(.46-.08*k)
        Q=spine([a,a+d*l*.45,a+d*l*.62+e*l*.3,a+d*l*.62+e*l*.66+Nn[i]*sd*l*.12],0,1)
        tongue(Q,w*.52,col,line=line,core=None,halo=8,pw=.85,base=.8)
    tongue(P,w,col,line=line,core=core,hot=hot,pw=.82,belly=.2)
# ---------------- fire along the two lower hems
for f in(-1,1):
    for i in range(8):
        t=(i+.55)/8.8
        x=f*(1235-1080*t); y=75+1090*t
        L=(285 if i%2==0 else 185)*(1 if i<7 else .7)
        blaze([(x+f*25,y+45),(x-f*18,y-L*.3),(x+f*28,y-L*.66),(x+f*2,y-L)],52 if i%2==0 else 40,
              VI if i%2==0 else MID,(PALE if i%4==0 else LT) if i%2==0 else None,16,hot=RO if i%2==0 else None,flip=f,licks=2 if i%2==0 else 1)
    for x,y,L,w,cv in((1150,130,300,50,LT),(1262,85,200,34,MID),(1035,235,250,40,VI)):
        blaze([(f*x,y),(f*(x-22),y-L*.33),(f*(x+24),y-L*.68),(f*x,y-L)],w,cv,PALE if cv==LT else LT,16,hot=RO,flip=f,licks=2)
    for x,y,L,w,cv in((1150,-20,130,30,VI),(1045,-105,90,22,MID)):
        blaze([(f*x,y),(f*(x-12),y-L*.5),(f*(x+8),y-L)],w,cv,LT,10,flip=-f,licks=1)

c.l.append(bird)
# ---------------- wings: flame feathers, outermost first
def feather(pts,f,w,col,core,wave=10,hot=None,pw=.7,line=BG,quill=True):
    P=spine(mir(pts,f),wave*f,2.)
    tongue(P,w,col,line=line,core=core,hot=hot,pw=pw,belly=.18,base=.55)
    if quill:
        a,b=int(len(P)*.03),int(len(P)*.86); c.add(ribbon(P[a:b],np.linspace(9,2,b-a)),BG)
        c.add(ribbon(P[a:b],np.linspace(3.5,1,b-a)),PALE)
for f in(-1,1):
    # loose licks of fire flying off the wing
    feather([(520,-790),(690,-790),(780,-690),(800,-560),(870,-500)],f,28,MID,LT,14,quill=False)
    feather([(640,-640),(790,-520),(815,-380),(880,-290),(900,-180)],f,30,VI,PALE,16,quill=False)
    feather([(660,-480),(760,-290),(765,-130),(830,-40),(900,0)],f,28,MID,LT,16,quill=False)
    # primaries: long sickles that flick outward at the tip like flames
    PR=[([(625,-690),(760,-470),(755,-170),(690,70),(700,200),(775,265)],60),
        ([(560,-725),(670,-505),(655,-240),(575,-20),(565,120),(635,215)],62),
        ([(490,-755),(575,-555),(560,-345),(480,-170),(475,-40),(525,30)],60),
        ([(415,-775),(470,-600),(450,-460),(385,-370),(395,-300),(450,-270)],54)]
    for i,(p,w) in enumerate(PR): feather(p,f,w,VI if i%2==0 else LT if i==1 else MID,PALE,9,hot=RO if i%2==0 else None)
    for i,p in enumerate([[(360,-815),(385,-660),(340,-530),(285,-455),(315,-415)],
                          [(275,-835),(270,-690),(215,-575),(150,-525)]]):
        feather(p,f,48,VI if i else MID,PALE,7,hot=None if i else RO)
    # coverts: two ranks of small flames along the arm
    arm=resample(smooth([(75,-700),(185,-840),(330,-915),(480,-870),(610,-750),(690,-620)],16),4)
    T,_=frames(arm)
    for rank,(off,L,w,col,num) in enumerate(((58,225,27,MID,11),(14,135,27,LT,12))):
        for i in range(num-1,-1,-1):
            jj=int((i+.3)/num*(len(arm)-1)); x,y=arm[jj]; out=i/num
            a=math.radians(100-56*out)
            d=np.array([math.cos(a),math.sin(a)]); nn=np.array([-d[1],d[0]]); p0=np.array([x,y+off-18])
            leaf(mir([p0,p0+d*L*.5-nn*16,p0+d*L+nn*4],f),w,col if rank==0 else (LT if i%2 else VI),shaft=PALE)
    P=spine(mir([(40,-655),(180,-835),(330,-915),(480,-878),(610,-755),(720,-590)],f))
    tongue(P,44,LT,line=VI,core=PALE,hot=RO,pw=.55,base=.8,belly=.08)

    for i in range(21,-1,-1):
        k=int((i+1)/25*(len(arm)-1)); x,y=arm[k]; t=arm[min(k+8,len(arm)-1)]-arm[max(0,k-8)]; t=t/np.hypot(*t)
        o=np.array([x,y+6]); r=26-i*.4
        leaf(mir([o-t*r,o+t*r*.7+[0,9],o+t*r*2.1+[0,20]],f),r*.62,PALE if i%2 else LT,shaft=VI,halo=5,barb=10,line=VI)
# ---------------- tail: two long plumes ringing the cards, each ending in an eye of fire
for f in(-1,1):
    for p,w,col,hot in (([(55,-560),(250,-470),(440,-300),(545,-40),(535,215),(450,420),(345,525),(345,600)],30,VI,RO),
                        ([(30,-560),(190,-455),(360,-330),(470,-130),(490,110),(430,300),(455,390)],22,MID,None)):
        P=spine(mir(p,f),14*f,3)
        T,Nn=frames(P); n=len(P)
        for k,t in enumerate((.14,.27,.40,.53,.66,.78)):
            i=int(n*t); s=1 if k%2 else -1; a=P[i]; d=T[i]*.82+Nn[i]*s*.57; e=T[min(n-1,i+14)]
            l=190-k*14
            Q=spine([a,a+d*l*.42,a+d*l*.5+e*l*.34,a+d*l*.52+e*l*.66+Nn[i]*s*l*.1],0,1)
            tongue(Q,19,LT if k%2 else col,core=None,halo=6,edge_=PALE,pw=.8,base=.8)
        tongue(P,w,col,core=PALE,hot=hot,pw=.5,base=.7)
    # eye feathers on the outer plume
    for x,y,a,s in ((f*503,285,math.radians(90+f*24),1.),(f*240,-430,math.radians(90-f*58),.66)):
        u=np.array([math.cos(a),math.sin(a)]); v=np.array([-u[1],u[0]]); o=np.array([x,y])
        def drop(k):
            t=np.linspace(0,2*math.pi,50); return o+np.outer(np.cos(t)*88*s*k,u)+np.outer(np.sin(t)*56*s*k*(1-.38*np.cos(t)),v)
        c.add(poly(drop(1.2)),BG); c.add(poly(drop(1.05)),LT)
        c.add([ribbon(np.linspace(o+(q-o)*.62,o+(q-o)*.98,6),6*s,(.6,0)) for q in drop(1.)[::2]],BG)
        c.add(poly(drop(.66)),BG); c.add(poly(drop(.54)),RO); c.add(poly(drop(.27)+u*9*s),BG); c.add(dot(*(o+u*18*s-v*8*s),7*s),PALE)

# ---------------- body, neck, head
def plate(P,col,halo=12):
    if halo: c.add(ribbon(np.vstack([P,P[:3]]),halo*2,jit=0),BG)
    c.add(poly(P),col)
def scales(inside,rows,col,line):
    """overlapping breast feathers, drawn from the bottom rank up"""
    for x,y,s in rows:
        t=np.linspace(0,math.pi,14); U=np.c_[x+s*np.cos(t),y+s*1.55*np.sin(t)**.8]
        P=np.vstack([U,[x-s,y-s*.3],[x+s,y-s*.3]])
        c.add(poly(P),col); c.add(ribbon(U,6,(.15,.15)),line)
        c.add(ribbon([(x,y),(x,y+s*1.2)],4.5,(0,.7)),line)
        for q in(-.45,.45): c.add(ribbon([(x+q*s,y+s*.1),(x+q*s*.55,y+s*.85)],3,(0,.8)),line)
# breast
br=smooth([(-105,-735),(0,-780),(105,-735),(125,-650),(82,-560),(30,-500),(0,-468),(-30,-500),(-82,-560),(-125,-650)],10,True)
plate(br,VI,16)
for row,(y,n,s,hw) in enumerate(((-535,3,23,50),(-578,4,27,82),(-625,5,28,110),(-674,6,25,122),(-718,5,24,100))):
    scales(br,[(-hw+(2*hw)*(i+.5)/n,y,s) for i in range(n)],LT if row%2 else VI,BG)
# neck
nk=spine([(0,-700),(34,-790),(50,-870),(28,-945),(-8,-975)])
u=np.linspace(0,1,len(nk)); NW=np.interp(u,[0,.35,.7,1],[92,52,40,50])
c.add(poly(body(nk,NW+13)),BG); c.add(poly(body(nk,NW)),VI)
T,Nn=frames(nk)
c.add([ribbon(nk+Nn*(NW*v)[:,None],np.clip(NW*.16*abs(v),1,10),(.1,.2)) for v in(-.86,-.66,-.46,.62,.84)],BG)
c.add([ribbon(nk+Nn*(NW*v)[:,None],7 if v==0 else 3.5,(.15,.3)) for v in(-.18,0,.18)],PALE)
HK=1.09
c.l.append('<g transform="translate(0 %d) scale(%s)">'%(round(-9750*(1-HK)),HK))
# crest, behind the head
for p,w,col,tc,hot in (([(5,-1045),(75,-1085),(150,-1070),(215,-1100),(250,-1150)],30,VI,-1,None),
                       ([(-15,-1055),(30,-1145),(105,-1170),(125,-1225),(95,-1268)],36,LT,-1,RO),
                       ([(30,-1000),(100,-1010),(165,-975),(235,-985),(285,-960)],24,MID,1,None)):
    tongue(spine(p,10,2.4,tc=tc,r0=30,turns=.65),w,col,core=PALE,hot=hot,pw=.65)
# mane: sharp flames swept back off the nape
for x,y,L,w,col in ((26,-975,215,27,VI),(46,-915,185,25,LT),(52,-855,160,23,VI),(40,-795,135,20,MID)):
    P=spine([(x,y),(x+L*.34,y+4),(x+L*.66,y+38),(x+L,y+22)],11,2,ph=.2)
    tongue(P,w,col,core=PALE,halo=7,pw=.9,base=.75)
# hackles spilling from the throat over the breast
for x,y,L,a in ((-62,-745,105,112),(62,-745,105,68),(-34,-738,135,100),(34,-738,135,80),(0,-742,165,90),(-14,-800,120,94),(18,-800,120,86),(2,-850,115,93)):
    d=np.array([math.cos(math.radians(a)),math.sin(math.radians(a))]); o=np.array([x,y])
    leaf([o,o+d*L*.5+[(a-90)*.2,0],o+d*L],19,LT if y<-790 else (PALE if x==0 else LT),shaft=VI,line=VI,halo=6,barb=12)
# head: raptor profile
hd=smooth([(62,-992),(40,-1038),(2,-1070),(-44,-1070),(-84,-1048),(-96,-1008),(-78,-976),(-36,-952),(18,-950)],10,True)
plate(hd,PALE,13)
for row,(r0_,n_,sz) in enumerate(((0,6,13),(1,7,14),(2,6,13))):
    for k in range(n_):
        x=-34+k*15+row*6; y=-1056+row*30+k*6.5+(k%2)*4
        if x>44 or y>-958 or (x<0 and -1042<y<-996): continue
        leaf([(x-4,y),(x+sz*1.2,y+4),(x+sz*2.5,y+13)],sz*.55,LT if row<2 else VI,shaft=VI,halo=2.5,barb=10,line=VI)
c.add([ribbon(smooth([(-72,-980+i*10),(-34,-962+i*9),(12+i*4,-966+i*3)],8),5,(.3,.3)) for i in range(2)],VI)
up=smooth([(-80,-1052),(-128,-1056),(-172,-1036),(-196,-1000),(-192,-958),(-178,-928)],12)
under=smooth([(-178,-928),(-174,-968),(-154,-992),(-118,-996),(-82,-986)],12)
bk=np.vstack([up,under]); plate(bk,RO,9); c.add(ribbon(np.vstack([bk,bk[:1]]),6),BG)
c.add([ribbon(smooth([(-88,-1044+i*9),(-134,-1045+i*10),(-170,-1022+i*9),(-184+i*2,-992+i*9)],8),4-i*.6,(.2,.7)) for i in range(4)],BG)
c.add(ribbon(smooth([(-94,-1050),(-136,-1047),(-168,-1028),(-184,-1002)],8),6,(.25,.7)),PALE)
jaw=smooth([(-84,-984),(-120,-984),(-152,-972),(-138,-956),(-108,-960),(-80,-968)],8,True); plate(jaw,RO,6)
c.add(ribbon(smooth([(-142,-968),(-112,-972),(-84,-977)],6),4,(.4,.2)),BG)
c.add(ribbon([(-112,-1033),(-97,-1037)],8,(.3,.3)),BG)
eye=smooth([(-80,-1016),(-58,-1036),(-28,-1036),(-6,-1026),(-30,-1006),(-58,-1002)],8,True)
c.add(ribbon(np.vstack([eye,eye[:3]]),17),BG); c.add(poly(eye),PALE)
c.add(dot(-48,-1020,15),RO); c.add(circle(-48,-1020,15,4),BG); c.add(dot(-50,-1020,7.5),BG); c.add(dot(-55,-1026,3.5),PALE)
c.add(poly(smooth([(-102,-1032),(-72,-1052),(-30,-1052),(14,-1038),(72,-1054),(24,-1018),(-28,-1036),(-66,-1038)],8,True)),BG)
c.add(ribbon(smooth([(-74,-1003),(-40,-993),(-4,-1008),(34,-1004)],8),7,(.2,.7)),BG)
c.l.append('</g></g>')
# ---------------- brazier
for f in(-1,1):
    blaze(mir([(150,885),(270,800),(275,700),(365,630),(385,540)],f),50,MID,LT,18,flip=f,licks=2)
    blaze(mir([(180,905),(305,895),(390,810),(475,790),(535,715)],f),34,VI,PALE,14,flip=-f,licks=1)
    blaze(mir([(85,885),(170,770),(125,665),(195,585),(180,490)],f),62,VI,PALE,18,hot=RO,flip=-f,licks=2)
blaze([(-55,890),(-100,760),(-35,670),(-75,580),(-50,500)],60,LT,PALE,14,hot=RO,licks=1)
blaze([(50,890),(105,775),(40,690),(85,605),(65,525)],50,VI,PALE,14,hot=RO,licks=1,flip=-1)
blaze([(0,900),(-25,810),(22,730),(-2,620)],62,LT,PALE,10,hot=RO,licks=2)
# the egg of the next phoenix, resting in the fire
t=np.linspace(0,2*math.pi,60); egg=np.c_[62*np.cos(t)*(1+.12*np.sin(t)),820+84*np.sin(t)]
plate(egg,PALE,12)
c.add([ribbon(np.c_[62*v*np.cos(np.linspace(-1.35,1.35,30))*1.03,820+84*np.sin(np.linspace(-1.35,1.35,30))],2.5+4.5*abs(v),(.2,.2)) for v in(-.82,-.6,-.38,.55,.78,.92)],VI)
c.add(ribbon([(-8,740),(8,768),(-14,788),(12,812),(-4,834)],7,(.05,.7))+ribbon([(8,768),(30,778),(36,796)],4.5,(0,.8)),RO)
# bowl
bowl=np.vstack([[(-265,868)],smooth([(265,868),(232,935),(150,985),(0,1005),(-150,985),(-232,935),(-265,868)],12)])
plate(bowl,VI,14)
BX,BY=GX/265,(GY-860)/150
inb=(GY>868)&(np.hypot(BX,BY)<1.02)
tn=np.where(inb,np.clip(.12+.75*ss(-.35,1.,BX*.9+BY*.35)+.3*ss(.62,1,-BX),0,.9),0)
c.add(engrave([np.c_[x*np.sin(np.linspace(.0,1.5,40))*0+x*np.cos(np.linspace(0,1.25,40))**.8,868+138*np.sin(np.linspace(0,1.25,40))] for x in np.arange(-262,263,13)],tn,12,lo=.05),BG)
def band(y,hw,h,col):
    c.add(poly([(-hw,y),(hw,y),(hw-6,y+h),(-hw+6,y+h)]),col)
c.add(ribbon([(-286,862),(286,862)],38,jit=0),BG); band(848,280,26,PALE)
c.add([ribbon([(x,852),(x-7,871)],5) for x in range(-262,270,22)],VI)
c.add(ribbon(smooth([(-240,903),(0,926),(240,903)],20),30),BG)
c.add(ribbon(smooth([(-240,903),(0,926),(240,903)],20),18),LT)
for x in range(-200,201,50): c.add(dot(x,924-21*(x/240)**2,9),RO)
# foot and clawed tripod
for f in(-1,1):
    leg=spine(mir([(175,972),(232,1035),(188,1092),(205,1138),(248,1150)],f))
    W=np.interp(np.linspace(0,1,len(leg)),[0,.5,.85,1],[26,13,17,8])
    c.add(poly(body(leg,W+10)),BG); c.add(poly(body(leg,W)),LT); c.add(ribbon(leg,W*.4,(.2,.2)),BG)
    for dx in(-24,4,30): c.add(ribbon(smooth([(f*235,1140),(f*(248+dx*.8),1158),(f*(250+dx),1182)],6),14,(0,.8)),LT)
stem=smooth([(-55,1000),(-26,1035),(-48,1070),(-28,1102),(-92,1140),(0,1148),(92,1140),(28,1102),(48,1070),(26,1035),(55,1000)],10)
plate(stem,VI,10)
c.add([ribbon(smooth([(x*.9,1006),(x*.4,1036),(x*.8,1070),(x*.45,1104),(x*1.5,1138)],8),3+abs(x)*.11,(.15,.15)) for x in(-32,-16,18,34)],BG)
c.add(ribbon([(-44,1070),(44,1070)],14),LT); c.add(dot(0,1070,13),RO); c.add(ribbon([(-105,1150),(105,1150)],16),PALE)

# ---------------- embers, sparks
put=[]
while len(put)<150:
    x,y=rn.uniform(-1280,1280,2)
    if abs(x)+abs(y)>1235 or math.hypot(x,y)<455 or (abs(x)<750 and y<-420) or (abs(x)<290 and y>780): continue
    if any(math.hypot(x-a,y-b)<70 for a,b in put): continue
    put.append((x,y))
for i,(x,y) in enumerate(put):
    s=rn.uniform(5,13)
    if i%9==0: c.add(dot(x,y,s*2),BG); c.add(star(x,y,s*2.2,4,.2),PALE)
    elif i%3==0: c.add(ribbon(smooth([(x,y+s*2.4),(x-s*.5,y+s*.6),(x+s*.3,y-s*2)],8),s*1.1,(.2,.8)),LT if i%2 else RO)
    else: c.add(dot(x,y,s*.5),LT)
# a fine ring to hold the cards
c.add(circle(0,0,418,2.5)+circle(0,0,434,4.5),MID)
c.add([star(*np.array([math.cos(a),math.sin(a)])*426,17,4,.3) for a in np.arange(8)*math.pi/4],LT)

# ---------------- border: hem, a running frieze of curling flames, beads
c.add([poly(np.vstack([edge(k,[-1024,1024],0),edge(k,[1024-122,-1024+122],122)])) for k in range(4)],BG)
def outline(segs):
    """closed shape whose segment ends stay sharp"""
    return np.vstack([smooth(q,8)[:-1] for q in segs])
FL=outline([[(0,-31),(-17,-26),(-24,-10),(-17,4),(-17,16),(-27,30)],
            [(-27,30),(-12,24),(-7,11),(-5,3)],
            [(-5,3),(-11,15),(-6,27),(5,38)],
            [(5,38),(3,24),(11,14),(13,5)],
            [(13,5),(20,11),(21,19),(28,25)],
            [(28,25),(27,8),(25,-12),(15,-27),(0,-31)]])
CORE=outline([[(0,-27),(-12,-19),(-11,-7),(-1,3),(3,17)],[(3,17),(6,3),(13,-9),(11,-21),(0,-27)]])
def lick(k,s,d,h,col,core,lean):
    at=lambda P,q: edge(k,s+P[:,0]*lean*q,d-P[:,1]*q)
    c.add(poly(at(FL,h)),col); c.add(poly(at(CORE,h)),core)
for k in range(4):
    n=17
    for i in range(n):
        s=-848+1696*i/(n-1); big=i%2==0
        lick(k,s,69,1.0 if big else .8,VI if big else LT,RO if big else BG,1 if i<8 else -1)
        if i<n-1:
            m=s+848/(n-1)
            c.add(dot(*edge(k,m,46)[0],8),RO); c.add(dot(*edge(k,m,89)[0],5),LT)
    for s in(-955,955):
        c.add(dot(*edge(k,s,69)[0],30),LT); c.add(star(*edge(k,s,69)[0],27,8,.34),BG); c.add(dot(*edge(k,s,69)[0],8),RO)
c.add(frame(16,9)+frame(120,9),LT); c.add(frame(31,3)+frame(108,3),VI); c.add(frame(136,3),MID)
c.save(400,.28)

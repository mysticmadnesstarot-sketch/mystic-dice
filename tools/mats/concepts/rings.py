from lib import *
from scipy.spatial import cKDTree
BG='#bf8a4e'; K='#2b180f'; CR='#f3e3c0'; RU='#96321b'
c=Cloth('tree-rings',BG)
RB=560
n1=noise(700,3,2); n2=noise(230,8,3); n3=noise(60,10,2)
# irregular growth: ring radius field
ecc=1+.045*np.cos(TH-.6)+.03*np.cos(2*TH+1)
bump=np.zeros((N,N))
r=np.random.RandomState(4)
yrs=np.cumsum(np.clip(r.gamma(5,.2,80),.35,2.1)*9.2); yrs=yrs[yrs<RB-8]
disp=ss(0,300,RR)*(34*n1+9*n2)+RR*(ecc-1)*.9
curves=rings(0,0,1,1,1)
def cl(rr,jit=0):
    a=np.linspace(0,2*math.pi,max(30,int(rr))) + rr; 
    return a
def closed(rr):
    a=cl(rr); x,y=rr*np.cos(a),rr*np.sin(a); q=rr+samp(disp,x,y); return np.c_[q*np.cos(a),q*np.sin(a)]
wtone=np.clip(.62+.55*noise(330,15,3),.15,1.1)
# drying checks: radial cracks
chk=np.ones((N,N))
cracks=[]
for a,r0,r1 in((.5,40,470),(2.35,190,545),(3.9,120,540),(5.35,260,548),(1.45,330,548),(4.75,20,210)):
    q=np.linspace(r0,r1,40); aa=a+.02*np.cumsum(r.randn(40))*.5; aa=a+np.interp(np.arange(40),np.arange(0,40,4),r.randn(10)*.012); P=np.c_[q*np.cos(aa),q*np.sin(aa)]
    cracks.append(ribbon(P,np.linspace(2,13,40),(.3,.03),jit=.25))
rg=[]
prev=0
for i,y in enumerate(yrs):
    P=closed(y); gap=y-prev; prev=y
    w=np.clip(samp(wtone,P[:,0],P[:,1]),.2,1.1)*(6.6 if i%7==0 else 3.4)
    rg.append(ribbon(P,w,jit=.12))
    # late wood: finer ghost line inside
    if gap>8: P2=closed(y-3.8); w2=np.clip(samp(wtone,P2[:,0],P2[:,1])-.35,.0,1)*3; rg.append(ribbon(P2,w2,jit=.2))
    if gap>12:P2=closed(y-7); w2=np.clip(samp(wtone,P2[:,0],P2[:,1])-.55,.0,1)*2.6; rg.append(ribbon(P2,w2,jit=.2))
def FACE(): c.add(poly(closed(RB)),'#dfb87c'); c.add(poly(heart),'#c98f50')
heart=closed(265)

# medullary rays, short ticks
ry=[]
for i in range(900):
    a=r.uniform(0,2*math.pi); q=math.sqrt(r.uniform(.02,1))*(RB-30); l=r.uniform(8,26); ry.append(ribbon([(q*math.cos(a),q*math.sin(a)),((q+l)*math.cos(a),(q+l)*math.sin(a))],1.9,(.4,.4)))
# bark
a=np.linspace(0,2*math.pi,900); 
def bk(q,amp,seed):
    rr_=np.random.RandomState(seed); z=np.interp(a,np.linspace(0,2*math.pi,130),np.r_[rr_.randn(129),0]); z[-1]=z[0]; P=np.c_[RB*np.cos(a),RB*np.sin(a)]; e=samp(disp,P[:,0],P[:,1])+q+RB+amp*z; return np.c_[e*np.cos(a),e*np.sin(a)]
ech=np.where(dia(132)&(RR>RB+60),.16+.26*(.5+.5*np.sin(RR/40+6*n1))+.10*n2,0)
c.add(engrave(rings(0,0,RB+50,1430,12,disp),ech,12,lo=.03,jit=.15),'#8f5c2a')
c.add(poly(bk(56,6,3)),K); FACE(); c.add(rg,K); c.add(cracks,K); c.add(ry,K)
pl=[]
for q0,q1,m,s in((6,18,150,1),(20,32,120,2),(34,47,95,3)):
    rr_=np.random.RandomState(s+20)
    for i in range(m):
        a0=(i+rr_.uniform(-.2,.2))*2*math.pi/m; da=2*math.pi/m*rr_.uniform(.55,.85); aa=np.linspace(a0,a0+da,7); e=RB+samp(disp,RB*np.cos(aa),RB*np.sin(aa)); lo_=e+q0+rr_.rand()*3+2*np.sin(np.linspace(0,6,7)); hi_=e+q1-rr_.rand()*4
        pl.append(poly(np.vstack([np.c_[lo_*np.cos(aa),lo_*np.sin(aa)],np.c_[hi_*np.cos(aa),hi_*np.sin(aa)][::-1]])))
c.add(pl,RU)
# --- crown: branches grown outward by space colonisation
rs=np.random.RandomState(11)
AT=rs.uniform(-D,D,(26000,2)); q=np.hypot(*AT.T); m=np.abs(AT[:,0])+np.abs(AT[:,1])<D-205; AT=AT[m&(q>RB+92)]
tr=cKDTree(AT); keep=[];used=np.zeros(len(AT),bool)
for i in range(len(AT)):
    if used[i]: continue
    keep.append(i); used[tr.query_ball_point(AT[i],22 if -AT[i][1]>abs(AT[i][0]) else 33)]=True
AT=AT[keep]
nodes=[];par=[]
for i in range(12):
    t=i*2*math.pi/12+.262+rs.uniform(-.06,.06); e=RB+44+float(samp(disp,RB*math.cos(t),RB*math.sin(t))); nodes.append((e*math.cos(t),e*math.sin(t))); par.append(-1)
nodes=[np.array(n) for n in nodes]; alive=np.ones(len(AT),bool); ST_=13
for it in range(130):
    Nn=np.array(nodes); kt=cKDTree(Nn); ids=np.flatnonzero(alive)
    if not len(ids): break
    dd,nn=kt.query(AT[ids]); alive[ids[dd<17]]=False; ok=(dd>=17)&(dd<190)
    dirs={}
    v=(AT[ids]-Nn[nn])/np.maximum(dd,1e-6)[:,None]
    acc=np.zeros_like(Nn); np.add.at(acc,nn[ok],v[ok]); idx=np.unique(nn[ok]); added=0
    for j in idx:
        d=acc[j]; L=np.hypot(*d); 
        if L<1e-3: continue
        d=d/L+rs.randn(2)*.13+Nn[j]/np.hypot(*Nn[j])*.10; p=Nn[j]+d/np.hypot(*d)*ST_
        if kt.query(p)[0]<ST_*.55: continue
        nodes.append(p); par.append(j); added+=1
    if not added: break
Nn=np.array(nodes); ch=[[] for _ in nodes]
for i,p in enumerate(par):
    if p>=0: ch[p].append(i)
wt=np.zeros(len(nodes))
for i in range(len(nodes)-1,-1,-1): wt[i]=(sum(wt[j]**1.62 for j in ch[i]) if ch[i] else 4.6**1.62)**(1/1.62)
print('nodes',len(nodes),'max w',wt.max())
wt=np.minimum(wt,78)
br=[]
stack=[(i,i) for i in range(12)]
seen=0
def chain(i):
    P=[i]; 
    while ch[P[-1]]: P.append(max(ch[P[-1]],key=lambda j:wt[j]))
    return P
todo=list(range(12)); tips=[]; hl=[]
while todo:
    i=todo.pop(); P=chain(i)
    for j in P:
        big=max(ch[j],key=lambda z:wt[z]) if ch[j] else None
        todo+= [z for z in ch[j] if z!=big]
    pre=[par[i]] if par[i]>=0 else []
    Q=np.array([Nn[j] for j in pre+P]); w=np.array([min(wt[j],wt[i]) for j in pre+P])
    tips.append((P[-1],Q[-1]-Q[max(0,len(Q)-3)]))
    if len(Q)>1:
        if len(Q)>4: Q[1:-1]=(Q[:-2]+2*Q[1:-1]+Q[2:])/4
        if par[i]<0: w=w*(1+1.0*np.exp(-np.arange(len(w))/1.6))
        Q2=smooth(Q,3); w2=np.interp(np.linspace(0,1,len(Q2)),np.linspace(0,1,len(w)),w); br.append(ribbon(Q2,w2,jit=.06))
        if w[0]>16:
            m=w2>13
            T=np.gradient(Q2,axis=0); T/=np.hypot(*T.T)[:,None]+1e-9; nn=np.c_[-T[:,1],T[:,0]]
            for off in(-.22,.12):
                QQ=(Q2+nn*(w2*off)[:,None])[m]
                for s0 in range(0,len(QQ)-6,9): hl.append(ribbon(QQ[s0:s0+7],2.6,(.4,.4)))
c.add(br,K); c.add(hl,BG)
# --- seasons: top winter, right spring, bottom summer, left autumn
def leaf(x,y,a,l,w=.42):
    t=np.linspace(0,1,9); h=np.sin(np.pi*t**.85)*w*l*.5; P=np.vstack([np.c_[t*l,h],np.c_[t*l,-h][::-1]]); ca,sa=math.cos(a),math.sin(a); R_=np.array([[ca,sa],[-sa,ca]]); return poly(P@R_+[x,y]),ribbon(np.array([(0,0),(l*.5,0),(l*.86,0)])@R_+[x,y],l*.055)
def oak(x,y,a,l):
    P=smooth([(0,.03),(.16,.12),(.24,.26),(.34,.14),(.46,.34),(.56,.17),(.70,.30),(.78,.13),(.92,.15),(1,0),(.92,-.15),(.78,-.13),(.70,-.30),(.56,-.17),(.46,-.34),(.34,-.14),(.24,-.26),(.16,-.12),(0,-.03)],3,True); P=rot(P,a,l,x,y); return poly(P),ribbon(rot([(-.2,0),(.4,0),(.86,0)],a,l,x,y),l*.05)+''.join(ribbon(rot([(q,0),(q+.12,s*.2)],a,l,x,y),l*.03) for q in(.2,.42,.64) for s in(-1,1))
SU=[];SV=[];AU=[];AV=[];SP=[];SC=[];WI=[]
from random import Random
R_=Random(5)
lim=lambda x,y:abs(x)+abs(y)<D-196
allp=[(j,Nn[j]-Nn[par[j]]) for j in range(len(Nn)) if par[j]>=0 and wt[j]<12]
for j,d in allp:
    x,y=Nn[j]; an=math.atan2(y,x); dirn=math.atan2(d[1],d[0]); tip=not ch[j]
    sc={ 'w':-math.sin(an),'p':math.cos(an),'s':math.sin(an),'a':-math.cos(an)}; ks=sorted(sc,key=lambda z:-(sc[z]+R_.uniform(-.13,.13)))[0]
    if ks=='s' and (tip or R_.random()<.42):
        for s in((-1,1) if R_.random()<.5 else (R_.choice((-1,1)),)):
            l=R_.uniform(44,62); a=dirn+s*R_.uniform(.5,1.0); 
            if lim(x+l*math.cos(a),y+l*math.sin(a)): p,v=leaf(x,y,a,l); SU.append(p);SV.append(v)
    elif ks=='a' and (tip or R_.random()<.13):
        l=R_.uniform(66,92); a=dirn+R_.uniform(-.7,.7)
        if lim(x+l*math.cos(a),y+l*math.sin(a)): p,v=oak(x,y,a,l); AU.append(p);AV.append(v)
    elif ks=='p' and (tip or R_.random()<.26):
        if lim(x+10,y+10):
            q=R_.uniform(17,25); a0=R_.random()*6
            SP.append(''.join(poly(np.c_[x+math.cos(a0+i*1.2566)*q*.62+q*.52*np.cos(np.linspace(0,6.28,9)),y+math.sin(a0+i*1.2566)*q*.62+q*.52*np.sin(np.linspace(0,6.28,9))]) for i in range(5))); SC.append(dot(x,y,q*.30)); SC+= [ribbon([(x,y),(x+math.cos(a0+.63+i*1.2566)*q*.7,y+math.sin(a0+.63+i*1.2566)*q*.7)],1.8) for i in range(5)]
    elif ks=='w':
        if R_.random()<.5:
            # snow lying on the upper side of twigs
            p=Nn[par[j]]; o=wt[j]*.5+2; WI.append(ribbon([p+[0,-o],(p+Nn[j])/2+[0,-o-2],Nn[j]+[0,-o]],R_.uniform(7,12),(.3,.3)))
        if tip and R_.random()<.6: WI.append(dot(x+R_.uniform(-14,14),y+R_.uniform(-14,14),R_.uniform(4,8)))
c.add(SU,K); c.add(SV,BG); c.add(AU,RU); c.add(AV,BG); c.add(SP,CR); c.add(SC,RU); c.add(WI,CR)
# border: the year as a counted tally, one notch a day
c.add([poly(np.vstack([edge(k,[-1024,1024],0),edge(k,[1024-128,-1024+128],128)])) for k in range(4)],K)
tk=[];mo=[]
for k in range(4):
    for i in range(91):
        s=-885+1770*i/90; big=i%7==0; tk.append(ribbon(edge(k,[s,s,s],[108,84 if big else 92,56 if big else 78]),10,(0,.2),jit=.15))
    for i in range(13):
        s=-885+1770*(i+.5)/13; e=edge(k,s,54)[0]; ph=i/12.
        P,v=leaf(*edge(k,s-30,42)[0],k*math.pi/2+math.pi/4,74,.42); mo.append(P)
c.add(tk,CR); c.add(mo,BG if 0 else RU)
c.add(frame(18,7)+frame(118,5),CR)
c.save(900,.35)

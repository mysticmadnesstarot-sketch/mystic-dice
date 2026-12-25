from kit import *
import sys

def sage():
    cv=cloth((132,150,122),(16,16,12)); gold=(196,164,96,255); pale=(236,222,182,255)
    white=tone(bloom('redoute-roses/cards/ro-26.webp',(30,45,465,610),[(250,170,52),(372,148,42),(235,275,56)]),.95,(.96,.94,.86))
    moss=tone(bloom('redoute-roses/cards/ro-32.webp',(62,30,430,612),[(160,190,62)]),.9,(.95,.93,.84))
    g=Lines(); g.rect(56,6,gold); g.rect(78,2,gold)
    for x in (150,S-150):
        for y in (150,S-150): g.ring(x,y,78,4,gold); g.ring(x,y,62,2,gold); g.star(x,y,60,gold,8,.3)
    for sx in (-1,1):
        for r in (690,):  g.arc(C,C,r,90-62 if sx>0 else 90+8,90-8 if sx>0 else 90+62,3,gold)
    for y,r in ((230,52),(330,30),(S-330,30),(S-230,52)): g.star(C,y,r,gold,4,.14)
    g.crescent(C,440,46,math.pi/2,gold,.45); g.crescent(C,S-440,46,-math.pi/2,gold,.45)
    for _ in range(90):
        x,y=rng.uniform(150,S-150,2)
        if math.hypot(x-C,y-C)>420: g.star(x,y,rng.uniform(5,13),(214,190,128,200),4,.2)
    g.done(cv)
    Q=Image.new('RGBA',(1024,1024),(0,0,0,0))   # top left quarter
    def put(im,x,y,h,ang): place(Q,im,x,y,h,ang)
    put(white,300,620,620,28); put(white,620,300,620,62); put(moss,235,360,560,18); put(moss,360,235,560,72); put(white,330,330,600,45)
    cv.alpha_composite(mirror4(Q))
    glow=np.zeros((S,S,4),np.uint8); yy,xx=np.mgrid[0:S,0:S]; a=np.clip(1-np.hypot(xx-C,yy-C)/420,0,1)**1.6*150
    glow[...,:3]=(246,236,200); glow[...,3]=a.astype(np.uint8); cv.alpha_composite(Image.fromarray(glow,'RGBA'))
    g=Lines()
    for i in range(72):
        a=i*math.pi/36; g.line([(C+205*math.cos(a),C+205*math.sin(a)),(C+(262 if i%2 else 300)*math.cos(a),C+(262 if i%2 else 300)*math.sin(a))],2.5,gold)
    for s in (-1,1):
        g.crescent(C+s*262,C,170,0 if s>0 else math.pi,gold,.5); g.crescent(C+s*262,C,148,0 if s>0 else math.pi,pale,.55)
    g.done(cv,10); moon(C,C,185,.5); save(cv,'1-sage')

def thorn():
    cv=cloth((20,20,23),(9,8,10)); bronze=(166,112,76,255); dim=(122,86,62,255); ash=(150,140,128,255)
    g=Lines(); g.rect(52,3,dim); g.rect(70,5,bronze); g.rect(88,2,dim)
    r=np.random.RandomState(3)
    def twig(x,y,a,l,w,depth,col):
        pts=[(x,y)]
        for i in range(6):
            a+=r.normal(0,.16); x+=l/6*math.cos(a); y+=l/6*math.sin(a); pts.append((x,y))
            if r.rand()<.75:
                s=1 if r.rand()<.5 else -1; g.line([(x,y),(x+22*math.cos(a+s*1.1),y+22*math.sin(a+s*1.1))],max(1.5,w*.35),col)
            if depth>0 and r.rand()<.42: twig(x,y,a+(1 if r.rand()<.5 else -1)*r.uniform(.5,1.0),l*.55,w*.6,depth-1,col)
        for i in range(len(pts)-1): g.line(pts[i:i+2],max(1.2,w*(1-i/8)),col)
    H=C
    # a vine along each edge, meeting at the middle; mirrored by drawing with the same seed
    def edge(tf):
        r.seed(7)
        pts=[(x,150+34*math.sin(x/120)) for x in np.linspace(150,C,90)]
        for fx in (False,True):
            P=[tf(S-x if fx else x,y) for x,y in pts]; g.line(P,7,bronze)
        for i in range(6,88,7):
            x,y=pts[i]; a=(-.9 if (i//7)%2 else .9); seed=int(r.randint(1e6))
            for fx in (False,True):
                r.seed(seed)
                sub=lambda u,v: tf(S-u if fx else u,v)
                q=sub(x,y); q2=sub(x+math.cos(a)*50,y+math.sin(a)*50); ang=math.atan2(q2[1]-q[1],q2[0]-q[0])
                twig(q[0],q[1],ang,r.uniform(80,150),4.5,1,bronze)
    for tf in (lambda u,v:(u,v), lambda u,v:(u,S-v), lambda u,v:(v,u), lambda u,v:(S-v,u)): edge(tf)
    # bare shrubs rising from the lower corners
    for fx in (False,True):
        r.seed(21)
        for a,l in ((-1.62,430),(-1.25,370),(-1.0,300),(-1.95,330),(-.55,300)):
            x=330 if not fx else S-330
            twig(x,S-190,a if not fx else math.pi-a,l,9,2,dim)
    for fx in (False,True):
        r.seed(33)
        for k in range(90):
            x=r.uniform(170,560); y=S-r.uniform(150,330)*(1-(x-170)/700); x=S-x if fx else x
            a=r.uniform(-2.4,-.7)
            for j in (-.5,0,.5):
                L_=r.uniform(20,34); g.line([(x,y),(x+L_*math.cos(a+j),y+L_*math.sin(a+j))],3,ash if k%3 else bronze)
            if k%5==0: g.dot(x,y-28,7,(196,170,132,255))
    for x in (C,):
        for y in (150,S-150): g.ring(x,y,44,3,bronze); g.dot(x,y,34,(20,20,23,255)); g.star(x,y,34,bronze,8,.35)
    for y in (C,):
        for x in (150,S-150): g.ring(x,y,44,3,bronze); g.star(x,y,34,bronze,8,.35)
    for x,y,a in ((250,250,math.pi*.25),(S-250,250,math.pi*.75),(250,S-260,-math.pi*.25),(S-250,S-260,-math.pi*.75)):
        g.crescent(x,y,74,a+math.pi,(196,128,86,255),.5); g.star(x+52*math.cos(a),y+52*math.sin(a),24,(222,206,170,255))
    for _ in range(150):
        x,y=rng.uniform(110,S-110,2)
        if min(x,y,S-x,S-y)<420: g.star(x,y,rng.uniform(4,11),(190,170,140,int(rng.uniform(90,220))),4,.2)
    g.done(cv,6)
    g=Lines(); g.ring(C,S-330,128,3,bronze); g.ring(C,S-330,146,1.5,dim)
    for s_ in (-1,1): g.crescent(C+s_*215,S-330,66,0 if s_>0 else math.pi,(196,128,86,255),.5)
    g.done(cv,6); moon(C,S-330,108,.5)
    save(cv,'2-thorn')

def pomegranate():
    cv=cloth((222,206,170),(16,14,10)); ink=(74,48,38,255); gold=(158,120,62,255); night=(30,36,52,255)
    pom=tone(cut('merian-insects/cards/mi-11.webp',(30,245,370,540),thr=17,keep=.05),1.02,(.96,.9,.84))
    blue=tone(cut('merian-insects/cards/mi-11.webp',(222,100,400,290),thr=17,keep=.3),1.05,(.95,.92,.9))
    moth=tone(cut('merian-insects/cards/mi-24.webp',(125,88,405,278),thr=17,keep=.3),1,(.95,.9,.84))
    wine=tone(cut('redoute-roses/cards/ro-19.webp',(20,20,480,600)),.95,(.78,.5,.5))
    g=Lines(); g.rect(52,9,ink); g.rect(76,2.5,gold); g.rect(96,2.5,gold)
    for t in np.linspace(120,S-120,90):
        for x,y in ((t,86),(t,S-86),(86,t),(S-86,t)): g.dot(x,y,4,gold)
    for _ in range(420):
        x,y=rng.uniform(140,S-140,2); g.dot(x,y,rng.uniform(1.5,3.5),(150,112,70,150))
    g.done(cv)
    Q=Image.new('RGBA',(1024,1024),(0,0,0,0))
    leafy=tone(cut('redoute-roses/cards/ro-23.webp',(20,20,480,600)),.9,(.8,.62,.55))
    place(Q,leafy,430,235,470,-78); place(Q,leafy,235,430,470,-12,True)
    place(Q,pom,335,335,540,42)
    cv.alpha_composite(mirror4(Q))
    for x,y,a in ((C,300,0),(C,S-300,180)): place(cv,moth,x,y,230,a)
    for x,y,a in ((290,C,90),(S-290,C,-90)): place(cv,blue,x,y,240,a)
    g=Lines(); g.dot(C,C,420,night); g.ring(C,C,420,10,gold); g.ring(C,C,398,2.5,gold); g.ring(C,C,250,2.5,gold)
    for i in range(96):
        a=i*math.pi/48; g.dot(C+444*math.cos(a),C+444*math.sin(a),5,gold)
    for _ in range(160):
        a=rng.uniform(0,6.28); r=rng.uniform(0,235); g.dot(C+r*math.cos(a),C+r*math.sin(a),rng.uniform(1.2,3),(222,200,150,180))
    g.done(cv,12)
    for i in range(8): 
        a=i*math.pi/4-math.pi/2; moon(C+324*math.cos(a),C+324*math.sin(a),54,(i/8+.5)%1)
    moon(C,C,150,.5); save(cv,'3-pomegranate')

def owls():
    cv=cloth((16,17,20),(14,13,12)); gold=(182,148,88,255); dim=(128,104,66,255)
    horned=tone(cut('audubon-birds/cards/ab-31.webp',(30,95,458,632),thr=16,keep=.05),.8,(.9,.84,.74))
    barred=tone(cut('audubon-birds/cards/ab-22.webp',(35,55,458,680),thr=16,keep=.05),.8,(.9,.84,.74))
    g=Lines(); g.rect(48,8,gold); g.rect(72,2,dim); g.rect(112,2,dim); g.rect(126,5,gold)
    for t in np.linspace(150,S-150,60):
        for x,y in ((t,92),(t,S-92),(92,t),(S-92,t)): g.star(x,y,13,gold,4,.3)
    g.ring(C,C,640,4,gold); g.ring(C,C,540,4,gold); g.ring(C,C,522,1.5,dim); g.ring(C,C,662,1.5,dim)
    for i in range(144):
        a=i*math.pi/72; g.line([(C+662*math.cos(a),C+662*math.sin(a)),(C+(690 if i%6==0 else 676)*math.cos(a),C+(690 if i%6==0 else 676)*math.sin(a))],2,dim)
    for s in (-1,1):
        for pts in (((190,520),(300,420),(400,500),(540,450),(600,300),(480,210)),((200,1150),(290,1010),(215,880),(300,760))):
            P=[(C+s*(C-x),y) for x,y in pts]; g.line(P,2,dim)
            for i,(x,y) in enumerate(P): g.star(x,y,24 if i%2==0 else 12,gold)
    for _ in range(600):
        x,y=rng.uniform(150,S-150,2)
        if math.hypot(x-C,y-C)>690 or math.hypot(x-C,y-C)<500: g.dot(x,y,rng.choice([1.5,2.5,3.5],p=[.6,.3,.1]),(206,182,130,int(rng.uniform(60,200))))
    g.done(cv)
    for i in range(16):
        a=i*math.pi/8-math.pi/2; moon(C+590*math.cos(a),C+590*math.sin(a),38,(i/16+.5)%1)
    place(cv,horned,430,S-490,720,0,False,22); place(cv,horned,S-430,S-490,720,0,True,22)
    g=Lines()
    for i in range(48):
        a=i*math.pi/24; L_=250 if i%2==0 else 195; g.line([(C+150*math.cos(a),250+150*math.sin(a)),(C+L_*math.cos(a),250+L_*math.sin(a))],3,gold)
    g.dot(C,250,150,(16,17,20,255)); g.ring(C,250,140,5,gold); g.done(cv,8)
    moon(C,250,112,.5)
    g=Lines(); g.crescent(C,S-250,130,math.pi/2,gold,.4); g.star(C,S-285,48,(226,206,160,255),8,.25); g.done(cv,8)
    save(cv,'4-owls')

def embroidery():
    cv=cloth((17,28,46),(12,16,24)); gold=(206,172,100,255); deep=(150,122,72,255)
    g=Lines()
    def stitch(P,w,c=gold,dash=20,gap=9):
        P=np.array(P,float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; t=0
        while t<d[-1]:
            u=np.linspace(t,min(t+dash,d[-1]),4); g.line(list(zip(np.interp(u,d,P[:,0]),np.interp(u,d,P[:,1]))),w,c); t+=dash+gap
    circ=lambda r,x=C,y=C: [(x+r*math.cos(a),y+r*math.sin(a)) for a in np.linspace(0,2*math.pi,int(r*1.2)+30)]
    for r,w in ((250,9),(232,4),(640,4)): stitch(circ(r),w)
    for i in range(96):
        a=i*math.pi/48; L_=(470,330,390,330)[i%4]
        stitch([(C+272*math.cos(a),C+272*math.sin(a)),(C+L_*math.cos(a),C+L_*math.sin(a))],5,gold,16,6)
        if i%4==0: g.dot(C+492*math.cos(a),C+492*math.sin(a),9,gold)
        elif i%4==2: g.dot(C+410*math.cos(a),C+410*math.sin(a),6,gold)
    for s in (-1,1):
        base=0 if s>0 else math.pi
        for r,w in ((560,6),(600,3),(690,3)):
            stitch([(C+r*math.cos(a),C+r*math.sin(a)) for a in np.linspace(base-.78,base+.78,200)],w)
        for k,a in enumerate(np.linspace(base-.74,base+.74,17)):
            (g.star(C+645*math.cos(a),C+645*math.sin(a),30,gold,4,.16) if k%2==0 else g.dot(C+645*math.cos(a),C+645*math.sin(a),8,gold))
        x=C+s*800; g.crescent(x,C,115,base,gold,.45)
        for i in range(24):
            a=i*math.pi/12; g.line([(x-s*40+38*math.cos(a),C+38*math.sin(a)),(x-s*40+(62 if i%2 else 82)*math.cos(a),C+(62 if i%2 else 82)*math.sin(a))],3,gold)
    for y,s in ((300,1),(S-300,-1)):
        g.dot(C,y,58,gold); g.dot(C,y,40,(17,28,46,255)); g.dot(C,y,24,gold)
        for i in range(32):
            a=i*math.pi/16; g.line([(C+74*math.cos(a),y+74*math.sin(a)),(C+(100 if i%2 else 130)*math.cos(a),y+(100 if i%2 else 130)*math.sin(a))],4,gold)
        for sx in (-1,1):
            for k in range(1,9):
                x=C+sx*(130+k*52); yy_=y+s*k*k*3.2; (g.star(x,yy_,26-k,gold) if k%2 else g.dot(x,yy_,11-k*.7,gold))
    for k,(y,x0) in enumerate(((110,150),(146,260),(182,420))):
        for yy_ in (y,S-y):
            for sx in (-1,1):
                stitch([(C+sx*(C-x0),yy_),(C+sx*230,yy_)],5,gold if k==0 else deep,28,12); g.star(C+sx*(C-x0+34),yy_,22,gold)
    for _ in range(260):
        x,y=rng.uniform(120,S-120,2)
        if math.hypot(x-C,y-C)>700: g.star(x,y,rng.uniform(5,12),(206,172,100,int(rng.uniform(90,230))),4,.22)
    g.done(cv,5)
    a=np.array(cv).astype(np.float32); m=(a[...,0]>110)&(a[...,0]>a[...,2]*1.3)   # thread sheen
    yy,xx=np.mgrid[0:S,0:S]; sheen=1+.22*np.sin((xx+yy)*.9)*np.sin((xx-yy)*.045)
    a[...,:3][m]=np.clip(a[...,:3][m]*sheen[m][:,None],0,255); save(Image.fromarray(a.astype(np.uint8),'RGBA'),'5-gold')

def tree():
    cv=cloth((21,20,24),(22,16,14)); gold=(178,140,92,255); r=np.random.RandomState(12)
    g=Lines()
    barks=((92,62,42,255),(138,96,62,255),(184,138,92,255))
    def limb(x,y,a,l,w,depth,up):
        pts=[(x,y)]; curl=r.normal(0,.13)
        for i in range(7):
            a+=curl+r.normal(0,.09)+up*math.atan2(math.sin(-math.pi/2-a),math.cos(-math.pi/2-a))*.035
            x+=l/7*math.cos(a); y+=l/7*math.sin(a); pts.append((x,y))
        for i in range(7):
            ww=w*(1-.42*i/7); seg=pts[i:i+2]; g.line(seg,ww,barks[0]); g.dot(*seg[1],ww/2,barks[0])
            if ww>6:
                for off,c in ((-.22,barks[1]),(.12,barks[1]),(-.34,barks[2])):
                    g.line([(px+off*ww*math.sin(a),py-off*ww*math.cos(a)) for px,py in seg],ww*.12,c)
        if depth>0:
            for k in (-1,1): limb(x,y,a+k*r.uniform(.35,.75),l*r.uniform(.68,.84),w*.6,depth-1,up)
            if r.rand()<.6: limb(*pts[4],a+(1 if r.rand()<.5 else -1)*r.uniform(.6,1.1),l*.55,w*.34,max(depth-2,0),up)
        else:
            for k in range(3):
                q=(x+r.normal(0,16),y+r.normal(0,16)); g.dot(*q,r.uniform(3,7),(186,150,100,220) if k else (112,128,88,235))
    base=(C,C+300)
    for a,l,w in ((-math.pi/2-.62,210,62),(-math.pi/2+.62,210,62),(-math.pi/2-.08,240,58)): limb(C,C+90,a,l,w,5,1)
    for i in range(7):
        g.line([(C-48+i*16+6*math.sin(t/35+i),C+90+t) for t in range(0,240,8)],24,barks[0]); g.line([(C-48+i*16+6*math.sin(t/35+i)-4,C+90+t) for t in range(0,240,8)],4,barks[1 if i%2 else 2])
    for a,l,w in ((math.pi/2-1.05,170,50),(math.pi/2+1.05,170,50),(math.pi/2-.4,150,40),(math.pi/2+.4,150,40)): limb(C,C+300,a,l,w,3,0)
    g.ring(C,C,712,5,gold); g.ring(C,C,880,5,gold); g.ring(C,C,694,1.5,gold); g.ring(C,C,898,1.5,gold)
    for _ in range(500):
        x,y=rng.uniform(60,S-60,2); d=math.hypot(x-C,y-C)
        if d<690 or d>915: g.dot(x,y,rng.choice([1.4,2.4,3.4],p=[.6,.3,.1]),(200,170,120,int(rng.uniform(60,200))))
    for x in (185,S-185):
        for y in (185,S-185):
            g.ring(x,y,86,3,gold); g.star(x,y,74,gold,8,.3); g.dot(x,y,13,(21,20,24,255))
    g.done(cv,10)
    for i in range(24):
        a=i*math.pi/12-math.pi/2; moon(C+796*math.cos(a),C+796*math.sin(a),58 if i%6==0 else 48,(i/24+.5)%1)
    save(cv,'6-tree')

for f in (sys.argv[1:] or ['sage','thorn','pomegranate','owls','embroidery','tree']): globals()[f]()

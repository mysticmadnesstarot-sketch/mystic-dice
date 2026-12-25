import numpy as np, math, random
from contourpy import contour_generator
D=1448.15; ST=3.0; N=int(2*D/ST)+3
ax=np.arange(N)*ST-D-ST
GX,GY=np.meshgrid(ax,ax)
RR=np.hypot(GX,GY); TH=np.arctan2(GY,GX)
def dia(m): return (np.abs(GX)+np.abs(GY)<D-m*1.41421)
def samp(A,x,y):
    i=np.clip(((np.asarray(y)+D+ST)/ST),0,N-1.01); j=np.clip(((np.asarray(x)+D+ST)/ST),0,N-1.01)
    a=i.astype(int);b=j.astype(int);u=i-a;v=j-b
    return (A[a,b]*(1-v)+A[a,b+1]*v)*(1-u)+(A[a+1,b]*(1-v)+A[a+1,b+1]*v)*u
def noise(scale,seed=0,oct=3,shape=None):
    r=np.random.RandomState(seed); out=np.zeros((N,N)); amp=1;tot=0
    for o in range(oct):
        n=int(2*D/scale)+4; g=r.rand(n,n)*2-1
        t=np.arange(N)*(n-2)/N; a=t.astype(int); f=t-a; f=f*f*(3-2*f)
        rows=g[a]*(1-f)[:,None]+g[a+1]*f[:,None]
        out+=amp*(rows[:,a]*(1-f)[None]+rows[:,a+1]*f[None]); tot+=amp; amp*=.5; scale/=2
    return out/tot
def ss(a,b,x):
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def I(p): return '%d %d'%(round(p[0]*10),round(p[1]*10))
def poly(P,close=True):
    Q=np.round(np.asarray(P)*10).astype(int); d=np.diff(Q,axis=0)
    return 'M%d %dl'%tuple(Q[0])+' '.join('%d %d'%(a,b) for a,b in d)+('z' if close else '')
def smooth(P,n=10,closed=False):
    P=np.asarray(P,float)
    if closed: Q=np.vstack([P[-1],P,P[0],P[1]])
    else: Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]])
    t=np.linspace(0,1,n,endpoint=False)[:,None]; o=[]
    for i in range(1,len(Q)-2):
        a,b,c,d=Q[i-1:i+3]
        o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t**2+(3*b-a-3*c+d)*t**3))
    o=np.vstack(o)
    return o if closed else np.vstack([o,P[-1]])
_r=np.random.RandomState(7)
def ribbon(P,w,taper=(0,0),jit=.08):
    """variable width stroke; w scalar or array full width; taper fraction at each end"""
    P=np.asarray(P,float)
    if len(P)<2: return ''
    T=np.gradient(P,axis=0); L=np.hypot(*T.T)+1e-9; Nn=np.c_[-T[:,1],T[:,0]]/L[:,None]
    s=np.linspace(0,1,len(P)); W=np.ones(len(P))*w/2.
    if taper[0]: W=W*np.clip(s/taper[0],0,1)**.6
    if taper[1]: W=W*np.clip((1-s)/taper[1],0,1)**.6
    if jit:
        k=max(3,len(P)//6); W=W*(1+jit*np.interp(s,np.linspace(0,1,k),_r.randn(k)))
    return poly(np.vstack([P+Nn*W[:,None],(P-Nn*W[:,None])[::-1]]))
def dot(x,y,r):
    n=7 if r<4 else 12 if r<12 else 28
    a=np.linspace(0,2*math.pi,n,endpoint=False)+_r.rand()
    rr=r*(1+(.1 if r<4 else .045 if r<12 else .02)*_r.randn(n)); return poly(np.c_[x+rr*np.cos(a),y+rr*np.sin(a)])
def circle(x,y,r,w,jit=.06,a0=0,a1=2*math.pi):
    n=max(16,int(r*abs(a1-a0)/7)); a=np.linspace(a0,a1,n); return ribbon(np.c_[x+r*np.cos(a),y+r*np.sin(a)],w,jit=jit)
def engrave(curves,tone,sp,lo=.07,hi=.92,jit=.05):
    """classic engraving: line weight carries the tone"""
    out=[]
    for P in curves:
        t=samp(tone,P[:,0],P[:,1]); t=np.minimum(t,hi)
        on=t>lo
        if not on.any(): continue
        e=np.flatnonzero(np.diff(np.r_[0,on.astype(int),0]))
        for a,b in zip(e[::2],e[1::2]):
            if b-a<3: continue
            w=t[a:b]*sp
            if b-a<len(P): w[0]*=.25; w[-1]*=.25
            out.append(ribbon(P[a:b],w,jit=jit))
    return ''.join(out)
def lines(ang,sp,H=None,k=0,wav=0,seed=1,ext=D,step=6):
    c,s=math.cos(ang),math.sin(ang); u=np.arange(-ext,ext,step); o=[]
    r=np.random.RandomState(seed)
    for v in np.arange(-ext,ext,sp):
        vv=v+wav*np.sin(u/170+v/230)+r.randn()*sp*.05
        x=u*c-vv*s; y=u*s+vv*c
        if H is not None:
            h=samp(H,x,y)*k; x=x+h*s; y=y-h*c
        o.append(np.c_[x,y])
    return o
def rings(cx,cy,r0,r1,sp,D_=None,step=6):
    o=[]
    for r in np.arange(r0,r1,sp):
        a=np.linspace(0,2*math.pi,max(20,int(2*math.pi*r/step)))+r*2.399; rr=r
        if D_ is not None: rr=r+samp(D_,cx+r*np.cos(a),cy+r*np.sin(a))
        o.append(np.c_[cx+rr*np.cos(a),cy+rr*np.sin(a)])
    return o
def spokes(cx,cy,r0,r1,n,step=6,off=0):
    r=np.arange(r0,r1,step); return [np.c_[cx+r*math.cos(a),cy+r*math.sin(a)] for a in np.arange(n)*2*math.pi/n+off]
def contour(F,lev=0,w=5,mn=20,fill=False,taper=False):
    g=contour_generator(ax,ax,F); o=[]
    if fill:
        for P in g.lines(lev):
            if len(P)>mn: o.append(poly(P[::2]))
        return ''.join(o)
    for P in g.lines(lev):
        if len(P)<mn: continue
        P=P[::2]; ww=w
        if callable(w): ww=w(P)
        o.append(ribbon(P,ww))
    return ''.join(o)
def stipple(dens,n,rmin=1.2,rmax=3.4,seed=1,mind=None):
    """poisson-like stipple by variable-radius rejection"""
    r=np.random.RandomState(seed); cell={} ; o=[]; C=14.
    xs=r.uniform(-D,D,n); ys=r.uniform(-D,D,n); ds=samp(dens,xs,ys); rr=r.rand(n)
    for x,y,d,q in zip(xs,ys,ds,rr):
        if d<.03 or q>d*1.6: continue
        m=5+10*(1-min(d,1)); i,j=int(x//C),int(y//C); ok=True
        for a in(-1,0,1):
            for b in(-1,0,1):
                for px,py in cell.get((i+a,j+b),()):
                    if (px-x)**2+(py-y)**2<m*m: ok=False;break
                if not ok:break
            if not ok:break
        if ok:
            cell.setdefault((i,j),[]).append((x,y)); o.append(dot(x,y,rmin+(rmax-rmin)*min(1,d)*r.rand()**.7))
    return ''.join(o)
R2=math.sqrt(.5)
def edge(k,s,d):
    """side k, s along (-1024..1024), d inset -> upright coords"""
    s=np.asarray(s,float); d=np.asarray(d,float)*np.ones_like(s); x=s; y=-(1024-d)
    a=k*math.pi/2+math.pi/4; c,q=math.cos(a),math.sin(a)
    return np.c_[np.atleast_1d(x*c-y*q),np.atleast_1d(x*q+y*c)]
def frame(d,w):
    return ''.join(ribbon(edge(k,np.linspace(-1024+d-w/2,1024-d+w/2,90),d),w,jit=.07) for k in range(4))
def rot(P,a,s=1,x=0,y=0,flip=1):
    P=np.asarray(P,float)*[flip*s,s]; c,q=math.cos(a),math.sin(a); return np.c_[P[:,0]*c-P[:,1]*q+x,P[:,0]*q+P[:,1]*c+y]
def star(x,y,r,n=8,inner=.32,rot_=-math.pi/2):
    a=np.arange(2*n)*math.pi/n+rot_; rr=np.where(np.arange(2*n)%2==0,r,r*inner)
    if n>=8: rr[2::4]*=.62
    return poly(np.c_[x+rr*np.cos(a),y+rr*np.sin(a)])
class Cloth:
    def __init__(s,name,bg,seed=3): s.n=name;s.bg=bg;s.l=[];s.seed=seed
    def add(s,d,c,rule=False): s.l.append('<path fill="%s"%s d="%s"/>'%(c,' fill-rule="evenodd"' if rule else '',d if isinstance(d,str) else ''.join(d)))
    def save(s,salt=900,weave=.3):
        r=np.random.RandomState(5); sl=''.join(dot(*(r.uniform(-1000,1000,2)@np.array([[R2,R2],[-R2,R2]])*1.0),r.uniform(.6,2.1)) for _ in range(salt))
        s.add(sl,s.bg)
        o='''<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 2048 2048"><defs><filter id="w" x="0" y="0" width="100%%" height="100%%"><feTurbulence type="fractalNoise" baseFrequency=".5 .02" numOctaves="2" seed="3" result="a"/><feTurbulence type="fractalNoise" baseFrequency=".02 .5" numOctaves="2" seed="8" result="b"/><feBlend in="a" in2="b" mode="multiply"/><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .9 0 0 0 -.12"/></filter><clipPath id="c"><rect width="2048" height="2048" rx="14"/></clipPath></defs><g clip-path="url(#c)"><rect width="2048" height="2048" fill="%s"/><g transform="translate(1024 1024) rotate(-45) scale(.1)">%s</g><rect width="2048" height="2048" filter="url(#w)" opacity="%s"/></g></svg>'''%(s.bg,'\n'.join(s.l),weave)
        open('/tmp/br/mats2/%s.svg'%s.n,'w').write(o); print(s.n,len(o)//1024,'KB')
# ---- hand as signed distance / height field
def seg(X,Y,pts,rad):
    best=np.full(X.shape,9.)
    for (x0,y0),(x1,y1),r0,r1 in zip(pts,pts[1:],rad,rad[1:]):
        dx,dy=x1-x0,y1-y0; t=np.clip(((X-x0)*dx+(Y-y0)*dy)/(dx*dx+dy*dy),0,1)
        best=np.minimum(best,np.hypot(X-x0-t*dx,Y-y0-t*dy)-(r0+(r1-r0)*t))
    return best
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
FING=dict(index=([(-.26,-.02),(-.31,-.28),(-.335,-.54),(-.345,-.76)],[.098,.09,.082,.066]),
 middle=([(-.065,-.06),(-.075,-.38),(-.08,-.66),(-.08,-.90)],[.102,.094,.086,.069]),
 ring=([(.13,-.03),(.165,-.32),(.185,-.58),(.195,-.80)],[.098,.09,.081,.065]),
 little=([(.31,.08),(.385,-.14),(.43,-.34),(.455,-.51)],[.085,.076,.068,.056]))
THUMB=([(-.16,.56),(-.40,.30),(-.55,.08),(-.63,-.14)],[.20,.125,.105,.074])
def hand(X,Y):
    """returns sdf, height in hand units; fingers up, thumb left"""
    palm=np.full(X.shape,9.)
    for b,w,r in (((-.24,.06),(-.10,.66),.14),((-.06,.03),(-.03,.7),.15),((.12,.05),(.05,.7),.15),((.27,.14),(.13,.66),.125)):
        palm=smin(palm,seg(X,Y,[b,w],[r,.17]),.05)
    palm=smin(palm,seg(X,Y,[(0,.7),(0,1.6)],[.205,.23]),.12)
    th=seg(X,Y,*THUMB); body=smin(palm,th,.10)
    f=np.full(X.shape,9.); 
    for k in FING: f=np.minimum(f,seg(X,Y,*FING[k]))
    sd=smin(body,f,.03)
    hf=np.sqrt(np.clip(-f,0,.1)/.1)*.10; hb=np.sqrt(np.clip(-body,0,.22)/.22)*.17
    H=np.maximum(hf,hb*ss(-.12,.1,Y)+hf*0)
    return sd,H,f,th
def shade(H,scale,lx=-.6,ly=-.6,lz=.55):
    gy,gx=np.gradient(H*scale,ST); n=np.sqrt(gx**2+gy**2+1); return np.clip((-gx*lx-gy*ly+lz)/n/math.sqrt(lx*lx+ly*ly+lz*lz),0,1)

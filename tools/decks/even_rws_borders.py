# The 1909 deck was scanned from real cards, and most were cut off centre: the printed frame runs into one edge and
# leaves a wide border on the other. This finds each card's printed frame, sets it square in the middle, and gives it
# the same border on every side in that card's own paper colour. The picture itself is not redrawn or cropped.
# python3 tools/decks/even_rws_borders.py <in dir> <out dir>
import sys,glob,os,numpy as np,cv2
from PIL import Image
W,H,M,S=400,692,15,3
RATIO=1.757 # printed frame, height over width
def peak(dark,lo,hi,rev,near=None):
    """Outermost strong line in dark (rows x cols), looking in from the edge."""
    f=cv2.dilate(dark,np.ones((1,3),np.uint8))[:,::(-1 if rev else 1)].mean(0)[:hi]; best=None
    top=f[lo:].max()
    if near is not None: # past the scan's shadow along the card's own edge, the first full-width line is the printed frame
        for x in range(13,62):
            if f[x]>=.72: return x+int(np.argmax(f[x:x+5]))
        print('  no clear bottom line; going by proportion')
        a,b=max(0,int(near)-21),int(near)+20; g=f[a:b]*(1-.012*np.abs(np.arange(a,b)[:len(f[a:b])]-near)); return a+int(np.argmax(g))
    for x in range(lo,hi):
        if f[x]>=max(.42,top*.72):
            e=min(hi,x+6); return x+int(np.argmax(f[x:e]))
    return lo+int(np.argmax(f[lo:]))
def line(dark,rev,near=None):
    h,w=dark.shape; hi=int(w*.13); n=7; ys=[];xs=[]
    g=peak(dark[int(h*.08):int(h*.92)],1,hi,rev,near)
    for i in range(n):
        a,b=int(h*(.05+.9*i/n)),int(h*(.05+.9*(i+1)/n)); seg=cv2.dilate(dark[a:b],np.ones((1,2),np.uint8))[:,::(-1 if rev else 1)].mean(0); l,r=max(0,g-7),g+8; k=l+int(np.argmax(seg[l:r]))
        if seg[k]>.4: ys.append((a+b)/2); xs.append(k)
    if len(xs)<3: return np.array([0,g]),g
    c=np.polyfit(ys,xs,1); r=np.abs(np.polyval(c,ys)-xs)
    if r.max()>2.5 and len(xs)>4: k=r<=np.sort(r)[-2]; c=np.polyfit(np.array(ys)[k],np.array(xs)[k],1)
    if abs(c[0])>.03: c=np.array([0,np.median(xs)])
    return c,g
def even(p,tone):
    im=np.array(Image.open(p).convert('RGB')); h,w=im.shape[:2]; lum=cv2.cvtColor(im,cv2.COLOR_RGB2GRAY); dark=(lum<112).astype(np.uint8)
    L,_=line(dark,False); R,_=line(dark,True); T,_=line(dark.T.copy(),False); fw=(w-1-np.polyval(R,h/2))-np.polyval(L,h/2); B,_=line(dark.T.copy(),True,h-1-(np.polyval(T,w/2)+fw*RATIO))
    left=lambda y:np.polyval(L,y); right=lambda y:w-1-np.polyval(R,y); top=lambda x:np.polyval(T,x); bot=lambda x:h-1-np.polyval(B,x)
    def meet(v,q):
        x,y=w/2,h/2
        for _ in range(8): x=v(y); y=q(x)
        return [x,y]
    o=1.6; P=np.float32([meet(left,top),meet(right,top),meet(right,bot),meet(left,bot)])+np.float32([[-o,-o],[o,-o],[o,o],[-o,o]])
    mar=[P[0][0],P[0][1],w-1-P[2][0],h-1-P[2][1]]
    Q=np.float32([[M,M],[W-M,M],[W-M,H-M],[M,H-M]])*S
    out=cv2.warpPerspective(cv2.resize(im,(w*S,h*S),interpolation=cv2.INTER_CUBIC),cv2.getPerspectiveTransform((P+.5)*S,Q),(W*S,H*S),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    # this card's own paper, from whatever border it has
    m=np.ones((h,w),bool); yy,xx=np.mgrid[0:h,0:w]; m&=(xx<left(yy)-4)|(xx>right(yy)+4)|(yy<top(xx)-4)|(yy>bot(xx)+4); m&=(xx>5)&(xx<w-6)&(yy>5)&(yy<h-6)&(lum>150)
    own=np.median(im[m],0) if m.sum()>300 else tone; col=own*.65+tone*.35
    r=np.random.default_rng(abs(hash(os.path.basename(p)))%2**31 if False else sum(map(ord,os.path.basename(p)))); n=lambda s,a:cv2.resize(r.normal(0,a,(max(2,H*S//s),max(2,W*S//s))).astype(np.float32),(W*S,H*S),interpolation=cv2.INTER_CUBIC)
    g=n(220,2.2)+n(40,1.6)+n(7,1.8)+n(2,1.6); X,Y=np.meshgrid(np.arange(W*S),np.arange(H*S)); e=np.minimum(np.minimum(X,W*S-1-X),np.minimum(Y,H*S-1-Y))/S; g-=np.clip(1-e/5,0,1)*7
    paper=col+g[...,None]*np.array([1,1.05,1.2])
    a=((X>=M*S)&(X<(W-M)*S)&(Y>=M*S)&(Y<(H-M)*S)).astype(np.float32); a=cv2.GaussianBlur(a,(0,0),S*.45)[...,None]
    res=out*a+paper*(1-a); return Image.fromarray(np.clip(res,0,255).astype(np.uint8)).resize((W,H),Image.LANCZOS),mar
if __name__=='__main__':
    src,dst=sys.argv[1:3]; os.makedirs(dst,exist_ok=True); fs=sorted(glob.glob(src+'/*.webp')); tone=np.median([np.median(np.array(Image.open(f).convert('RGB'))[60:-60,-9:-5].reshape(-1,3),0) for f in fs],0)
    for f in fs:
        im,mar=even(f,tone); im.save(os.path.join(dst,os.path.basename(f)),quality=88,method=6); print(os.path.basename(f)[:-5],*[round(float(v),1) for v in mar])

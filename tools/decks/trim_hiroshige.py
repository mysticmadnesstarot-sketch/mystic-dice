"""Famous Places: trim each scan to the printed picture and give every card the same cream border.
Run once after rebuilding the deck with build_art_oracle.py (hand-set edges are for those 500x750 cards)."""
import glob, pathlib, numpy as np
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parents[2]
def box(im):
    a=np.asarray(im.convert('RGB'),dtype=np.float32); H,W,_=a.shape
    def side(a):  # first long printed line in from the top edge of this view
        h,w,_=a.shape; band=a[:, int(w*.12):int(w*.88)]
        paper=np.median(a[2:7, int(w*.2):int(w*.8)].reshape(-1,3),axis=0)
        ink=(np.sqrt(((band-paper)**2).sum(2))>55).mean(1)
        if not (paper[0]>140 and paper[1]>125 and paper[2]>95 and paper[0]>=paper[2]): return 0  # no paper margin on this side
        for y in range(0,int(h*.12)):
            if ink[y]>.72 and ink[y+3]>.55: return y
        return 0
    t=side(a); b=side(a[::-1]); l=side(a.transpose(1,0,2)); r=side(a.transpose(1,0,2)[::-1])
    return (l,t,W-r,H-b)
fs=sorted(glob.glob(str(ROOT/'public/cards/decks/hiroshige-provinces/cards/*.webp')))
for i,f in enumerate(fs):
    im=Image.open(f).convert('RGB')
    bx={1:(38,52,462,703),4:(46,71,462,692),12:(30,48,480,701),33:(34,50,472,719),37:(39,56,473,703),44:(37,65,469,716)}.get(i+1) or box(im)
    d=im.crop(bx)
    k=min(468/d.width,718/d.height); w,h=round(d.width*k),round(d.height*k)
    if w>=468*.95: w=468
    if h>=718*.95: h=718
    card=Image.new('RGB',(500,750),(232,222,196)); card.paste(d.resize((w,h),Image.Resampling.LANCZOS),((500-w)//2,(750-h)//2)); d=card
    d.save(f,'WEBP',quality=86)
print(len(fs),'cards trimmed')

"""Reversible Water Margin back: the waves from Kuniyoshi's Guan Sheng print (card sk-04), flattened to five colours
and traced to vector, with MMTC-drawn blossoms. Needs opencv, vtracer and cairosvg. Run from anywhere."""
import io, math, os, pathlib, tempfile
import cv2, numpy as np, vtracer, cairosvg
from PIL import Image

DECK = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks/kuniyoshi-heroes'
TMP = pathlib.Path(tempfile.mkdtemp())
im=cv2.imread(str(DECK / 'cards/sk-04.webp'))[0:170,0:212]
W,H=1000,1474
big=cv2.resize(im,(W,int(170*W/212)),interpolation=cv2.INTER_LANCZOS4)
big=cv2.bilateralFilter(big,11,45,9); big=cv2.medianBlur(big,5)
lab=cv2.cvtColor(big,cv2.COLOR_BGR2LAB).reshape(-1,3).astype(np.float32)
cv2.setRNGSeed(3)
_,lbl,cen=cv2.kmeans(lab,5,None,(cv2.TERM_CRITERIA_EPS+cv2.TERM_CRITERIA_MAX_ITER,40,.3),5,cv2.KMEANS_PP_CENTERS)
order=np.argsort(cen[:,0]); rank=np.argsort(order)          # dark -> light
lv=rank[lbl.ravel()].reshape(big.shape[:2]).astype(np.float32)
th=lv.shape[0]
full=np.zeros((H,W),np.float32); full[:th]=lv
bot=np.zeros((H,W),np.float32); bot[H-th:]=lv[::-1,::-1]
yy,xx=np.mgrid[0:H,0:W]
# seam runs with the current, so the two halves meet along a streak
seam=H/2-(xx-W/2)*0.30+22*np.sin((xx-W/2)/85)
use_bot=yy>seam
use_bot=np.where(yy<H-th,False,np.where(yy>=th,True,use_bot))
lv=np.where(use_bot,bot,full).astype(np.uint8)
lv=cv2.medianBlur(lv,7)
# ink, deep water, streak, water, foam
pal=['#0f2444','#173d66','#1f5c86','#6f9fb5','#f2e7cb']
rgb=np.array([[int(c[i:i+2],16) for i in (5,3,1)] for c in pal],np.uint8)
cv2.imwrite(str(TMP / 'flat.png'),rgb[lv])
vtracer.convert_file(str(TMP / 'flat.png'),str(TMP / 'trace.svg'),vtracer.Config(clustering='color-cluster',filter_speckle=30,color_precision=8,layer_difference=4,path_precision=1))
svg=(TMP / 'trace.svg').read_text(); inner=svg[svg.index('>',svg.index('<svg'))+1:svg.rindex('</svg>')]

def blossom(x,y,r,a):
    s=''
    for k in range(5):
        s+=(f'<path transform="translate({x} {y}) rotate({a+72*k}) scale({r/50})" d="M0 0 C-30 -8 -40 -44 -16 -50 Q-6 -52 0 -42 Q6 -52 16 -50 C40 -44 30 -8 0 0 Z" '
            'fill="#c23f2b" stroke="#0f2444" stroke-width="4.5" stroke-linejoin="round"/>')
    s+=f'<g transform="translate({x} {y}) rotate({a}) scale({r/50})">'
    for k in range(7):
        t=k*2*math.pi/7
        s+=f'<path d="M0 0 L{19*math.cos(t):.1f} {19*math.sin(t):.1f}" stroke="#f2e7cb" stroke-width="2.6"/><circle cx="{21*math.cos(t):.1f}" cy="{21*math.sin(t):.1f}" r="3.4" fill="#f2e7cb"/>'
    return s+'<circle r="6" fill="#0f2444"/></g>'
half=blossom(590,650,92,8)+blossom(720,585,50,40)+'<path d="M440 690 q26 -34 62 -14 q-30 30 -62 14 Z" fill="#c23f2b" stroke="#0f2444" stroke-width="4"/>'
flowers=half+f'<g transform="rotate(180 {W/2} {H/2})">{half}</g>'
frame=(f'<rect x="20" y="20" width="{W-40}" height="{H-40}" fill="none" stroke="#0f2444" stroke-width="40"/>'
       f'<rect x="44" y="44" width="{W-88}" height="{H-88}" fill="none" stroke="#f2e7cb" stroke-width="8"/>')
out=f'<svg xmlns="http://www.w3.org/2000/svg" width="500" height="737" viewBox="0 0 {W} {H}">{inner}{flowers}{frame}</svg>'
png=cairosvg.svg2png(bytestring=out.encode(),output_width=500)
Image.open(io.BytesIO(png)).convert('RGB').save(DECK / 'back-v3.webp','WEBP',quality=90)

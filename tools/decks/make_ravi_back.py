"""The Ravi Varma Press card back (original MMTC design). Run from anywhere."""
import math,random,io
from playwright.sync_api import sync_playwright
from PIL import Image
random.seed(7)
W,H,cx,cy=500,700,250,350
GOLD='#e8b64c';CREAM='#f8e7bd';RED='#8e1f2c';DEEP='#5e1220';TEAL='#146a6a';ROSE='#e4607a';PINK='#f4a3ae';ORANGE='#ee8a2a';LEAF='#2f7d4f';INK='#3a0b14'
def P(a,r): t=math.radians(a); return (cx+r*math.sin(t), cy-r*math.cos(t))
def petal(a,r0,r1,w,fill,stroke=GOLD,sw=1.6,ox=cx,oy=cy):
    return (f'<g transform="translate({ox},{oy}) rotate({a})"><path d="M0,{-r0} C{w},{-(r0+(r1-r0)*.3)} {w*.8},{-(r0+(r1-r0)*.75)} 0,{-r1} C{-w*.8},{-(r0+(r1-r0)*.75)} {-w},{-(r0+(r1-r0)*.3)} 0,{-r0}Z" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/></g>')
def marigold(x,y,r,c,c2):
    s=''
    for ring,(rr,n,col) in enumerate([(r,14,c),(r*.68,11,c2),(r*.38,8,c)]):
        for i in range(n):
            a=2*math.pi*(i+ring*.5)/n
            s+=f'<circle cx="{x+rr*.7*math.cos(a):.1f}" cy="{y+rr*.7*math.sin(a):.1f}" r="{rr*.34:.1f}" fill="{col}" stroke="{INK}" stroke-width=".5"/>'
    return s+f'<circle cx="{x}" cy="{y}" r="{r*.2}" fill="{c2}"/>'
def feather(x,y,a,s=1):
    g=f'<g transform="translate({x},{y}) rotate({a}) scale({s})">'
    for i in range(-13,14):
        g+=f'<path d="M0,42 Q{i*1.6},10 {i*2.6},{-34+abs(i)*1.7}" fill="none" stroke="{LEAF if i%2 else "#4aa06a"}" stroke-width="1.1"/>'
    for rx,ry,col in [(21,27,GOLD),(17,22,TEAL),(11.5,16,'#3aa7a0'),(7,11,'#1d2f6e')]:
        g+=f'<ellipse cx="0" cy="-8" rx="{rx}" ry="{ry}" fill="{col}"/>'
    return g+f'<ellipse cx="0" cy="-12" rx="3" ry="4" fill="{CREAM}"/></g>'
s=f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">'
s+=f'<defs><radialGradient id="bg" cx="50%" cy="50%" r="72%"><stop offset="0" stop-color="#c8404a"/><stop offset=".45" stop-color="{RED}"/><stop offset="1" stop-color="{DEEP}"/></radialGradient><radialGradient id="halo"><stop offset="0" stop-color="#fff3c4"/><stop offset=".55" stop-color="#f6c65a"/><stop offset="1" stop-color="#f6a83a" stop-opacity="0"/></radialGradient><clipPath id="in"><rect x="34" y="34" width="432" height="632" rx="10"/></clipPath></defs>'
s+=f'<rect width="{W}" height="{H}" fill="{CREAM}"/><rect x="10" y="10" width="480" height="680" rx="18" fill="{TEAL}"/><rect x="34" y="34" width="432" height="632" rx="10" fill="url(#bg)" stroke="{GOLD}" stroke-width="3"/>'
# sunburst
s+='<g clip-path="url(#in)">'
for i in range(72):
    a=i*5; long=262 if i%2==0 else 222
    x1,y1=P(a-1.1,128);x2,y2=P(a,long);x3,y3=P(a+1.1,128)
    s+=f'<path d="M{x1:.1f},{y1:.1f}L{x2:.1f},{y2:.1f}L{x3:.1f},{y3:.1f}Z" fill="{GOLD}" opacity="{.42 if i%2==0 else .28}"/>'
s+='</g>'
s+=f'<circle cx="{cx}" cy="{cy}" r="196" fill="url(#halo)" opacity=".8"/>'
# beaded rings
for r,n,d,c in [(168,72,3.6,CREAM),(155,48,2.4,GOLD)]:
    for i in range(n):
        x,y=P(i*360/n,r); s+=f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{d}" fill="{c}" stroke="{INK}" stroke-width=".6"/>'
s+=f'<circle cx="{cx}" cy="{cy}" r="148" fill="{TEAL}" stroke="{GOLD}" stroke-width="4"/>'
for i in range(16): s+=petal(i*22.5+11.25,72,142,27,LEAF)
for i in range(16): s+=petal(i*22.5,58,134,28,ROSE)+petal(i*22.5,70,121,15,PINK,'none',0)+petal(i*22.5,82,108,4,CREAM,'none',0)
for i in range(12): s+=petal(i*30+15,34,100,26,'#c93a5b')+petal(i*30+15,46,88,13,PINK,'none',0)
for i in range(8): s+=petal(i*45,20,70,23,ORANGE)+petal(i*45,30,60,11,'#f7c04a','none',0)
s+=f'<circle cx="{cx}" cy="{cy}" r="32" fill="{GOLD}" stroke="{INK}" stroke-width="1.5"/><circle cx="{cx}" cy="{cy}" r="24" fill="{DEEP}"/>'
for i in range(12): s+=petal(i*30,5,22,7,GOLD,'none',0)
s+=f'<circle cx="{cx}" cy="{cy}" r="6" fill="{CREAM}"/>'
# top half ornaments, mirrored by 180 degree rotation
half=''
# cusped arch
pts=[(52,206),(74,156),(118,122),(172,104),(214,86),(250,56),(286,86),(328,104),(382,122),(426,156),(448,206)]
d=f'M{pts[0][0]},{pts[0][1]}'
for (x0,y0),(x1,y1) in zip(pts,pts[1:]):
    mx,my=(x0+x1)/2,(y0+y1)/2; dx,dy=mx-250,my-300; L=math.hypot(dx,dy)
    d+=f' Q{mx-dx/L*22:.1f},{my-dy/L*22:.1f} {x1},{y1}'
half+=f'<path d="{d}" fill="none" stroke="{GOLD}" stroke-width="8"/><path d="{d}" fill="none" stroke="{INK}" stroke-width="1.6"/>'
for x,y in pts[1:-1]: half+=f'<circle cx="{x}" cy="{y}" r="6" fill="{CREAM}" stroke="{GOLD}" stroke-width="2.5"/>'
half+=feather(86,92,-45,1.05)+feather(414,92,45,1.05)
# garland swag
for i in range(17):
    t=i/16; x=130+240*t; y=116+46*math.sin(math.pi*t)
    if abs(t-.5)>.02 or True:
        half+=marigold(round(x,1),round(y,1),12 if i%2==0 else 10,ORANGE if i%2==0 else '#f6c33c','#f6c33c' if i%2==0 else ORANGE)
half+=petal(180,0,30,13,ROSE,ox=250,oy=170)+petal(155,0,24,9,LEAF,ox=250,oy=170)+petal(205,0,24,9,LEAF,ox=250,oy=170)
s+=half+f'<g transform="rotate(180 {cx} {cy})">{half}</g>'
# teal border beads and dots
for x in range(46,455,17):
    for y in (22,678): s+=f'<circle cx="{x+0}" cy="{y}" r="4" fill="{GOLD}"/><circle cx="{x+8.5}" cy="{y}" r="1.6" fill="{CREAM}"/>'
for y in range(46,656,17):
    for x in (22,478): s+=f'<circle cx="{x}" cy="{y}" r="4" fill="{GOLD}"/><circle cx="{x}" cy="{y+8.5}" r="1.6" fill="{CREAM}"/>'
for x in (22,478):
    for y in (22,678): s+=marigold(x,y,11,ORANGE,'#f6c33c')
for x in (60,440):
    s+=marigold(x,cy,15,ROSE,PINK)
    for k in (-1,1):
        for j in range(1,6): s+=marigold(x,cy+k*(18+j*19),9-j*.6,ORANGE if j%2 else '#f6c33c',CREAM)
s+='</svg>'
D='/home/claude/mystic-dice/public/cards/decks/ravi-varma/'
open(D+'back-v2.svg','w').write(s)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_page(viewport={'width':W,'height':H}); g.set_content('<body style="margin:0">'+s)
    png=g.screenshot(); b.close()
im=Image.open(io.BytesIO(png)).convert('RGB')
# paper grain so it sits with the old prints
import numpy as np
a=np.array(im).astype(np.float32); rng=np.random.default_rng(3); a+=rng.normal(0,3.2,a.shape[:2])[...,None]
Image.fromarray(a.clip(0,255).astype(np.uint8)).save(D+'back-v2.webp','WEBP',quality=90)

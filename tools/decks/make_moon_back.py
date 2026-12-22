# regenerate: python3 tools/decks/make_moon_back.py (from repo root)
import math,random
W,H=820,1000
INK='#111c33'
BK='#141a2c'
def bz(p,t):
    u=1-t;return tuple(u*u*u*p[0][i]+3*u*u*t*p[1][i]+3*u*t*t*p[2][i]+t*t*t*p[3][i] for i in (0,1))
def limb(p,w0,col=BK):
    # tapered branch, always ending in a point
    L=[];R=[]
    for k in range(41):
        t=k/40;x,y=bz(p,t);x2,y2=bz(p,min(t+.02,1));x1,y1=bz(p,max(t-.02,0))
        dx,dy=x2-x1,y2-y1;n=math.hypot(dx,dy) or 1;w=w0*(1-t)**.8/2
        L.append((x-dy/n*w,y+dx/n*w));R.append((x+dy/n*w,y-dx/n*w))
    return '<path d="M'+' L'.join(f'{x:.1f} {y:.1f}' for x,y in L+R[::-1])+f'Z" fill="{col}"/>'
def sprig(x,y,r,ang,seed):
    # long fine needles, irregular, like brush-cut pine in the prints
    random.seed(seed);d=''
    for i in range(24):
        a=math.radians(ang-82+164*i/23+random.uniform(-7,7));L=r*random.uniform(.6,1.15)
        px,py=-math.sin(a)*2.1,math.cos(a)*2.1
        d+=f'M{x+px:.1f} {y+py:.1f}Q{x+L*.55*math.cos(a)+px*.5:.1f} {y+L*.55*math.sin(a)+py*.5+3:.1f} {x+L*math.cos(a):.1f} {y+L*math.sin(a)+6:.1f}L{x-px:.1f} {y-py:.1f}Z'
    return f'<path d="{d}" fill="{BK}"/>'
M=((20,640),(90,628),(120,668),(232,640))
def twig(t,c1,c2,end,w): return limb((bz(M,t),c1,c2,end),w)
def fan(x,y,r,tilt):
    # rounded pine pad: even needles fanned over a half circle
    d='';c,sn=math.cos(math.radians(tilt)),math.sin(math.radians(tilt))
    def P(u,v): return f'{x+u*c-v*sn:.1f} {y+u*sn+v*c:.1f}'
    for i in range(25):
        a=math.radians(176+188*i/24);u,v=r*math.cos(a),r*.72*math.sin(a)
        px,py=-math.sin(a)*3,math.cos(a)*3
        d+=f'M{P(px,py)}L{P(u,v)}L{P(-px,-py)}Z'
    return f'<path d="{d}M{P(-r*.5,2)}Q{P(0,-r*.5)} {P(r*.5,2)}Q{P(0,r*.2)} {P(-r*.5,2)}Z" fill="{BK}"/>'
pine=(limb(M,30)+twig(.3,(96,600),(108,574),(140,562),13)+twig(.6,(170,640),(186,616),(204,604),11)
      +twig(.2,(84,668),(100,694),(132,702),11))
for x,y,r,t in ((142,562,58,-8),(206,604,50,8),(236,642,44,18),(134,704,48,6),(58,606,42,-16)):
    pine+=fan(x,y,r,t)
def goose(x,y,k,rot,fl=1):
    # long neck, long fingered wings, clean silhouette
    far=('M-6 -2C-2 -30 10 -54 34 -74L30 -62L44 -70L36 -54L47 -57L34 -42L42 -41L28 -30C22 -18 18 -8 20 0Z')
    body=('M104 -12L90 -14C86 -19 78 -19 73 -15C56 -10 40 -2 24 0C10 -4 -12 -6 -30 0C-44 2 -56 0 -70 -6L-62 4L-76 6L-60 10C-44 20 -16 22 6 16C24 12 44 4 72 -6C80 -6 86 -8 90 -10Z')
    near=('M-18 2C-24 -28 -40 -60 -74 -88C-72 -78 -70 -74 -66 -70L-88 -82C-80 -70 -74 -62 -68 -58L-90 -62C-78 -50 -66 -44 -58 -42L-76 -40C-62 -30 -48 -26 -40 -24C-34 -14 -22 -2 16 6Z')
    return (f'<g transform="translate({x} {y}) rotate({rot}) scale({fl*k} {k})" fill="{BK}">'
            f'<path d="{far}"/><path d="{body}"/><path d="{near}"/>'
            '</g>')
def curl(x,y,s,fl,body,line):
    # one breaking crest with clawed foam, facing right
    o=f'<g transform="translate({x} {y}) scale({fl*s} {s})">'
    o+=f'<path d="M-150 80C-110 76 -84 20 -46 -24C-12 -64 40 -78 80 -54C108 -36 112 -4 92 10C98 -12 82 -32 56 -30C28 -28 14 -2 24 24C36 56 82 70 150 66L150 120L-150 120Z" fill="{body}" stroke="{INK}" stroke-width="{3/s:.1f}"/>'
    for d in('M-118 84C-84 66 -62 14 -28 -22C2 -52 40 -62 68 -48','M-92 96C-58 74 -40 30 -12 0C8 -22 34 -36 54 -32','M-58 104C-32 86 -18 54 2 32','M-20 108C-6 100 2 84 10 66C32 88 76 92 130 86'):
        o+=f'<path d="{d}" fill="none" stroke="{line}" stroke-width="{3.2/s:.1f}" stroke-linecap="round"/>'
    foam='M-46 -24C-40 -40 -30 -36 -28 -42C-24 -56 -12 -50 -8 -58C0 -74 12 -64 18 -70C30 -84 40 -70 50 -74C64 -80 70 -64 80 -66C96 -66 96 -50 106 -46C120 -36 112 -26 120 -16C124 -2 112 0 112 10C106 0 100 4 92 10C108 -4 112 -36 80 -54C40 -78 -12 -64 -46 -24Z'
    o+=f'<path d="{foam}" fill="#f1e8d2" stroke="{INK}" stroke-width="{2/s:.1f}"/>'
    for px,py,r in((-22,-62,4),(6,-82,5),(36,-90,3.5),(62,-86,4.5),(96,-76,3),(124,-52,4.5),(134,-26,3),(130,6,4),(108,26,3)):
        o+=f'<circle cx="{px}" cy="{py}" r="{r}" fill="#f1e8d2"/>'
    return o+'</g>'
waves=''
waves+=curl(640,852,1.0,-1,'#2f5578','#9dbccb')
waves+=curl(150,872,1.18,1,'#27486c','#8fb0c4')
waves+=curl(455,900,.82,1,'#3a6487','#b4ccd2')
waves+=curl(700,926,1.05,-1,'#1e3a5c','#7fa0ba')
waves+=curl(280,944,.95,1,'#1b3454','#779ab6')
waves+=curl(560,966,.8,1,'#152a46','#6c8ead')
waves+=f'<path d="M20 966C140 940 230 990 350 968C470 946 600 1000 800 956V1000H20Z" fill="#101f38"/>'
geese=goose(222,372,1.02,-13)+goose(330,292,.72,-7)+goose(432,240,.5,-2)
cloud=('<path d="M96 432H330a10 10 0 0 1 0 20H262a9 9 0 0 0 0 18H384a10 10 0 0 1 0 20H170a10 10 0 0 1 0-20h30a9 9 0 0 0 0-18H96a10 10 0 0 1 0-20Z" fill="#c9cfd0" opacity=".55"/>')
seal=('<g transform="translate(646 800)"><rect width="42" height="58" rx="6" fill="#a8382c"/><rect x="5" y="5" width="32" height="48" rx="3" fill="none" stroke="#f1e2c6" stroke-width="2"/>'
      '<circle cx="21" cy="21" r="8" fill="#f1e2c6"/><path d="M11 41q5 -7 10 0t10 0M11 49q5 -7 10 0t10 0" fill="none" stroke="#f1e2c6" stroke-width="2.4"/></g>')
half=cloud+geese+'<g transform="translate(36 0)">'+pine+'</g>'+waves
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="60 0 700 {H}" width="700" height="{H}">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14244a"/><stop offset=".3" stop-color="#3d5c80"/><stop offset=".5" stop-color="#8fa6ae"/><stop offset=".7" stop-color="#3d5c80"/><stop offset="1" stop-color="#14244a"/></linearGradient>
<radialGradient id="moon"><stop offset="0" stop-color="#fbf0cf"/><stop offset=".65" stop-color="#f4d998"/><stop offset="1" stop-color="#dda955"/></radialGradient>
<radialGradient id="halo"><stop offset=".55" stop-color="#f4dfa8" stop-opacity=".55"/><stop offset="1" stop-color="#f4dfa8" stop-opacity="0"/></radialGradient>
<clipPath id="win"><rect x="94" y="34" width="632" height="932" rx="14"/></clipPath>
<g id="half">{half}</g></defs>
<rect x="60" width="700" height="{H}" rx="30" fill="#efe4c8"/>
<g clip-path="url(#win)">
<rect width="{W}" height="{H}" fill="url(#sky)"/>
<circle cx="410" cy="500" r="290" fill="url(#halo)"/>
<circle cx="410" cy="500" r="178" fill="url(#moon)"/>
<circle cx="410" cy="500" r="178" fill="none" stroke="#b5813c" stroke-width="2"/>
<use xlink:href="#half"/><use xlink:href="#half" transform="rotate(180 410 500)"/>
{seal}<g transform="rotate(180 410 500)">{seal}</g>
</g>
<rect x="94" y="34" width="632" height="932" rx="14" fill="none" stroke="{INK}" stroke-width="5"/>
<rect x="84" y="24" width="652" height="952" rx="20" fill="none" stroke="{INK}" stroke-width="1.5"/>

</svg>'''
open('public/cards/decks/yoshitoshi-moon/back-vector-emblem.svg','w').write(svg)

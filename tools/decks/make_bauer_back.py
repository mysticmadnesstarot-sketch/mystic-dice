import random,math
W,H=820,1000
def trunk(x,w,top_dx,fill,base,flare=1.0,op=1,streak=None):
    amp=(7+w*.22)*(1 if x<410 else -1)
    off=lambda y:amp*(1-math.cos((y-500)/105))*.5
    ys=list(range(498,base-90,8))+[base-90]
    L=[(x-w+off(y),y) for y in ys];R=[(x+w+off(y),y) for y in ys][::-1]
    b=off(base-90)
    d='M'+' L'.join(f'{a:.1f} {c}' for a,c in L)
    d+=(f' C{x-w+b:.0f} {base-40} {x-w*(1+.25*flare)+b:.0f} {base-18} {x-w*(1+1.1*flare)+b:.0f} {base+8}'
        f' L{x+w*(1+1.1*flare)+b:.0f} {base+8}C{x+w*(1+.25*flare)+b:.0f} {base-18} {x+w+b:.0f} {base-40} {x+w+b:.0f} {base-90}')
    d+=' L'+' L'.join(f'{a:.1f} {c}' for a,c in R)+'Z'
    s=f'<path d="{d}" fill="{fill}" opacity="{op}"/>'
    if streak:
        for f,ph in((-.5,0),(.08,40),(.55,90)):
            pts=' L'.join(f'{x+f*w+off(y)+w*.09*math.sin((y+ph)/34):.1f} {y}' for y in ys)
            s+=f'<path d="M{pts}" fill="none" stroke="{streak}" stroke-width="{max(1,w*.055):.1f}" stroke-linecap="round" stroke-dasharray="{70+ph} 16 34 22" opacity=".7"/>'
        for k,y in enumerate((590,720,830)):
            cx=x+off(y)+(w*.3 if k%2 else -w*.28)
            s+=f'<path d="M{cx-w*.22:.0f} {y}q{w*.22:.0f} {-w*.5:.0f} {w*.44:.0f} 0q{-w*.22:.0f} {w*.5:.0f} {-w*.44:.0f} 0Z" fill="none" stroke="{streak}" stroke-width="{max(1,w*.05):.1f}" opacity=".7"/>'
    return s
def pair(x,w,*a):
    return trunk(x,w,*a)+trunk(820-x,w,*a)
def tufts(cx,y0,y1,spread,col,seed,n):
    random.seed(seed);s=f'<g fill="{col}">'
    for i in range(n):
        y=random.uniform(y0,y1);x=cx+random.uniform(-spread,spread);L=random.uniform(9,24)
        dr=random.choice((-1,1))
        s+=f'<path d="M{x:.0f} {y:.0f}q{dr*L*.6:.0f} {-L*.15:.0f} {dr*L:.0f} {L*.55:.0f}q{-dr*L*.5:.0f} {-L*.2:.0f} {-dr*L:.0f} {-L*.3:.0f}Z"/>'
    return s+'</g>'
# silhouettes: unit height, feet at 0,0, facing right
def place(body,x,g,h,fill,line,dirn,op=1,eye=None):
    o=f'<g transform="translate({x} {g}) scale({dirn*h} {h})" opacity="{op}">'
    paths,lines,ey=body
    o+=f'<path d="{paths}" fill="{fill}"/>'
    o+=f'<path d="{lines}" fill="none" stroke="{line}" stroke-width=".0085" stroke-linecap="round"/>'
    if eye and body in (ELDER,MAIDEN):
        face,brow,(ex,ey_),r,nostril,mouth,tusk,ear=(FE if body is ELDER else FM)
        o+=f'<path d="{ear}" fill="{line}" stroke="{fill}" stroke-width=".008"/>'
        o+=f'<path d="{face}" fill="{line}"/>'
        o+=f'<circle cx="{ex}" cy="{ey_}" r="{r*1.7}" fill="{fill}"/><circle cx="{ex}" cy="{ey_}" r="{r}" fill="#f0d488"/><circle cx="{ex+r*.3}" cy="{ey_}" r="{r*.45}" fill="{fill}"/><circle cx="{ex+r*.1}" cy="{ey_-r*.35}" r="{r*.2}" fill="#fffbe9"/>'
        o+=f'<path d="{brow}" fill="none" stroke="{fill}" stroke-width=".026" stroke-linecap="round"/>'
        o+=f'<path d="{nostril}{mouth}" fill="none" stroke="{fill}" stroke-width=".013" stroke-linecap="round"/>'
        o+=f'<path d="{tusk}" fill="#f4eed5"/>'
        nose=('M.29 -.805C.33 -.80 .36 -.775 .39 -.755C.47 -.735 .50 -.685 .475 -.655C.45 -.625 .39 -.635 .35 -.675C.32 -.705 .30 -.745 .29 -.775Z' if body is ELDER
              else 'M.185 -.86C.21 -.855 .235 -.835 .25 -.82C.30 -.805 .318 -.775 .302 -.757C.285 -.74 .247 -.748 .225 -.775C.207 -.795 .19 -.82 .185 -.84Z')
        o+=f'<path d="{nose}" fill="{line}" stroke="{fill}" stroke-width=".011" stroke-linejoin="round"/>'
    elif eye and ey:o+=f'<path d="M{ey[0]-.022} {ey[1]}q.022 -.02 .044 0q-.022 .012 -.044 0Z" fill="{eye}"/>'
    return o+'</g>'
FE=('M.17 -.84C.22 -.90 .30 -.88 .32 -.83C.36 -.81 .37 -.77 .37 -.73C.39 -.66 .39 -.60 .31 -.60C.23 -.58 .16 -.63 .15 -.72C.14 -.77 .15 -.81 .17 -.84Z',
    'M.16 -.815Q.24 -.875 .325 -.815',(.235,-.775),.027,'','M.20 -.665Q.28 -.605 .375 -.645q.014 -.012 .008 -.028',
    'M.275 -.632L.287 -.680L.310 -.630Z','M.17 -.77C.08 -.83 -.01 -.85 -.09 -.93C-.05 -.80 .05 -.71 .16 -.71Z')
FM=('M.07 -.93C.14 -.96 .21 -.91 .22 -.85C.24 -.80 .25 -.76 .24 -.72C.24 -.68 .18 -.68 .12 -.69C.06 -.72 .04 -.84 .07 -.93Z',
    'M.09 -.875Q.14 -.91 .20 -.875',(.14,-.838),.021,'','M.13 -.735Q.18 -.705 .232 -.728',
    'M.175 -.720L.182 -.750L.198 -.719Z','M.09 -.82C.02 -.87 -.06 -.89 -.13 -.96C-.10 -.83 -.02 -.77 .09 -.77Z')
ELDER=(  # hunched old troll, long nose, flowing beard and moss cloak
 'M-.46 0C-.40 -.10 -.47 -.24 -.45 -.40C-.43 -.62 -.30 -.80 -.10 -.86C.00 -.90 .06 -.96 .16 -.95'
 'C.24 -.94 .29 -.90 .31 -.84C.35 -.82 .37 -.78 .37 -.73'
 'C.39 -.67 .39 -.61 .31 -.60C.33 -.50 .42 -.42 .36 -.30C.31 -.21 .34 -.13 .42 -.10C.30 -.07 .24 -.14 .23 -.22'
 'C.20 -.14 .24 -.05 .34 0L.14 0C.11 -.05 .10 -.10 .11 -.16C.06 -.09 .02 -.04 .05 0L-.14 0C-.12 -.05 -.14 -.10 -.18 -.13C-.22 -.06 -.32 -.01 -.46 0Z',
 'M.14 -.90C-.02 -.88 -.10 -.76 -.24 -.73C-.36 -.70 -.38 -.60 -.33 -.57M.20 -.87C.08 -.80 .08 -.68 -.06 -.62C-.20 -.55 -.18 -.40 -.30 -.34C-.38 -.29 -.36 -.21 -.31 -.20'
 'M.27 -.66C.18 -.54 .30 -.44 .22 -.33C.17 -.26 .19 -.20 .23 -.22M.22 -.64C.08 -.52 .18 -.40 .06 -.28C-.01 -.20 .00 -.12 .05 -.11M-.40 -.38C-.30 -.46 -.24 -.30 -.30 -.14'
 'M.24 -.82C.27 -.85 .31 -.84 .33 -.81',(.285,-.785))
MAIDEN=(  # tall slender troll, long whiplash hair, tail
 'M-.20 0C-.14 -.14 -.18 -.30 -.14 -.46C-.34 -.40 -.48 -.52 -.40 -.62C-.36 -.55 -.26 -.56 -.19 -.66C-.24 -.82 -.10 -.99 .06 -.98C.16 -.98 .22 -.92 .22 -.85'
 'C.24 -.80 .25 -.76 .24 -.72C.24 -.69 .22 -.70 .20 -.71C.18 -.70 .14 -.68 .10 -.68C.12 -.60 .18 -.56 .20 -.46C.22 -.36 .30 -.34 .36 -.36C.34 -.29 .24 -.28 .17 -.36'
 'C.13 -.24 .16 -.12 .26 0L.07 0C.04 -.08 .03 -.14 .02 -.20C.00 -.12 -.02 -.06 .00 0Z',
 'M.08 -.94C-.10 -.92 -.04 -.74 -.18 -.66C-.28 -.60 -.34 -.60 -.37 -.57M.14 -.90C.00 -.82 .10 -.70 -.04 -.58C-.14 -.49 -.04 -.34 -.11 -.20M.04 -.66C.10 -.52 .02 -.40 .10 -.24',(.15,-.82))
SMALL=(  # round young troll with tousled curls
 'M-.34 0C-.46 -.20 -.42 -.46 -.28 -.56C-.40 -.60 -.38 -.74 -.27 -.73C-.32 -.86 -.18 -.93 -.10 -.86C-.08 -.99 .09 -1.0 .12 -.89C.20 -.98 .34 -.90 .28 -.80C.40 -.80 .42 -.66 .32 -.62'
 'C.36 -.56 .48 -.54 .46 -.47C.44 -.41 .35 -.43 .31 -.48C.29 -.44 .26 -.42 .23 -.41C.38 -.30 .40 -.16 .32 -.08C.30 -.04 .32 -.01 .36 0L.12 0C.10 -.05 .06 -.07 .00 -.07C-.06 -.07 -.10 -.05 -.12 0Z',
 'M-.20 -.74C-.10 -.82 -.06 -.70 .04 -.78C.12 -.84 .18 -.74 .24 -.76M-.26 -.52C-.12 -.42 -.20 -.24 -.06 -.18C.04 -.14 .10 -.20 .07 -.24',(.20,-.60))
BEAR=('M-.90 0C-.98 -.30 -.86 -.68 -.46 -.80C-.14 -.90 .10 -.70 .34 -.74C.38 -.86 .52 -.88 .55 -.76C.72 -.74 .78 -.62 .98 -.52C1.02 -.44 .92 -.40 .80 -.40C.68 -.38 .60 -.30 .50 -.32'
 'C.48 -.20 .52 -.08 .64 0L.34 0C.26 -.10 .24 -.20 .20 -.26C.00 -.20 -.20 -.20 -.34 -.28C-.36 -.16 -.34 -.06 -.24 0L-.52 0C-.60 -.10 -.62 -.18 -.64 -.24C-.66 -.14 -.68 -.06 -.64 0Z',
 'M-.78 -.34C-.66 -.66 -.30 -.80 .00 -.62C.14 -.53 .32 -.56 .40 -.66M-.56 -.26C-.50 -.46 -.30 -.50 -.20 -.40',(.66,-.58))
FOX=('M-.30 0C-.60 .02 -1.10 -.06 -1.08 -.46C-1.06 -.70 -.84 -.66 -.90 -.52C-.96 -.30 -.66 -.14 -.34 -.22C-.34 -.50 -.10 -.66 .10 -.70C.12 -.82 .12 -.90 .16 -1.02C.24 -.96 .28 -.90 .30 -.84C.34 -.92 .40 -.98 .48 -1.02'
 'C.50 -.90 .50 -.82 .50 -.74C.58 -.66 .70 -.62 .80 -.58C.72 -.50 .58 -.50 .48 -.52C.44 -.40 .38 -.32 .36 -.20C.36 -.10 .40 -.04 .46 0L.20 0C.18 -.08 .16 -.12 .14 -.18C.08 -.12 .06 -.06 .10 0Z',
 'M-.96 -.50C-.96 -.24 -.66 -.08 -.36 -.14M.10 -.58C-.06 -.48 -.16 -.36 -.14 -.14',(.46,-.70))

s=[]
# farthest trunks, converging on the light
for x,w in((372,7),(340,9)):
    s.append(pair(x,w,0,'#b9c3ae',812,.5,.75))
for x,w in((300,14),(264,9)):
    s.append(pair(x,w,0,'#94a896',838,.7,.9))
s.append(place(ELDER,452,834,66,'#728b7a','#b7c2ad',-1))
s.append(place(SMALL,356,830,42,'#7d9584','#bdc7b2',1))
s.append('<ellipse cx="410" cy="835" rx="300" ry="62" fill="#f1ead2" opacity=".75" filter="url(#b)"/>')
# middle distance
s.append(place(MAIDEN,486,884,138,'#59756a','#93a999',-1,1,'#e6c87a'))
s.append(place(FOX,372,890,56,'#647e70','#a5b7a4',1))
for x,w in((232,26),):
    s.append(pair(x,w,0,'#5f7a6e',890,.9,1,'#8ea393'))
s.append(place(ELDER,250,915,172,'#486459','#8aa291',1,1,'#e6c87a'))
s.append('<ellipse cx="430" cy="910" rx="330" ry="55" fill="#ebe5cd" opacity=".62" filter="url(#b)"/>')
# near
s.append(place(BEAR,372,962,96,'#2a4540','#5c7a6c',-1,1,'#e6c87a'))
s.append(place(ELDER,658,972,300,'#213a37','#587668',-1,1,'#e6c87a'))
for x,w in((135,45),):
    s.append(pair(x,w,0,'#1d3635',978,1,1,'#4c6a60'))
s.append('<ellipse cx="410" cy="985" rx="340" ry="48" fill="#dcd9c2" opacity=".55" filter="url(#b)"/>')
# framing trunks
for x,w in((14,57),):
    s.append(pair(x,w,0,'#0f2224',1004,1,1,'#2d4a46'))
#(tufts(100,500,720,30,'#17302f',2,60)+tufts(720,500,720,30,'#17302f',2,60)+tufts(30,500,780,55,'#0b1b1d',9,75)+tufts(790,500,780,55,'#0b1b1d',9,75))
# foreground roots and ferns
s.append('<path d="M-10 1010V930C40 940 60 975 110 968C150 962 170 990 230 992C300 995 330 1004 360 1010ZM830 1010V920C780 935 770 972 720 966C670 960 640 992 580 990C520 988 490 1004 460 1010Z" fill="#0b1a1b"/>')
for x,y,k in((452,596,.62),(366,652,.32)):
    s.append(f'<path transform="translate({x} {y}) scale({k})" d="M-52 -20C-30 -26 -14 -14 -3 -3C6 -20 24 -30 56 -30C36 -22 24 -12 14 2C20 6 28 8 34 8C24 14 10 14 2 10C-6 12 -12 14 -20 12C-12 6 -10 2 -9 -1C-18 -12 -32 -18 -52 -20Z" fill="#3d5c55"/>')
half=''.join(s)
curl=('<path d="M36 190C36 120 30 66 40 46C56 32 110 36 180 36M36 118C50 104 56 90 48 80C40 72 30 84 40 90M108 36C94 50 80 56 70 48C62 40 74 30 80 40" fill="none" stroke="#b8a165" stroke-width="3" stroke-linecap="round"/>'
      '<circle cx="36" cy="200" r="4" fill="#b8a165"/><circle cx="190" cy="36" r="4" fill="#b8a165"/>')
corners=''.join(f'<g transform="translate({tx} {ty}) scale({sx} {sy})">{curl}</g>' for tx,ty,sx,sy in((0,0,1,1),(W,0,-1,1),(0,H,1,-1),(W,H,-1,-1)))
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {W} {H}" width="{W}" height="{H}">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7f9787"/><stop offset=".22" stop-color="#b4c0aa"/><stop offset=".5" stop-color="#d9dcc2"/><stop offset=".78" stop-color="#b4c0aa"/><stop offset="1" stop-color="#7f9787"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#fffbe9"/><stop offset=".45" stop-color="#f7f0d6" stop-opacity=".9"/><stop offset="1" stop-color="#f1ead0" stop-opacity="0"/></radialGradient>
<filter id="b" x="-50%" y="-150%" width="200%" height="400%"><feGaussianBlur stdDeviation="20"/></filter>
<clipPath id="c"><rect x="0" y="500" width="{W}" height="500"/></clipPath>
<g id="half"><g clip-path="url(#c)">{half}</g></g></defs>
<rect width="{W}" height="{H}" fill="#142a29"/>
<clipPath id="win"><rect x="60" y="66" width="700" height="868" rx="30"/></clipPath>
<g clip-path="url(#win)"><g transform="translate(410 500) scale(.89) translate(-410 -500)">
<rect width="{W}" height="{H}" fill="url(#sky)"/><ellipse cx="410" cy="500" rx="180" ry="460" fill="url(#glow)"/>
<use xlink:href="#half"/><use xlink:href="#half" transform="rotate(180 410 500)"/></g></g>
<rect x="60" y="66" width="700" height="868" rx="30" fill="none" stroke="#d9d3b4" stroke-width="3"/>
<rect x="50" y="56" width="720" height="888" rx="38" fill="none" stroke="#b8a165" stroke-width="2"/>
<rect x="16" y="16" width="{W-32}" height="{H-32}" rx="30" fill="none" stroke="#b8a165" stroke-width="3"/>
{corners}
<g fill="none" stroke="#b8a165"><circle cx="410" cy="500" r="40" fill="#f4eed5" stroke-width="3"/><circle cx="410" cy="500" r="50" stroke-width="1.5"/>
<path d="M410 468Q414 496 442 500Q414 504 410 532Q406 504 378 500Q406 496 410 468Z" fill="#2b4743" stroke="none"/></g>
</svg>'''
open('public/cards/decks/bauer-folklore/back-vector-emblem.svg','w').write(svg)

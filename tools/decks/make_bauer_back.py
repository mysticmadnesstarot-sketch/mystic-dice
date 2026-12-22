import math,random
W,H=820,1000
GO='#b8a165';MIST='#9bb2a5'
def trunk(x,w,fill,ground,flare=.7):
    L=[];R=[]
    for y in range(500,ground+12,10):
        t=max(0,(y-(ground-70))/80);f=1+flare*1.0*t*t
        sw=3*(1-math.cos((y-500)/70))*math.sin(x)
        L.append((x-w*f+sw,y));R.append((x+w*f+sw,y))
    pts=L+R[::-1]
    return f'<path d="M'+' L'.join(f'{a:.1f} {b}' for a,b in pts)+f'Z" fill="{fill}"/>'
def mound(y0,col,amp,seed):
    random.seed(seed);d=f'M-20 1020L-20 {y0}';x=-20
    while x<840:
        dx=random.randint(120,220);h=y0-random.randint(0,amp)
        d+=f'C{x+dx*.3:.0f} {y0-amp-random.randint(0,10)} {x+dx*.7:.0f} {h-8} {x+dx:.0f} {h}';x+=dx
    return d+f'L840 1020Z" fill="{col}"/>' if False else f'<path d="{d}L840 1020Z" fill="{col}"/>'
def mist(y,hgt,op):
    return f'<rect x="0" y="{y-hgt}" width="{W}" height="{hgt+14}" fill="url(#mg)" opacity="{op}"/>'
def troll(x,g,s,col,dirn=1,eye=False):
    # silhouette standing, feet at (x,g), height s px, faces dirn
    k=s
    def P(d):return d
    o=f'<g transform="translate({x} {g}) scale({dirn*k} {k})" fill="{col}">'
    o+='<path d="M-.17 0L-.14 -.32L.03 -.32L.01 0ZM.05 0L.07 -.32L.22 -.32L.18 0Z"/>'
    o+='<ellipse cx="0" cy="-.5" rx=".27" ry=".25"/><ellipse cx="-.03" cy="-.68" rx=".31" ry=".17"/>'
    o+='<path d="M.22 -.72C.36 -.52 .34 -.3 .3 -.1L.23 -.1C.26 -.3 .26 -.5 .14 -.64ZM-.24 -.72C-.38 -.5 -.36 -.26 -.33 -.06L-.26 -.06C-.28 -.28 -.28 -.5 -.14 -.64Z"/>'
    o+='<circle cx=".07" cy="-.87" r=".125"/>'
    o+='<path d="M.17 -.9L.37 -.78L.18 -.78ZM-.02 -.96L-.04 -1.08L.04 -.99L.1 -1.1L.14 -.98L.22 -1.05L.2 -.94ZM-.05 -.9L-.17 -.96L-.07 -.82Z"/></g>'
    if eye:
        o+=f'<circle cx="{x+dirn*.12*k:.1f}" cy="{g-.89*k:.1f}" r="{max(1.2,.018*k):.1f}" fill="{GO}"/>'
    return o
def bear(x,g,s,col,dirn=1,eye=False):
    o=f'<g transform="translate({x} {g}) scale({dirn*s} {s})" fill="{col}"><ellipse cx="0" cy="-.34" rx=".42" ry=".26"/><ellipse cx="-.18" cy="-.5" rx=".26" ry=".22"/>'
    o+='<path d="M-.4 0L-.34 -.3L-.2 -.3L-.22 0ZM.1 0L.12 -.3L.3 -.3L.34 0Z"/><circle cx=".4" cy="-.42" r=".15"/><ellipse cx=".53" cy="-.37" rx=".09" ry=".06"/><circle cx=".35" cy="-.55" r=".05"/><circle cx=".46" cy="-.56" r=".05"/></g>'
    if eye:o+=f'<circle cx="{x+dirn*.43*s:.1f}" cy="{g-.45*s:.1f}" r="1.6" fill="{GO}"/>'
    return o
def fox(x,g,s,col,dirn=1,eye=False):
    o=f'<g transform="translate({x} {g}) scale({dirn*s} {s})" fill="{col}"><ellipse cx="0" cy="-.3" rx=".36" ry=".16"/><path d="M-.3 -.3C-.7 -.4 -.8 -.1 -.55 -.04C-.5 -.2 -.4 -.22 -.3 -.2Z"/>'
    o+='<path d="M-.22 0L-.2 -.25L-.1 -.25L-.1 0ZM.18 0L.2 -.25L.3 -.25L.28 0Z"/><path d="M.3 -.38L.36 -.58L.42 -.44L.5 -.58L.52 -.4L.7 -.34L.52 -.26L.36 -.28Z"/></g>'
    if eye:o+=f'<circle cx="{x+dirn*.5*s:.1f}" cy="{g-.38*s:.1f}" r="1.3" fill="{GO}"/>'
    return o
def pairs(xs,ws,fill,ground,flare=.7):
    s=''
    for x,w in zip(xs,ws):
        for xx in sorted({x,820-x}):
            s+=trunk(xx,w,fill,ground,flare)
    return s
h=[]
h.append('<rect y="500" width="820" height="500" fill="url(#bg)"/>')
# far
h.append(mound(800,'#4f685b',16,1))
h.append(pairs([40,120,200,275,345],[7,9,8,10,7],'#5b7467',800,.4))
h.append(troll(384,800,64,'#47604f',1)+troll(150,800,52,'#47604f',-1)+fox(560,800,44,'#47604f',-1))
h.append(mist(800,170,.55))
# mid
h.append(mound(880,'#3d5648',22,2))
h.append(pairs([85,235,330,410],[16,20,14,15],'#426052',880,.6))
h.append(troll(352,880,118,'#2c4439',1,True)+bear(470,880,86,'#2c4439',-1,True)+troll(262,880,100,'#2c4439',-1))
h.append(pairs([85,235,330],[16,20,14],'#426052',880,.6))
h.append(mist(880,200,.5))
# near
h.append(mound(950,'#26392f',22,3))
h.append(troll(655,950,200,'#1a2922',-1,True)+troll(170,950,175,'#1a2922',1,True))
h.append(pairs([150,300],[30,24],'#2b4035',950,.9))
h.append(mist(950,140,.3))
# foreground
h.append(pairs([-6],[40],'#1b2a23',1000,.9))
h.append(mound(990,'#18241e',12,4))
half=''.join(h)
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {W} {H}" width="{W}" height="{H}">
<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e877a"/><stop offset=".55" stop-color="#3a5246"/><stop offset="1" stop-color="#1e2c25"/></linearGradient>
<linearGradient id="mg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{MIST}" stop-opacity="0"/><stop offset="1" stop-color="{MIST}" stop-opacity=".75"/></linearGradient>
<clipPath id="bot"><rect x="0" y="500" width="{W}" height="500"/></clipPath>
<g id="half"><g clip-path="url(#bot)">{half}</g></g></defs>
<rect width="{W}" height="{H}" fill="#6e877a"/>
<use xlink:href="#half"/><use xlink:href="#half" transform="rotate(180 410 500)"/>
<rect x="16" y="16" width="{W-32}" height="{H-32}" rx="24" fill="none" stroke="{GO}" stroke-width="3"/>
</svg>'''
open('public/cards/decks/bauer-folklore/back-vector-emblem.svg','w').write(svg)

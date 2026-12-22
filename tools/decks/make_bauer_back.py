import math,random
random.seed(7)
W,H=820,1000
G='#22302a';C='#bcae88';GO='#b8a165';M='#587050';D='#2c4034';T='#16212a';MD='#46604d';AM='#a9843f';RED='#c5683d';MO='#8f7f4a';ROCK='#51665a'
exec(open('tools/decks/make_bauer_back_parts.py').read().split("h=[]")[0].split("def troll")[1].join(["def troll",""]) if False else "")
src=open('tools/decks/make_bauer_back_parts.py').read()
a=src.index('def troll');b=src.index('h=[]')
exec(src[a:b])
def trunk(x,w,fill,flare=1.0,top=500):
    # straight column to seam, flares into roots near base (y 880-1000)
    L=[];R=[]
    for y in range(top,1001,10):
        t=max(0,(y-790)/210); f=1+flare*1.1*t*t
        L.append((x-w*f,y));R.append((x+w*f,y))
    pts=L+R[::-1]
    return f'<path d="M'+' L'.join(f'{px:.1f} {py}' for px,py in pts)+f'Z" fill="{fill}"/>'
def roots(x,w,fill,dr):
    return (f'<path d="M{x+dr*w*.6:.1f} 900C{x+dr*w*1.2:.1f} 940 {x+dr*w*2.6:.1f} 930 {x+dr*w*4:.1f} 975C{x+dr*w*2.6:.1f} 960 {x+dr*w*1.4:.1f} 975 {x+dr*w*.2:.1f} 990Z" fill="{fill}"/>')
def grooves(x,w,col,top=500):
    s=''
    for off in(-.45,.1,.55):
        s+=f'<path d="M{x+off*w:.1f} {top+10}L{x+off*w:.1f} 880" stroke="{col}" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="60 26 22 40" fill="none"/>'
    return s
def mound(y0,col,amp,seed,cap=None):
    random.seed(seed);d=f'M-20 1020L-20 {y0}'
    x=-20
    while x<840:
        dx=random.randint(110,200);h=y0-random.randint(0,amp)
        d+=f'C{x+dx*.3:.0f} {y0-amp-random.randint(0,20)} {x+dx*.7:.0f} {h-20} {x+dx:.0f} {h}'
        x+=dx
    d+='L840 1020Z'
    return f'<path d="{d}" fill="{col}"/>'
def scallop(cx,cy,rw,col,n=7):
    d=f'M{cx-rw} {cy}'
    step=2*rw/n
    for i in range(n):
        d+=f'q{step/2:.1f} {-step*.9:.1f} {step:.1f} 0'
    d+=f'q{-rw*.1:.0f} {rw*.35:.0f} {-2*rw:.0f} {rw*.1:.0f}Z'
    return f'<path d="{d}" fill="{col}"/>'
def boulder(cx,cy,rw,rh,col):
    return (f'<path d="M{cx-rw} {cy+rh}C{cx-rw*1.05} {cy-rh*.2} {cx-rw*.5} {cy-rh} {cx} {cy-rh}C{cx+rw*.6} {cy-rh} {cx+rw*1.05} {cy-rh*.1} {cx+rw} {cy+rh}Z" fill="{col}"/>'
            +scallop(cx-rw*.05,cy-rh*.82,rw*.62,GO,6))
def mini(cx,cy,s):
    o=f'<g transform="translate({cx} {cy}) scale({s})"><ellipse cx="0" cy="14" rx="15" ry="13" fill="{D}"/>'
    for a in range(0,360,40):
        o+=f'<circle cx="{18*math.cos(math.radians(a)):.1f}" cy="{-8+18*math.sin(math.radians(a)):.1f}" r="8" fill="{RED}"/>'
    o+=f'<circle cx="0" cy="-8" r="15" fill="#c98a5a"/><circle cx="-5" cy="-9" r="2" fill="{T}"/><circle cx="5" cy="-9" r="2" fill="{T}"/><path d="M-5 -2Q0 3 5 -2" stroke="{T}" stroke-width="1.8" fill="none"/></g>'
    return o
h=[f'<rect y="500" width="{W}" height="500" fill="{G}"/>']
# far trunks
for x in(45,200,355):
    for xx in(x,820-x):
        h.append(trunk(xx,16,D,.5)+grooves(xx,16,G))
# faint hidden eyes between far trunks
h.append(eyes(255,700,.5)+eyes(560,640,.45))
# back mound
h.append(mound(800,'#3b5142',40,3))
# mid trunks
for xx in(290,530):
    h.append(trunk(xx,28,M,.9)+grooves(xx,28,D))
h.append(troll(410,610,.7,MD,1))           # long-nosed troll face in central gap
h.append(troll(215,700,.55,MD,2,rot=-6))   # one-eyed troll peeking
# mid mound
h.append(mound(880,MO,34,11))
# creatures behind mid trunks / boulders
h.append(bear(640,815,.85))               # bear behind right boulder
# boulders
h.append(boulder(395,850,125,78,ROCK))
# cleft face in left-center boulder
h.append(f'<path d="M355 840Q395 815 440 840L432 878Q395 895 362 878Z" fill="{T}"/>'+eyes(397,852,.65)+f'<path d="M378 876Q397 884 416 876" stroke="{GO}" stroke-width="2" fill="none"/>')
h.append(boulder(625,880,100,62,ROCK))
h.append(fox(205,835,.72))

# front trunks
for xx in(130,690):
    h.append(trunk(xx,40,C,1.0)+grooves(xx,40,'#8d8266'))
    h.append(roots(xx,40,C,1)+roots(xx,40,C,-1))
h.append(mini(752,925,1.5))                # Humpe-like troll at foot of right front trunk
# front mound edge
h.append(mound(950,GO,22,19))
# knot face high on left front trunk
h.append(f'<ellipse cx="130" cy="600" rx="17" ry="24" fill="{G}"/>'+eyes(130,596,.45))
half=''.join(h)
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {W} {H}" width="{W}" height="{H}">
<defs><clipPath id="bot"><rect x="0" y="500" width="{W}" height="500"/></clipPath>
<g id="half"><g clip-path="url(#bot)">{half}</g></g></defs>
<rect width="{W}" height="{H}" fill="{G}"/>
<use xlink:href="#half"/><use xlink:href="#half" transform="rotate(180 410 500)"/>
<rect x="16" y="16" width="{W-32}" height="{H-32}" rx="24" fill="none" stroke="{GO}" stroke-width="3"/>
</svg>'''
open('public/cards/decks/bauer-folklore/back-vector-emblem.svg','w').write(svg)

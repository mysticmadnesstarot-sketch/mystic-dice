import math
W,H=820,1000
G='#22302a';C='#e8dcbf';GO='#b8a165';M='#5f7552';D='#2f4237';T='#16212a';MD='#46604d';AM='#a9843f'
def cl(x,y,w,sway,k,ph=0):
    return x+sway*(1-math.cos(k*(500-y)+0))*0.5
def trunk(x0,hw,sway,k,fill,ymin=-20):
    L=[];R=[]
    for i in range(0,53):
        y=ymin+i*10
        if y>500:y=500
        cx=x0+sway*(1-math.cos(k*(500-y)))
        w=hw*(0.86+0.14*y/500)
        L.append((cx-w,y));R.append((cx+w,y))
    pts=L+R[::-1]
    d='M'+' L'.join(f'{x:.1f} {y:.1f}' for x,y in pts)+'Z'
    return f'<path d="{d}" fill="{fill}"/>',lambda y:x0+sway*(1-math.cos(k*(500-min(y,500))))
def bough(tx,ty,dr,L,fill,cut):
    d=(f'M{tx} {ty}C{tx+dr*L*.25:.1f} {ty-L*.05:.1f} {tx+dr*L*.7:.1f} {ty+L*.1:.1f} {tx+dr*L:.1f} {ty+L*.55:.1f}'
       f'C{tx+dr*L*.74:.1f} {ty+L*.42:.1f} {tx+dr*L*.6:.1f} {ty+L*.4:.1f} {tx+dr*L*.62:.1f} {ty+L*.34:.1f}'
       f'C{tx+dr*L*.5:.1f} {ty+L*.34:.1f} {tx+dr*L*.38:.1f} {ty+L*.36:.1f} {tx+dr*L*.4:.1f} {ty+L*.27:.1f}'
       f'C{tx+dr*L*.25:.1f} {ty+L*.3:.1f} {tx+dr*L*.12:.1f} {ty+L*.3:.1f} {tx} {ty+L*.2:.1f}Z')
    s=f'<path d="{d}" fill="{fill}"/>'
    s+=f'<path d="M{tx+dr*L*.05:.1f} {ty+L*.07:.1f}C{tx+dr*L*.4:.1f} {ty+L*.06:.1f} {tx+dr*L*.7:.1f} {ty+L*.22:.1f} {tx+dr*L*.92:.1f} {ty+L*.5:.1f}" stroke="{cut}" stroke-width="2.4" fill="none" stroke-linecap="round"/>'
    return s
def boughs(fn,hw,fill,cut,L0,ys,start=0):
    s=''
    for i,y in enumerate(ys):
        dr=1 if (i+start)%2==0 else -1
        L=L0*(0.8+0.2*math.sin(i*1.7))
        s+=bough(fn(y)+dr*hw*.7,y,dr,L,fill,cut)
    return s
def troll(cx,cy,s,col,kind=0,eye=GO,rot=0):
    c=lambda p:p
    nose={0:'M-8 -8C-20 20-10 44 6 42C20 40 22 26 12 18C10 6 6 -2 8 -8Z',
          1:'M-6 -10C-14 30-8 70 14 82C26 84 24 70 14 60C10 40 8 10 8 -10Z',
          2:'M-10 -6C-24 12-16 30-2 32C14 34 22 20 10 -6Z'}[kind]
    head={0:'M-60 -10C-62 -60-30 -80 0 -80C30 -80 62 -60 60 -10C58 30 30 60 0 62C-30 60-58 30-60 -10Z',
          1:'M-44 -14C-46 -60-22 -80 0 -80C22 -80 46 -60 44 -14C42 30 22 56 0 60C-22 56-42 30-44 -14Z',
          2:'M-66 -6C-68 -56-34 -76 0 -76C34 -76 68 -56 66 -6C64 34 34 54 0 54C-34 54-64 34-66 -6Z'}[kind]
    ear='<path d="M-56 -20L-96 -52L-60 10Z M56 -20L96 -52L60 10Z"/>' if kind!=1 else '<path d="M-42 -30L-86 -78L-46 0Z M42 -30L86 -78L46 0Z"/>'
    hair='<path d="M-50 -55L-46 -96L-26 -72L-12 -104L4 -74L20 -100L30 -70L48 -92L50 -52Z"/>' if kind!=2 else '<path d="M-52 -46L-70 -104L-30 -68Z M52 -46L70 -104L30 -68Z"/>'
    lighter=MD
    o=f'<g transform="translate({cx} {cy}) rotate({rot}) scale({s})"><g fill="{col}">{ear}{hair}<path d="{head}"/></g>'
    o+=f'<path d="{nose}" fill="{lighter}"/>'
    o+=f'<path d="M-52 -20Q-26 -42-4 -20L-4 -10Q-26 -28-52 -6ZM52 -20Q26 -42 4 -20L4 -10Q26 -28 52 -6Z" fill="{T}"/>'
    if kind==2:
        o+=f'<ellipse cx="0" cy="-10" rx="16" ry="12" fill="{eye}"/><ellipse cx="0" cy="-10" rx="3" ry="9" fill="{T}"/>'
    else:
        for x in(-26,26):
            o+=f'<ellipse cx="{x}" cy="-8" rx="9" ry="6.5" fill="{eye}"/><ellipse cx="{x}" cy="-8" rx="2.2" ry="5.5" fill="{T}"/>'
    my=34 if kind==0 else 40
    o+=f'<path d="M-30 {my}Q0 {my+20} 30 {my}" stroke="{T}" stroke-width="3.5" fill="none" stroke-linecap="round"/>'
    o+=f'<path d="M-20 {my+6}L-16 {my+22}L-9 {my+10}ZM20 {my+6}L16 {my+22}L9 {my+10}Z" fill="{C}"/>'
    return o+'</g>'
def bear(cx,cy,s,col=MD):
    return (f'<g transform="translate({cx} {cy}) scale({s})"><circle cx="-42" cy="-40" r="18" fill="{col}"/><circle cx="42" cy="-40" r="18" fill="{col}"/>'
      f'<circle cx="-42" cy="-40" r="8" fill="{T}"/><circle cx="42" cy="-40" r="8" fill="{T}"/><ellipse cx="0" cy="0" rx="54" ry="48" fill="{col}"/>'
      f'<ellipse cx="0" cy="16" rx="26" ry="19" fill="#6d8a72"/><ellipse cx="0" cy="6" rx="9" ry="6" fill="{T}"/><path d="M0 12V24M-10 28Q0 34 10 28" stroke="{T}" stroke-width="3" fill="none" stroke-linecap="round"/>'
      f'<ellipse cx="-24" cy="-12" rx="6" ry="5" fill="{GO}"/><ellipse cx="24" cy="-12" rx="6" ry="5" fill="{GO}"/><circle cx="-24" cy="-12" r="2.2" fill="{T}"/><circle cx="24" cy="-12" r="2.2" fill="{T}"/></g>')
def fox(cx,cy,s):
    return (f'<g transform="translate({cx} {cy}) scale({s})"><path d="M-50 -20L-46 -86L-14 -44L14 -44L46 -86L50 -20C44 20 20 50 0 68C-20 50-44 20-50 -20Z" fill="{AM}"/>'
      f'<path d="M-40 -64L-18 -42L-42 -40ZM40 -64L18 -42L42 -40Z" fill="{T}"/>'
      f'<path d="M-48 -2C-30 12-12 20 0 18C12 20 30 12 48 -2C40 28 20 52 0 68C-20 52-40 28-48 -2Z" fill="{C}"/>'
      f'<ellipse cx="0" cy="52" rx="8" ry="6" fill="{T}"/><path d="M-30 -14Q-20 -26-8 -12ZM30 -14Q20 -26 8 -12Z" fill="{T}"/>'
      f'<path d="M-26 -16Q-18 -22-12 -14M26 -16Q18 -22 12 -14" stroke="{GO}" stroke-width="3" fill="none"/></g>')
def eyes(x,y,s=1,col=GO):
    return ''.join(f'<ellipse cx="{x+dx*s}" cy="{y}" rx="{7*s}" ry="{5*s}" fill="{col}"/><ellipse cx="{x+dx*s}" cy="{y}" rx="{1.8*s}" ry="{4.5*s}" fill="{T}"/>' for dx in(-15,15))
h=[]
# back thin spruces (dark) with boughs
tb,fb=trunk(215,10,10,.011,D)
h.append(boughs(fb,10,D,G,86,range(20,470,44)));h.append(tb)
tb2,fb2=trunk(605,10,-10,.011,D)
h.append(boughs(fb2,10,D,G,86,range(34,470,44),1));h.append(tb2)
# creatures in gaps
h.append(troll(410,300,1.25,MD,0))
h.append(bear(222,420,.92))
h.append(fox(600,205,.92))
h.append(troll(215,120,.62,MD,1))
h.append(eyes(603,392,.7))
# mid moss trunks
tm,fm=trunk(300,22,14,.012,M)
h.append(boughs(fm,22,M,D,84,range(10,480,64)));h.append(tm)
tm2,fm2=trunk(520,22,-14,.012,M)
h.append(boughs(fm2,22,M,D,84,range(40,480,64),1));h.append(tm2)
# peeking troll behind left front trunk
h.append(troll(178,320,.8,MD,2,rot=8))
# front cream
tf,ff=trunk(120,34,18,.010,C)
h.append(boughs(ff,34,C,G,150,range(0,480,56)));h.append(tf)
tf2,ff2=trunk(700,34,-18,.010,C)
h.append(boughs(ff2,34,C,G,150,range(28,480,56),1));h.append(tf2)
# knot-hole troll in right front trunk
kx=ff2(250)
h.append(f'<path d="M{kx-20:.0f} 222Q{kx:.0f} 200 {kx+20:.0f} 222L{kx+16:.0f} 262Q{kx:.0f} 286 {kx-16:.0f} 262Z" fill="{G}"/>'+eyes(kx,244,.55)+f'<path d="M{kx-12:.0f} 262Q{kx:.0f} 270 {kx+12:.0f} 262" stroke="{GO}" stroke-width="2" fill="none"/>')
# hidden eyes in left front trunk low
kx2=ff(448)
h.append(f'<ellipse cx="{kx2:.0f}" cy="444" rx="17" ry="22" fill="{G}"/>'+eyes(kx2,440,.45))
def groove(fn,off,col):
    pts=[(fn(y)+off*(0.86+0.14*y/500),y) for y in range(0,501,10)]
    return '<path d="M'+' L'.join(f'{x:.1f} {y}' for x,y in pts)+f'" stroke="{col}" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-dasharray="46 22 18 30"/>'
h.append(groove(ff,-14,G)+groove(ff,12,G)+groove(ff2,-12,G)+groove(ff2,14,G)+groove(fm,-6,D)+groove(fm2,7,D))
half=''.join(h)
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {W} {H}" width="{W}" height="{H}">
<defs><clipPath id="top"><rect x="0" y="0" width="{W}" height="500"/></clipPath>
<g id="half"><g clip-path="url(#top)"><rect width="{W}" height="500" fill="{G}"/>{half}</g></g></defs>
<rect width="{W}" height="{H}" fill="{G}"/>
<use xlink:href="#half"/><use xlink:href="#half" transform="rotate(180 410 500)"/>
<rect x="16" y="16" width="{W-32}" height="{H-32}" rx="24" fill="none" stroke="{GO}" stroke-width="3"/>
</svg>'''
open('public/cards/decks/bauer-folklore/back-vector-emblem.svg','w').write(svg)

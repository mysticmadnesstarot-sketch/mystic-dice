import math
W,H=820,1000
G='#22302a';C='#e8dcbf';GO='#b8a165';M='#5f7552';T='#16212a';D='#2f4237'
def spruce(cx,base,h,w,n,fill):
    out=[];th=h/n
    for i in range(n):
        top=base-h+i*th*0.82
        bot=top+th*1.35
        ww=w*(0.35+0.65*(i+1)/n)
        out.append(f'<path d="M{cx} {top:.1f}C{cx+ww*.25:.1f} {top+th*.5:.1f} {cx+ww*.7:.1f} {bot-th*.35:.1f} {cx+ww:.1f} {bot:.1f}Q{cx} {bot-th*.28:.1f} {cx-ww:.1f} {bot:.1f}C{cx-ww*.7:.1f} {bot-th*.35:.1f} {cx-ww*.25:.1f} {top+th*.5:.1f} {cx} {top:.1f}Z" fill="{fill}"/>')
    return ''.join(out)
def star(x,y,r):
    return f'<path d="M{x} {y-r}Q{x} {y} {x+r*.6} {y}Q{x} {y} {x} {y+r}Q{x} {y} {x-r*.6} {y}Q{x} {y} {x} {y-r}Z" fill="{C}"/>'
h=[]
# sky
h.append(f'<rect x="130" y="160" width="560" height="340" fill="{T}"/>')
# moon crescent
h.append(f'<circle cx="440" cy="300" r="64" fill="{C}"/><circle cx="466" cy="284" r="56" fill="{T}"/>')
for x,y,r in[(300,250,9),(350,320,6),(540,230,8),(580,330,6),(250,330,5),(500,380,5),(360,215,5)]:
    h.append(star(x,y,r))
# far skyline (moss) and near (dark)
for cx,hh,w,n in[(190,150,40,6),(250,210,48,7),(330,130,36,5),(520,170,40,6),(600,230,50,7),(660,140,38,5)]:
    h.append(spruce(cx,500,hh,w,n,M))
for cx,hh,w,n in[(150,250,56,8),(215,120,34,5),(300,180,44,6),(570,120,34,5),(640,210,50,7)]:
    h.append(spruce(cx,500,hh,w,n,D))
# troll hill on right with eyes
h.append(f'<path d="M455 500C455 450 480 418 520 410C556 404 580 430 584 462C586 480 584 492 584 500Z" fill="{D}"/>')
h.append(f'<path d="M505 436L520 442M545 440L530 446" stroke="{GO}" stroke-width="3" fill="none" stroke-linecap="round"/>'
         f'<ellipse cx="514" cy="450" rx="6" ry="4.5" fill="{GO}"/><ellipse cx="538" cy="452" rx="6" ry="4.5" fill="{GO}"/>'
         f'<path d="M526 460C522 474 524 486 534 490" stroke="{M}" stroke-width="3" fill="none" stroke-linecap="round"/>')
# bank
h.append(f'<path d="M130 500L130 478C190 466 250 470 300 480C340 488 380 486 420 492L440 500Z" fill="{G}"/>')
# princess on bank facing tarn: gown, hair, crown
px,py=358,486
h.append(f'<path d="M{px} {py-92}C{px-10} {py-92} {px-12} {py-78} {px-8} {py-70}C{px-22} {py-60} {px-34} {py-20} {px-40} {py}L{px+40} {py}C{px+32} {py-20} {px+22} {py-56} {px+10} {py-68}C{px+14} {py-78} {px+10} {py-92} {px} {py-92}Z" fill="{C}"/>')
h.append(f'<path d="M{px-9} {py-84}C{px-26} {py-70} {px-28} {py-34} {px-24} {py-10}C{px-18} {py-34} {px-12} {py-60} {px-4} {py-72}Z" fill="{GO}"/>')
h.append(f'<path d="M{px-9} {py-96}L{px-9} {py-110}L{px-3} {py-102}L{px} {py-113}L{px+3} {py-102}L{px+9} {py-110}L{px+9} {py-96}Z" fill="{GO}"/>')
h.append(f'<path d="M{px-14} {py-42}C{px-4} {py-36} {px+8} {py-36} {px+18} {py-42}" stroke="{G}" stroke-width="2" fill="none"/>')
half=''.join(h)
# ornament outside oval (top half), mirrored left/right
orn=[]
def vine(sx):
    t=f'<g transform="translate(410 0) scale({sx} 1) translate(-410 0)">'
    t+=f'<path d="M150 470C84 440 66 360 92 290C110 240 164 212 172 160C176 130 150 104 118 104" fill="none" stroke="{GO}" stroke-width="5" stroke-linecap="round"/>'
    t+=f'<path d="M92 290C60 280 40 250 50 218" fill="none" stroke="{GO}" stroke-width="3.5" stroke-linecap="round"/>'
    t+=f'<path d="M172 160C206 150 224 126 216 100" fill="none" stroke="{GO}" stroke-width="3.5" stroke-linecap="round"/>'
    t+=f'<circle cx="118" cy="104" r="6" fill="{GO}"/><circle cx="50" cy="218" r="5" fill="{GO}"/><circle cx="216" cy="100" r="5" fill="{GO}"/>'
    t+=spruce(84,438,150,22,6,C)
    t+=spruce(64,306,100,16,5,M)
    t+='</g>'
    return t
orn.append(vine(1));orn.append(vine(-1))
# crown above oval
orn.append(f'<path d="M370 168L370 132L388 150L410 118L432 150L450 132L450 168Z" fill="{GO}"/><circle cx="370" cy="128" r="5" fill="{GO}"/><circle cx="410" cy="112" r="5" fill="{GO}"/><circle cx="450" cy="128" r="5" fill="{GO}"/><rect x="368" y="168" width="84" height="6" fill="{C}"/>')
orn.append(f'<path d="M150 70Q410 36 670 70" fill="none" stroke="{GO}" stroke-width="3"/>')
orn=''.join(orn)
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {W} {H}" width="{W}" height="{H}">
<defs><clipPath id="ov"><ellipse cx="410" cy="500" rx="280" ry="340"/></clipPath>
<g id="half"><g clip-path="url(#ov)">{half}</g>{orn}</g></defs>
<rect width="{W}" height="{H}" fill="{G}"/>
<rect x="18" y="18" width="{W-36}" height="{H-36}" rx="26" fill="none" stroke="{GO}" stroke-width="4"/>
<rect x="30" y="30" width="{W-60}" height="{H-60}" rx="18" fill="none" stroke="{C}" stroke-width="1.5"/>
<use xlink:href="#half"/><use xlink:href="#half" transform="rotate(180 410 500)"/>
<ellipse cx="410" cy="500" rx="280" ry="340" fill="none" stroke="{GO}" stroke-width="5"/>
<ellipse cx="410" cy="500" rx="292" ry="352" fill="none" stroke="{C}" stroke-width="1.5"/>
<path d="M130 500H690" stroke="{C}" stroke-width="1.5" opacity=".6"/>
<path d="M300 514H340M380 520H450M500 514H560M250 530H290M580 530H620" stroke="{C}" stroke-width="1.5" opacity=".35" stroke-linecap="round"/>
</svg>'''
open('public/cards/decks/bauer-folklore/back-vector-emblem.svg','w').write(svg)

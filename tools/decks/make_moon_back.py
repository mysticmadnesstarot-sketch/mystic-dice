import math
W,H=820,1000
DK='#131c3a';IN='#24386a';MD='#3a5688';CR='#f2e6c9';GD='#c99b4a'
def bez(a,b,c,d,t):
    u=1-t;return (u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0], u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1])
def path(d):
    # back slope rising into one continuous spiral, all lines sharing the same flow
    R=100-d
    pts=[bez((-250+d*.6,150),(-130+d,120),(-R*.95,-R),(0,-R),i/40) for i in range(41)]
    turns=1.45*2*math.pi
    for i in range(1,91):
        t=i/90;a=-math.pi/2+turns*t;r=R*(1-.82*t)
        pts.append((r*math.cos(a),r*math.sin(a)))
    return pts
def poly(p): return 'M'+' L'.join(f'{x:.1f} {y:.1f}' for x,y in p)
def taper(p,wmax,col):
    L=[];R=[];n=len(p)-1
    for i,(x,y) in enumerate(p):
        ax,ay=p[max(i-1,0)];bx,by=p[min(i+1,n)];tx,ty=bx-ax,by-ay;l=math.hypot(tx,ty) or 1
        w=wmax*math.sin(math.pi*min(max(i/n,.001),.999))**.6/2
        L.append((x-ty/l*w,y+tx/l*w));R.append((x+ty/l*w,y-tx/l*w))
    return f'<path d="{poly(L+R[::-1])}Z" fill="{col}"/>'
def claws():
    d=''
    R=100
    for i in range(7):
        a=math.radians(-86+i*17);b=a+math.radians(19);m=(a+b)/2
        p=lambda an,rr:(rr*math.cos(an),rr*math.sin(an))
        L=30-i*2.2
        s=p(a,R-6);t=p(b+.14,R+L);e=p(b,R-6);c1=p(a+.02,R+L*.9);c2=p(m+.1,R+L*.3)
        d+=f'M{s[0]:.1f} {s[1]:.1f}Q{c1[0]:.1f} {c1[1]:.1f} {t[0]:.1f} {t[1]:.1f}Q{c2[0]:.1f} {c2[1]:.1f} {e[0]:.1f} {e[1]:.1f}Z'
    return f'<path d="{d}" fill="{CR}"/>'
def wave(x,y,s,fl,body):
    o=path(0)
    shape=poly(o[:93])+' C90 70 40 90 60 120 C90 160 170 170 250 180 L250 320 L-250 320Z'
    g=f'<g transform="translate({x} {y}) scale({fl*s} {s})">'
    g+=f'<path d="{shape}" fill="{body}"/>'
    g+=taper(o,20,CR)+taper(path(34),12,CR)+taper(path(62),7,CR)
    return g+'</g>'
waves=wave(235,890,1.35,1,IN)
def plover(x,y,k,rot):
    d='M-46 -14C-30 -18 -14 -12 -6 -6C-2 -14 6 -18 14 -14L26 -12L15 -7C14 -2 10 2 6 4C22 6 36 0 52 -16C46 8 30 20 8 18L-4 30L-4 16C-22 14 -36 2 -46 -14Z'
    return f'<path transform="translate({x} {y}) rotate({rot}) scale({k})" d="{d}" fill="{CR}"/>'
birds=plover(196,318,1.05,-14)+plover(286,250,.72,-4)+plover(132,424,.55,-20)
sc=''.join(f'<circle cx="{x}" cy="{y+26}" r="{r}"/>' for k,y in enumerate(range(0,1060,26)) for x in range(-26+(k%2)*26,860,52) for r in(26,17,8))
# one thin cloud band across the moon; its turned twin crosses the other side
cloud=(f'<path d="M150 430C220 430 250 418 320 418H452C466 418 466 432 452 432H390C372 432 372 444 390 444H500C516 444 516 456 500 456H300C250 456 230 444 150 430Z" fill="{MD}"/>')
def zig():
    top='M30 40'+''.join(f'L{40+i*20} 26L{50+i*20} 40' for i in range(38))
    side='M40 30'+''.join(f'L26 {40+i*20}L40 {50+i*20}' for i in range(47))
    return f'<path d="{top}"/><path d="{side}"/>'
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {W} {H}" width="{W}" height="{H}">
<defs><clipPath id="win"><rect x="36" y="36" width="748" height="928" rx="14"/></clipPath><g id="half">{waves}</g></defs>
<rect width="{W}" height="{H}" rx="30" fill="{DK}"/>
<g clip-path="url(#win)"><rect width="{W}" height="{H}" fill="{IN}"/>
<circle cx="410" cy="500" r="200" fill="{CR}"/>
<use xlink:href="#half"/><use xlink:href="#half" transform="rotate(180 410 500)"/></g>
<rect x="36" y="36" width="748" height="928" rx="14" fill="none" stroke="{GD}" stroke-width="4"/>
</svg>'''
open('public/cards/decks/yoshitoshi-moon/back-vector-emblem.svg','w').write(svg)

import math
INK='#14282a'
MIST=(206,212,188)
def mix(c,t):
    r=[int(c[i:i+2],16) for i in (1,3,5)]
    return '#%02x%02x%02x'%tuple(int(a*(1-t)+b*t) for a,b in zip(r,MIST))
def fluff(cx,cy,rx,ry,n,b=1.22):
    p=lambda a,k=1:(cx+rx*k*math.cos(a),cy+ry*k*math.sin(a))
    x,y=p(0);d=f'M{x:.3f} {y:.3f}'
    for i in range(n):
        m=p((i+.5)*2*math.pi/n,b);e=p((i+1)*2*math.pi/n)
        d+=f'Q{m[0]:.3f} {m[1]:.3f} {e[0]:.3f} {e[1]:.3f}'
    return d+'Z'
def troll(x,g,h,fur,beard=None,cap=None,hair=None,crown=False,pose='wave',dirn=1,fade=0,tail=True,nose='bulb'):
    c=lambda col:mix(col,fade)
    ink=c(INK);skin=c('#c9a27a');w=.014
    st=f'stroke="{ink}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"'
    def path(d,f):return f'<path d="{d}" fill="{f}" {st}/>'
    def limb(d,col,t):return (f'<path d="{d}" fill="none" stroke="{ink}" stroke-width="{t+w*1.8}" stroke-linecap="round"/>'
                             f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{t}" stroke-linecap="round"/>')
    def hand(hx,hy,a):
        s=''
        for da in(-.6,0,.6):
            s+=limb(f'M{hx} {hy}l{.07*math.cos(a+da):.3f} {.07*math.sin(a+da):.3f}',skin,.026)
        return s+f'<circle cx="{hx}" cy="{hy}" r=".04" fill="{skin}"/>'
    o=f'<g transform="translate({x} {g}) scale({dirn*h} {h})">'
    if tail:o+=limb('M-.2 -.2C-.42 -.12 -.52 -.3 -.42 -.42',c(fur),.035)+path(fluff(-.42,-.46,.05,.065,7,1.4),c(fur))
    # legs and big feet
    for fx in(-.14,.1):
        o+=limb(f'M{fx} -.2L{fx+.01} -.05',c(fur),.1)+path(f'M{fx-.07} 0C{fx-.09} -.09 {fx+.04} -.09 {fx+.1} -.06C{fx+.18} -.05 {fx+.18} 0 {fx+.12} 0Z',skin)
    if pose=='wave':back=('M-.18 -.46C-.34 -.42 -.34 -.3 -.3 -.22',(-.3,-.21,1.7))
    else:back=('M-.18 -.46C-.3 -.4 -.3 -.3 -.2 -.26',(-.2,-.26,.5))
    o+=limb(back[0],c(fur),.08)+hand(*back[1])
    o+=path(fluff(-.02,-.34,.25,.22,15,1.2),c(fur))
    # curls in fur
    o+=f'<path d="M-.16 -.34q.04 -.06 .08 0M-.1 -.22q.04 -.05 .08 .01M-.19 -.24q.03 -.04 .06 0" fill="none" {st} opacity=".7"/>'
    # head
    if hair:o+=path(fluff(-.03,-.68,.22,.19,13,1.38),c(hair))
    o+=path('M-.17 -.62C-.19 -.86 .2 -.88 .2 -.64C.21 -.46 -.14 -.44 -.17 -.62Z',skin)
    o+=path('M-.14 -.68C-.32 -.8 -.36 -.68 -.3 -.62C-.26 -.56 -.18 -.57 -.14 -.6Z',skin)  # ear
    if beard:o+=path('M-.11 -.58C-.2 -.42 -.08 -.36 -.1 -.26C-.02 -.3 0 -.24 .03 -.18C.08 -.25 .14 -.24 .16 -.31C.2 -.32 .28 -.3 .3 -.36C.24 -.38 .26 -.48 .2 -.56C.14 -.5 -.04 -.5 -.11 -.58Z',c(beard))+f'<path d="M-.04 -.5q-.03 .1 .03 .18M.08 -.49q-.02 .08 .03 .17M.17 -.48q.01 .07 .05 .1" fill="none" {st} opacity=".6"/>'
    else:o+=f'<path d="M.02 -.52Q.11 -.47 .18 -.54" fill="none" {st}/>'
    # eyes, brows, cheek
    for ex,er in((.02,.026),(.13,.022)):
        o+=f'<circle cx="{ex}" cy="-.695" r="{er}" fill="{c("#f6efd8")}" {st}/><circle cx="{ex+.008}" cy="-.693" r=".01" fill="{ink}"/>'
    o+=f'<path d="M-.04 -.735q.05 -.045 .1 -.012M.1 -.745q.05 -.028 .09 .012" fill="none" {st}/><circle cx="-.04" cy="-.62" r=".028" fill="{c("#c5683d")}" opacity=".55"/>'
    if nose=='long':o+=path('M.1 -.68C.2 -.68 .3 -.62 .42 -.56C.5 -.52 .48 -.44 .4 -.47C.3 -.52 .18 -.55 .1 -.59Z',skin)
    else:o+=path('M.1 -.68C.2 -.7 .24 -.64 .25 -.61C.36 -.62 .39 -.48 .28 -.47C.17 -.45 .12 -.52 .12 -.58Z',skin)
    if cap:
        o+=path('M-.18 -.74C-.14 -.94 -.08 -1.04 .04 -1.1C.0 -1.02 .12 -.96 .2 -.76C.08 -.8 -.06 -.8 -.18 -.74Z',c(cap))
        o+=path(fluff(.06,-1.1,.035,.035,6,1.35),c('#f1e8cf'))
    if crown:o+=path('M-.11 -.79L-.13 -.93L-.05 -.86L.02 -.97L.08 -.86L.17 -.92L.14 -.79C.06 -.82 -.04 -.82 -.11 -.79Z',c('#d3ae55'))
    if pose=='wave':o+=limb('M.12 -.42C.34 -.36 .42 -.54 .4 -.7',c(fur),.08)+hand(.4,-.72,-1.6)
    elif pose=='point':o+=limb('M.12 -.4C.24 -.34 .36 -.38 .46 -.4',c(fur),.08)+hand(.48,-.4,0)
    else:o+=limb('M.12 -.42C.28 -.36 .24 -.26 .1 -.28',c(fur),.08)+hand(.09,-.28,3.4)
    return o+'</g>'

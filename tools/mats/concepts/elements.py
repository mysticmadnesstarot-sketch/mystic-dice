# Four elements: wand in fire (top), sword in wind (right), chalice in the sea (bottom), pentacle in roots (left).
from lib import *
from four_common import pol

BG = '#15203f'    # 60: night indigo
SEA = '#5f9fae'   # 30: sea teal (ICE is its tint, DEEP and MID its shades)
ICE = '#e2eef0'
VIO = '#a58bdc'   # 10: violet (LIL tint, PLUM shade)
LIL = '#cdbdf0'; PLUM = '#5a4796'; DEEP = '#24486a'; MID = '#3a6d87'
c = Cloth('elements', BG)
S = lambda P, n=14: smooth(P, n)

def normals(P):
    T = np.gradient(P, axis=0); T /= (np.hypot(*T.T)+1e-9)[:, None]
    return np.c_[-T[:, 1], T[:, 0]]

def resample(P, step=11):
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; n = max(8, int(d[-1]/step))
    u = np.linspace(0, d[-1], n); return np.c_[np.interp(u, d, P[:, 0]), np.interp(u, d, P[:, 1])]

def form(P, W, fill, ink, gap=13, line=ICE, halo=10, lw=4.5, side=1, heavy=.82, lines_on=True):
    """an engraved flowing shape: half width W along spine P, hatched along its length, shaded on one side"""
    P = resample(np.asarray(P, float)); s = np.linspace(0, 1, len(P))
    W = W(s) if callable(W) else np.full(len(P), float(W))
    N_ = normals(P); A = P+N_*W[:, None]; B = P-N_*W[:, None]
    out = np.vstack([A, B[::-1]])
    if halo:
        c.add(poly(np.vstack([P+N_*(W+halo)[:, None], (P-N_*(W+halo)[:, None])[::-1]])), BG)
    c.add(poly(out), fill)
    if lines_on:
        n = max(3, int(2*W.max()/gap))
        for u in np.linspace(-.82, .82, n):
            t = np.clip((u*side+.82)/1.64, 0, 1)
            w = np.minimum(gap*(.08+heavy*t**1.6), W*.5)
            Q = P+N_*(W*u)[:, None]
            a, b = int(len(P)*.05*abs(u)*3), len(P)-int(len(P)*.16*abs(u))
            if b-a > 6: c.add(ribbon(Q[a:b], w[a:b], (.18, .3), jit=.05), ink)
    if line and lw:
        c.add(ribbon(A, lw, (.02, .02))+ribbon(B, lw, (.02, .02)), line)

flame_w = lambda w: (lambda s: w*np.sin(np.pi*np.clip(.16+.84*s, 0, 1))**.9*(1-s)**.15+1)
leaf_w = lambda w: (lambda s: w*np.sin(np.pi*s**.72)+1.5)
root_w = lambda w, e=4: (lambda s: w*(1-s)**.85+e)

def curl(x, y, a, L, turn, n=60, start=.0):
    """a stroke that starts at x,y heading a and winds tighter as it goes"""
    s = np.linspace(0, 1, n); h = a+turn*(start*s+(1-start)*s**2.6)
    return np.c_[x+np.cumsum(np.cos(h))*L/n, y+np.cumsum(np.sin(h))*L/n]

def leaf(x, y, a, L, w, fill=SEA, ink=BG):
    u = np.array([math.cos(a), math.sin(a)]); n = np.array([-u[1], u[0]]); p = np.array([x, y], float)
    P = S([p, p+u*L*.5+n*L*.08, p+u*L], 20)
    form(P, leaf_w(w), fill, ink, gap=9, line=ICE, halo=8, lw=3.5, heavy=.55, lines_on=False)
    Q = resample(P, 4); c.add(ribbon(Q[:int(len(Q)*.86)], 5, (0, .6)), ink)
    for i in np.linspace(.18, .7, 5):
        j = int(i*(len(Q)-1)); q = Q[j]; ww = w*math.sin(math.pi*i**.72)
        for sg in (-1, 1):
            e = q+u*ww*.75+n*sg*ww*.82
            c.add(ribbon(S([q, q+u*ww*.45+n*sg*ww*.38, e], 6), 4.5, (0, .9)), ink)

def spark(x, y, r, col=ICE): c.add(star(x, y, r, 4, .24), col)

# ---------------------------------------------------------------- grounds: four engraved weathers that interlock
ang = TH+.30*noise(330, 4, 2)+.22*np.sin(RR/150)
def sect(a):
    d = np.abs(np.angle(np.exp(1j*(ang-a)))); return 1-ss(math.pi/4-.09, math.pi/4+.09, d)
ring = ss(505, 640, RR)*dia(95)
# fire: licking rays
th2 = TH+.16*np.sin(RR/85+TH*5)
flare = .5+.5*np.sin(th2*46)
a_ = np.linspace(0, 2*math.pi, 420, endpoint=False)
rays = []
for a in a_:
    r = np.arange(490, 1420, 15.); aa = a+.05*np.sin(r/85+a*7)
    rays.append(np.c_[r*np.cos(aa), r*np.sin(aa)])
c.add(engrave(rays, sect(-math.pi/2)*ring*(.10+.62*flare**2), 13, lo=.06), PLUM)
# air: long drifting streams
w_ = noise(300, 11, 2)
c.add(engrave(lines(-.12, 17, 70*w_+14*np.sin(GX/90), 1, step=10), sect(0)*ring*(.12+.55*(.5+.5*np.sin(GY/34+6*w_))**2), 17, lo=.06), MID)
# water: swell
c.add(engrave(lines(0, 17, 34*np.sin(GX/70+2*noise(260, 2, 2))+20*noise(150, 9, 2), 1, step=10), sect(math.pi/2)*ring*(.16+.6*(.5+.5*np.sin(GY/27+np.sin(GX/70)*2))**2), 17, lo=.06), MID)
# earth: strata like wood grain
grain = noise(230, 8, 3)
c.add(engrave(rings(-1000, 120, 40, 1100, 17, 62*grain, step=10), sect(math.pi)*ring*(.14+.55*(.5+.5*np.sin(np.hypot(GX+1000, GY-120)/31+5*grain))**2), 17, lo=.06), '#2f6272')

# ---------------------------------------------------------------- calm middle
c.add(dot(0, 0, 492), BG)
mid_t = np.where(RR < 462, .10+.16*ss(120, 460, RR)*(.6+.4*np.cos(TH*4)**2), 0)
c.add(engrave(rings(0, 0, 14, 462, 14, 9*np.sin(TH*8)*ss(150, 450, RR), step=11), mid_t, 14, lo=.02), DEEP)

for k in range(4):
    a = k*math.pi/2 - math.pi/2
    for sg in (-1, 1):
        for q, w in ((1.0, 8), (.72, 5), (.46, 3.5)):
            P = smooth([pol(a, 60), pol(a+sg*.55*q, 210), pol(a+sg*.5*q, 330*(.6+.4*q)), pol(a+sg*.05, 432*(.55+.45*q))], 20)
            c.add(ribbon(P, w, (.2, .4)), DEEP)
        P = smooth([pol(a+math.pi/4, 120), pol(a+math.pi/4+sg*.3, 260), pol(a+math.pi/4+sg*.12, 350), pol(a+math.pi/4, 300)], 18)
        c.add(ribbon(P, 5, (.1, .7)), DEEP)
for r_ in (60, 438): c.add(circle(0, 0, r_, 4), DEEP)
c.add(star(0, 0, 50, 8, .3), DEEP)

# ---------------------------------------------------------------- FIRE: tongues behind the wand
def lick(pts, w, fill, ink, line=LIL, side=1, halo=11):
    P = S(pts, 20)
    form(P, lambda t: w*np.interp(t, [0, .14, .34, .55, .75, .9, 1], [.55, 1, .82, .48, .24, .09, 0])+.5, fill, ink, gap=11, line=line, halo=halo, lw=3.5, side=side, heavy=.9)
for sx in (-1, 1):
    X_ = lambda pts: [(sx*a, b) for a, b in pts]
    lick(X_([(300, -505), (450, -560), (455, -660), (545, -715), (640, -690), (690, -735)]), 58, PLUM, BG, VIO, sx)
    lick(X_([(400, -500), (500, -520), (560, -600), (650, -590), (745, -620)]), 34, VIO, PLUM, LIL, -sx)
    lick(X_([(240, -520), (385, -640), (330, -770), (340, -880), (440, -930), (445, -1010)]), 82, VIO, PLUM, LIL, sx)
    lick(X_([(120, -530), (230, -700), (150, -850), (145, -970), (250, -1060), (235, -1160)]), 90, VIO, PLUM, LIL, -sx)
    lick(X_([(20, -540), (105, -730), (55, -900), (30, -1030), (95, -1140), (65, -1245)]), 72, PLUM, BG, VIO, sx)
    lick(X_([(190, -515), (285, -620), (225, -710), (225, -790), (290, -850), (275, -905)]), 48, ICE, VIO, ICE, sx)
    lick(X_([(75, -515), (135, -630), (85, -730), (95, -810), (150, -880), (130, -950)]), 46, LIL, VIO, ICE, -sx)
    for pts, w in ((X_([(455, -820), (500, -870), (480, -930), (520, -975)]), 22), (X_([(295, -1010), (345, -1050), (320, -1100), (345, -1150)]), 20), (X_([(600, -760), (610, -810), (575, -840), (590, -885)]), 18)):
        lick(pts, w, VIO, PLUM, LIL, sx, 7)
for x, y, r in ((-330, -1020, 20), (385, -925, 17), (-175, -1180, 14), (170, -1195, 22), (-540, -815, 15), (560, -800, 20)):
    spark(x, y, r)

# the wand: living wood with a bud of flame, and a salamander wound round it
def staff_x(y): return 9*np.sin((y+500)/105)
ys = np.linspace(-505, -1125, 90); stf = np.c_[staff_x(ys), ys]
sw = lambda s: 30+9*s+4*np.sin(s*19)*(1-s*.4)
# salamander, parameterised up the staff
u = np.linspace(0, 1, 260); sy_ = -548-470*u
ph = u*3.1*math.pi+.4
sal = np.c_[staff_x(sy_)+(88-20*u)*np.sin(ph), sy_]
swid = 3+31*np.clip(u/.62, 0, 1)**.8-9*np.clip((u-.86)/.08, 0, 1)
front = np.cos(ph) > 0
def sal_part(mask):
    e = np.flatnonzero(np.diff(np.r_[0, mask.astype(int), 0]))
    for a, b in zip(e[::2], e[1::2]):
        a, b = max(a-3, 0), min(b+3, 260); P = sal[a:b]; N_ = normals(P); W = swid[a:b]
        c.add(poly(np.vstack([P+N_*(W+9)[:, None], (P-N_*(W+9)[:, None])[::-1]])), BG)
        c.add(poly(np.vstack([P+N_*W[:, None], (P-N_*W[:, None])[::-1]])), SEA)
        for i in range(2, len(P)-2, 4):
            v = np.linspace(-.9, .9, 12); tg = np.array([-N_[i][1], N_[i][0]])
            c.add(ribbon(P[i]+np.outer(v*W[i], N_[i])+np.outer(8*(1-v*v), tg), 4.5, (.3, .3)), BG)
        for i in range(5, len(P)-3, 9): c.add(dot(*P[i], W[i]*.24), ICE)
        c.add(ribbon(P+N_*W[:, None], 4)+ribbon(P-N_*W[:, None], 4), ICE)
def foot(i, sg):
    p = sal[i]; n = normals(sal)[i]*sg
    k = p+n*62+(0, 26); e = k+n*30+(0, -34)
    form(S([p, k, e], 10), lambda s: 14*(1-s)+6, SEA, BG, lines_on=False, halo=7, lw=3.5)
    for d in (-.8, 0, .8):
        a = math.atan2(*(e-k)[::-1])+d; tip = e+np.array(pol(a, 28))
        c.add(ribbon(np.linspace(e, tip, 8), 9, (0, .5)), ICE); c.add(dot(*tip, 6), ICE)
sal_part(~front)
form(stf, sw, ICE, BG, gap=12, line=ICE, halo=12, lw=4, side=1, heavy=.72)
for y, a in ((-640, -.25), (-800, 3.5), (-985, -.55), (-1050, 3.75)):
    leaf(staff_x(y), y, a, 120, 34, SEA)
    c.add(dot(staff_x(y), y, 17), ICE); c.add(circle(staff_x(y), y, 9, 4), BG)
for i in (112, 180): foot(i, 1); foot(i, -1)
sal_part(front)
# head
hp = sal[-1]; hd = sal[-1]-sal[-9]; hd /= np.hypot(*hd); hn = np.array([-hd[1], hd[0]])
H_ = lambda a, b: hp+hd*a+hn*b
head = smooth([H_(-14, 24), H_(26, 40), H_(60, 30), H_(92, 17), H_(114, 0), H_(92, -17), H_(60, -30), H_(26, -40), H_(-14, -24)], 10, True)
c.add(ribbon(np.vstack([head, head[:2]]), 20), BG); c.add(poly(head), SEA); c.add(ribbon(np.vstack([head, head[:2]]), 5), ICE)
for sg in (-1, 1):
    c.add(dot(*H_(40, sg*30), 17), BG); c.add(dot(*H_(40, sg*30), 13), ICE); c.add(ribbon(np.linspace(H_(32, sg*30), H_(50, sg*30), 8), 7, (.3, .3)), BG)
    for k_ in range(5): c.add(ribbon(S([H_(-6+k_*9, sg*6), H_(2+k_*11, sg*(20-k_*2)), H_(-4+k_*12, sg*(33-k_*3))], 6), 4.5, (.2, .7)), BG)
    c.add(dot(*H_(98, sg*7), 4), BG)
    
c.add(ribbon(S([H_(98, 0), H_(128, 4), H_(148, -16)], 10), 7, (0, .5))+ribbon(S([H_(126, 4), H_(146, 16)], 10), 6, (0, .5)), LIL)
# ferrules and finial
def band(y, w):
    for dy, t in ((-17, 7), (0, 17), (17, 7)):
        x = np.linspace(-w, w, 20); c.add(ribbon(np.c_[x+staff_x(y), y+dy+7*(1-(x/w)**2)], t+5), BG); c.add(ribbon(np.c_[x+staff_x(y), y+dy+7*(1-(x/w)**2)], t), VIO if t > 9 else ICE)
band(-520, 46); band(-1112, 50)
fx = staff_x(-1125)
for sg in (-1, 1): leaf(fx+sg*14, -1122, -math.pi/2+sg*1.05, 108, 26, SEA)
form(S([(fx, -1125), (fx-24, -1178), (fx+2, -1228), (fx+10, -1270)], 16), flame_w(38), ICE, VIO, gap=10, line=ICE, halo=9)

# ---------------------------------------------------------------- AIR: cloud banks, wind scrolls, sword
def wind(x, y, a, L, turn, w, fill=SEA, ink=BG):
    P = curl(x, y, a, L, turn, 90, .12)
    form(P, lambda s: w*np.sin(np.pi*np.clip(s*.9+.04, 0, 1))**.7*(1-.55*s)+2, fill, ink, gap=11, halo=10, lw=3.5, side=np.sign(turn), heavy=.7)
def cloud(puffs):
    F = np.full((N, N), 1e3); H = np.zeros((N, N))
    for x, y, r in puffs:
        d = np.hypot(GX-x, GY-y); F = np.minimum(F, d-r)
        H = np.maximum(H, np.sqrt(np.clip(1-(d/r)**2, 0, 1))*r*.7)
    c.add(contour(F-13, fill=True, mn=8), BG); c.add(contour(F, fill=True, mn=8), ICE)
    sh = shade(H, 1., -.45, -.8, .5)
    t = np.where(F < -5, np.clip(.92-1.05*sh, 0, .8), 0)
    own = np.full((N, N), -1); best = np.zeros((N, N))
    for i, (x, y, r) in enumerate(puffs):
        h = np.sqrt(np.clip(1-((GX-x)**2+(GY-y)**2)/r**2, 0, 1))*r; m = h > best; own[m] = i; best[m] = h[m]
    low = max(y+r*.55 for x, y, r in puffs); mid_y = np.mean([y for x, y, r in puffs])
    t2 = np.where(F < -6, np.clip(t*.55+.75*ss(mid_y-5, low+25, GY), 0, .82), 0)
    c.add(engrave(lines(0, 11.5, best, .28), t2, 11.5, lo=.09), MID)
    # curled scrolls inside each billow
    for x, y, r in puffs:
        a = np.linspace(0, 1, 70); th = math.pi*.95+a*math.pi*2.5; rr = r*.74*(1-.8*a)
        Q = np.c_[x+rr*np.cos(th), y-r*.04+rr*np.sin(th)]
        c.add(ribbon(Q, 11, (.3, .15)), ICE); c.add(ribbon(Q, 5.5, (.3, .15)), DEEP)
    c.add(contour(F, w=6, mn=12), SEA)
def gust(x, y, a, L, turn, w, col=ICE):
    P = curl(x, y, a, L, turn, 80, .1); c.add(ribbon(P, w+12, (.3, .1)), BG); c.add(ribbon(P, w, (.55, .12)), col)
wind(470, -470, -.85, 640, 4.9, 34)
wind(520, -420, -.25, 470, -4.6, 24, ICE, MID)
wind(470, 470, .85, 620, -4.9, 34)
wind(520, 420, .2, 470, 4.6, 24, ICE, MID)
wind(820, -40, -.45, 520, -4.4, 30)
wind(840, 60, .5, 480, 4.4, 22, ICE, MID)
for g in ((500, -400, -.1, 400, -4.9, 13), (520, 385, .15, 400, 4.9, 13), (760, 390, .7, 300, -4.6, 11),
          (760, -90, -.25, 350, 4.8, 10), (790, 130, .25, 330, -4.8, 10), (420, -590, -.55, 300, 4.4, 12), (420, 590, .55, 300, -4.4, 12)):
    gust(*g)
cloud([(560, -300, 78), (660, -345, 98), (772, -300, 74), (862, -270, 56), (480, -262, 52)])
cloud([(540, 262, 58), (630, 300, 92), (745, 268, 74), (850, 300, 82), (948, 268, 52)])
SX = 672
def both(a, col_l, col_r):
    a = np.asarray(a, float); c.add(poly(a), col_r)
# blade
bl = [(SX, -520), (SX+30, -468), (SX+46, -390), (SX+40, 190), (SX-40, 190), (SX-46, -390), (SX-30, -468)]
c.add(poly([(SX, -548), (SX+44, -480), (SX+63, -390), (SX+56, 200), (SX-56, 200), (SX-63, -390), (SX-44, -480)]), BG)
c.add(poly(bl), ICE)
c.add(poly([(SX, -520), (SX+30, -468), (SX+46, -390), (SX+40, 190), (SX, 190)]), SEA)
for x in np.arange(6, 44, 9):
    c.add(ribbon(np.linspace((SX+x, -470+x*1.6), (SX+x*.92, 186), 60), 1.5+x*.11, (.1, .05)), BG)
for x in (-34, -25, -17): c.add(ribbon(np.linspace((SX+x, -430), (SX+x*.9, 180), 60), 3+(-x-17)*.1, (.3, .1)), MID)
c.add(ribbon(np.linspace((SX, -505), (SX, 120), 40), 8, (.05, .5)), BG)
c.add(ribbon(np.vstack([np.linspace(bl[i], bl[(i+1) % 7], 20) for i in range(7)]), 5), ICE)
# violet banner twisting round the blade
t = np.linspace(0, 1, 200); yy = -318+440*t; ph2 = t*2.6*math.pi+.2
bx = SX+108*np.sin(ph2)*(.75+.25*t)
def banner(mask):
    e = np.flatnonzero(np.diff(np.r_[0, mask.astype(int), 0]))
    for a, b in zip(e[::2], e[1::2]):
        a, b = max(a-2, 0), min(b+2, 200)
        P = np.c_[bx[a:b], yy[a:b]]; W = 8+17*np.abs(np.cos(ph2[a:b]))**.6
        N_ = np.array([0., 1.])
        A, B = P-N_*W[:, None], P+N_*W[:, None]
        c.add(poly(np.vstack([A-N_*7, (B+N_*7)[::-1]])), BG); c.add(poly(np.vstack([A, B[::-1]])), VIO)
        for u_, w in ((.2, 3), (.45, 5), (.7, 7)): c.add(ribbon(P+N_*(W*u_)[:, None], w, (.2, .2)), PLUM)
        c.add(ribbon(A, 4)+ribbon(B, 4), LIL)
banner(np.cos(ph2) > -.05)
for end, a0, tn in ((0, -2.4, 2.6), (-1, 1.9, -2.4)):
    P = curl(bx[end], yy[end], a0, 150, tn, 60)
    form(P, lambda s: 20*(1-s)**.5+2, VIO, PLUM, gap=9, line=LIL, halo=7, lw=3.5)
# guard, grip, pommel
def solid(cx, prof, base=ICE, ink=BG, gap=11, halo=11):
    y = np.array([p[0] for p in prof], float); r = np.array([p[1] for p in prof], float)
    yy_ = np.linspace(y[0], y[-1], 160); rr = np.interp(yy_, y, r)
    out = np.vstack([np.c_[cx+rr, yy_], np.c_[cx-rr, yy_][::-1]])
    if halo: c.add(ribbon(np.vstack([out, out[:3]]), halo*2, jit=0), BG)
    c.add(poly(out), base)
    n = max(5, int(2*r.max()/gap))
    for th in np.linspace(-1.42, 1.42, n):
        tone = .08+.9*max(0, math.sin(th))**1.3+(.3 if th < -1.15 else 0)
        c.add(ribbon(np.c_[cx+rr*math.sin(th), yy_], np.minimum(gap*.78*tone, rr*.3+.5), (.04, .04), jit=.04), ink)
    c.add(ribbon(np.vstack([out, out[:3]]), 4.5), base)
solid(SX, [(230, 22), (260, 28), (380, 20), (398, 24)], SEA, BG, 8)
for y in range(258, 390, 22): c.add(ribbon(np.linspace((SX-27, y+12), (SX+27, y-6), 14), 8), ICE)
for sg in (-1, 1):
    P = S([(SX, 214), (SX+sg*70, 224), (SX+sg*132, 208), (SX+sg*166, 166), (SX+sg*140, 138), (SX+sg*116, 156), (SX+sg*128, 176)], 16)
    form(P, lambda s: 27*(1-s)**.55+5, ICE, BG, gap=9, line=ICE, halo=9, side=-sg, heavy=.6)
solid(SX, [(184, 8), (192, 40), (222, 52), (246, 30), (252, 8)])
c.add(dot(SX, 217, 27), BG); c.add(dot(SX, 217, 19), VIO); c.add(dot(SX-6, 211, 6), ICE)
c.add(dot(SX, 436, 58), BG); c.add(dot(SX, 436, 46), ICE); c.add(circle(SX, 436, 33, 5), BG); c.add(dot(SX, 436, 22), VIO); c.add(star(SX, 436, 18, 4, .3), ICE)
def swallow(x, y, a, s, fl=1):
    P = lambda pts: rot(np.array(pts, float), a, s, x, y, 1)*1
    def q(pts): return smooth(rot([(p[0], p[1]*fl) for p in pts], a, s, x, y), 8, True)
    for wing in ([(14, -10), (-6, -62), (-42, -104), (-104, -132), (-62, -88), (-40, -46), (-26, -8)],
                 [(14, 10), (-6, 62), (-42, 104), (-104, 132), (-62, 88), (-40, 46), (-26, 8)],
                 [(62, -6), (40, -18), (0, -17), (-44, -8), (-112, -38), (-70, 0), (-112, 38), (-44, 8), (0, 17), (40, 18), (62, 6)]):
        o = q(wing); o = np.vstack([o, o[:2]])
        c.add(ribbon(o, 16*s), BG); c.add(poly(o), ICE); c.add(ribbon(o, 3.5), SEA)
    for sg in (-1, 1):
        for k in range(4):
            c.add(ribbon(q([(2-11*k, sg*(18+9*k)), (-22-14*k, sg*(46+15*k)), (-56-13*k, sg*(70+17*k))])[:16], 6*s, (.2, .6)), BG)
    c.add(dot(*rot([(42, -7*fl)], a, s, x, y)[0], 5*s), BG)
    c.add(ribbon(rot([(30, 0), (-60, 0)], a, s, x, y), 5*s, (0, .5)), MID)
swallow(505, -468, -.75, .68); swallow(830, -130, -1.1, .62); swallow(512, 478, .5, .66, -1)

# ---------------------------------------------------------------- WATER: breaking waves and the overflowing cup
def wave(x, y, s, d, w=58, fill=SEA, ink=BG):
    """d = direction the crest breaks"""
    P = S([(x-d*s*1.15, y+s*.55), (x-d*s*.55, y+s*.12), (x-d*s*.18, y-s*.45), (x+d*s*.3, y-s*.55), (x+d*s*.56, y-s*.24), (x+d*s*.42, y+.04*s), (x+d*s*.2, y-.06*s), (x+d*s*.26, y-.2*s)], 20)
    W = lambda t: w*np.interp(t, [0, .2, .45, .75, 1], [.25, .85, 1, .5, .08])+2
    form(P, W, fill, ink, gap=12, line=ICE, halo=11, lw=4, side=-d, heavy=.85)
    Q = resample(P); s_ = np.linspace(0, 1, len(Q)); N_ = normals(Q)
    O = Q+N_*(W(s_))[:, None]*(1 if (N_[len(Q)*2//5][1] < 0) else -1)
    for j, i in enumerate(np.linspace(.3, .82, 9)):
        k = int(i*(len(Q)-1)); p = O[k]; tg = O[min(k+3, len(O)-1)]-O[max(k-3, 0)]; a = math.atan2(tg[1], tg[0])
        cl = curl(p[0], p[1], a-d*.75, w*(.62 if j % 2 else .9), d*3.6, 20)
        c.add(ribbon(cl, 17, (0, .75)), ICE); c.add(dot(*cl[-1], 6), ICE)
        o = p+np.array(pol(a-d*1.5, w*(.55+.25*(j % 3)))); c.add(dot(*o, 7-(j % 3)*1.6), ICE)
# back swell
for x, y, s, d in ((-500, 640, 165, -1), (500, 640, 165, 1), (-250, 775, 150, -1), (250, 775, 150, 1)):
    wave(x, y, s, d, 46, MID, BG)
wave(-600, 560, 112, -1, 34, SEA, BG); wave(610, 560, 112, 1, 34, SEA, BG)
wave(-150, 625, 100, -1, 30, SEA, BG); wave(150, 625, 100, 1, 30, SEA, BG)
# water spilling from the cup
CY = 0
for sg in (-1, 1):
    for dx, ex, ey, w in ((150, 300, 1010, 20), (120, 215, 1070, 14)):
        P = S([(sg*(dx-20), 712), (sg*(dx+55), 690), (sg*(dx+95), 760), (sg*(ex-15), 900), (sg*ex, ey)], 18)
        form(P, lambda t: w*(.45+.8*t), ICE, SEA, gap=8, line=SEA, halo=8, lw=3, side=sg, heavy=.55)
for x, y, s, d in ((-440, 885, 175, 1), (440, 885, 175, -1)):
    wave(x, y, s, d, 62)
# the chalice
solid(0, [(905, 34), (940, 22), (975, 42), (1000, 46), (1022, 24), (1060, 30), (1090, 92), (1112, 150), (1136, 158), (1150, 150)], gap=12)
solid(0, [(700, 190), (735, 188), (790, 170), (838, 136), (878, 88), (905, 36), (912, 30)], gap=12.5)
def hoop(y, rx, ry, w, col, a0=0, a1=math.pi):
    a = np.linspace(a0, a1, 70); P = np.c_[rx*np.cos(a), y+ry*np.sin(a)]
    c.add(ribbon(P, w+10), BG); c.add(ribbon(P, w), col)
    return P
hoop(724, 190, 24, 12, ICE); hoop(772, 176, 26, 6, ICE)
P = hoop(748, 185, 25, 30, VIO)
for i in range(5, 66, 6): c.add(dot(*P[i], 9), ICE); c.add(dot(*P[i], 4), BG)
hoop(988, 45, 9, 14, VIO); hoop(1122, 154, 17, 13, VIO)
for i in range(-4, 5): c.add(dot(i*31, 1122+17*math.sqrt(max(0, 1-(i*31/154)**2)), 5), ICE)
c.add(dot(0, 830, 56), BG); c.add(dot(0, 830, 47), ICE); c.add(dot(0, 830, 36), BG)
moon_ = np.vstack([np.c_[27*np.cos(np.linspace(.5*math.pi, 1.5*math.pi, 20)), 830+27*np.sin(np.linspace(.5*math.pi, 1.5*math.pi, 20))], np.c_[-10*np.sin(np.linspace(0, math.pi, 20)), 803+54*np.linspace(0, 1, 20)]])
c.add(poly(np.vstack([moon_])), VIO); c.add(star(12, 830, 17, 4, .28), ICE)
# mouth of the cup, brimming
e = np.linspace(0, 2*math.pi, 90); rim = np.c_[196*np.cos(e), 700+40*np.sin(e)]
c.add(poly(rim), ICE); inner = np.c_[176*np.cos(e), 700+28*np.sin(e)]; c.add(poly(inner), MID)
for r in (.2, .4, .6, .8): c.add(ribbon(np.c_[176*r*np.cos(e), 700+28*r*np.sin(e)], 5), ICE)
c.add(ribbon(rim, 6)+ribbon(inner, 5), BG)
# rising jet and drops
for sg in (-1, 1):
    form(curl(sg*8, 700, -math.pi/2+sg*.12, 175, sg*3.5, 50), lambda t: 17*(1-t)**.7+2, ICE, SEA, gap=8, line=SEA, halo=8, lw=3)
def drop(x, y, r):
    a = np.linspace(-math.pi*.12, math.pi*1.12, 24)
    o = np.vstack([np.c_[x+r*np.cos(a), y+r*np.sin(a)], [(x, y-r*2.5)]]); c.add(poly(o), ICE); c.add(ribbon(np.vstack([o, o[:2]]), 3.5), SEA)
drop(0, 578, 15); drop(-92, 622, 9); drop(92, 622, 9)
# front breakers close the bottom
for x, y, s, d in ((-225, 1135, 130, -1), (225, 1135, 130, 1)):
    wave(x, y, s, d, 50)

# fish leaping
def fish(sg):
    P = S([(sg*262, 960), (sg*318, 868), (sg*340, 780), (sg*312, 708), (sg*262, 668)], 20)
    P = resample(P); W = lambda t: np.interp(t, [0, .08, .28, .6, .85, 1], [5, 10, 30, 56, 38, 4])
    # tail
    base = P[0]
    for a in (math.pi/2+sg*.15, math.pi/2+sg*1.35):
        form(S([base, base+np.array(pol(a, 55))+(sg*8, 0), base+np.array(pol(a-sg*.35, 105))], 14), leaf_w(22), VIO, PLUM, gap=8, line=LIL, halo=9, lw=3)
    Q = P[::-1]
    for frac, off, a in ((.42, 1, 0), (.55, -1, 0)):
        k = int(len(P)*frac); n = normals(P)[k]*off*sg; p = P[k]+n*36
        form(S([p, p+n*42+(0, 22), p+n*58+(0, 72)], 12), leaf_w(19), VIO, PLUM, gap=8, line=LIL, halo=8, lw=3)
    s = np.linspace(0, 1, len(P)); N_ = normals(P); ww = W(s)
    o = np.vstack([P+N_*ww[:, None], (P-N_*ww[:, None])[::-1]])
    c.add(ribbon(np.vstack([o, o[:3]]), 22), BG); c.add(poly(o), ICE)
    for row, i in enumerate(range(8, int(len(P)*.72), 3)):
        for u_ in np.arange(-.75, .8, .38)+(.19 if row % 2 else 0):
            if abs(u_) > .85: continue
            tg = np.array([N_[i][1], -N_[i][0]]); v = np.linspace(-1, 1, 10); r = ww[i]*.2
            Qs = P[i]+N_[i]*ww[i]*u_+np.outer(v*r, N_[i])-np.outer(r*(1-v*v), tg)
            c.add(ribbon(Qs, 4.5, (.3, .3)), SEA if u_*sg > 0 else BG)
    k = int(len(P)*.76); c.add(ribbon(P[k]+np.outer(np.linspace(-1, 1, 20)*ww[k]*.9, N_[k])-np.outer(14*(1-np.linspace(-1, 1, 20)**2), [N_[k][1], -N_[k][0]]), 7, (.2, .2)), BG)
    k = int(len(P)*.86); ey = P[k]-N_[k]*sg*8
    c.add(dot(*ey, 17), BG); c.add(circle(*ey, 11, 5), ICE)
    c.add(ribbon(np.vstack([o, o[:3]]), 4.5), SEA)
for sg in (-1, 1): fish(sg)

# ---------------------------------------------------------------- EARTH: roots, boughs and the pentacle
def root(pts, w, fill=SEA):
    P = S(pts, 18); form(P, root_w(w), fill, BG, gap=11, line=ICE, halo=11, lw=3.5, heavy=.85)
PX = -650
def twig(x, y, a, L, turn, w=7): 
    P = curl(x, y, a, L, turn, 40); c.add(ribbon(P, w+10, (0, .6)), BG); c.add(ribbon(P, w, (0, .7)), ICE)
# lower roots flowing down into the sea
root([(PX, 160), (-720, 300), (-650, 420), (-700, 540), (-640, 650), (-560, 690)], 50)
root([(PX-60, 150), (-850, 250), (-880, 370), (-1000, 420), (-1080, 390)], 40)
root([(PX+40, 170), (-540, 290), (-560, 390), (-460, 470), (-430, 580), (-350, 620)], 36)
root([(PX, 190), (-800, 330), (-790, 480), (-860, 560)], 28)
for a in ((-700, 420, 2.6, 130, 3.8), (-640, 650, 1.2, 120, -3.8), (-540, 350, -.2, 100, 3.8), (-850, 300, 3.4, 110, -3.8), (-700, 540, 2.3, 100, -3.6), (-460, 470, .2, 90, -3.6)):
    twig(*a)
# boughs rising into the fire
root([(PX, -150), (-740, -270), (-650, -390), (-690, -500), (-590, -610), (-500, -620)], 44)
root([(PX-60, -130), (-850, -240), (-870, -380), (-990, -400), (-1050, -340)], 34)
root([(PX+50, -160), (-520, -260), (-540, -370), (-460, -450), (-470, -540)], 24)
for x, y, a, L in ((-752, -285, 3.5, 112), (-700, -330, -.25, 100), (-672, -470, 3.55, 122), (-620, -585, -2.2, 112), (-500, -620, -.55, 108), (-520, -615, .65, 90),
                   (-870, -330, -2.4, 108), (-965, -405, -1.75, 105), (-1035, -365, 2.4, 95), (-545, -300, .5, 92), (-515, -415, -.3, 90), (-470, -540, -1.4, 92), (-800, -255, 1.9, 82)):
    leaf(x, y, a, L, L*.29, SEA if int(x) % 2 else ICE, BG)
for x, y in ((-590, -395), (-615, -368), (-575, -350), (-880, -445), (-845, -430), (-560, -680), (-440, -500)):
    c.add(dot(x, y, 28), BG); c.add(dot(x, y, 20), VIO); c.add(dot(x-6, y-6, 6), LIL)
# mushrooms on the roots
def shroom(x, y, s, tilt):
    R_ = lambda pts: rot(pts, tilt, 1, x, y)
    st = R_([(-s*.2, 0), (s*.2, 0), (s*.28, s*.9), (-s*.3, s*.9)]); c.add(ribbon(np.vstack([st, st[:2]]), 16), BG); c.add(poly(st), ICE)
    for k in (-.1, .05, .16): c.add(ribbon(R_([(s*k, s*.1), (s*(k+.05), s*.8)]), 4), MID)
    a = np.linspace(math.pi, 2*math.pi, 30); cap = R_(np.vstack([np.c_[s*np.cos(a), s*.72*np.sin(a)], [(s*.5, s*.13), (0, s*.18), (-s*.5, s*.13)]]))
    c.add(ribbon(np.vstack([cap, cap[:2]]), 16), BG); c.add(poly(cap), VIO)
    for q in (.82, .62): c.add(ribbon(R_(np.c_[s*q*np.cos(a[14:]), s*.72*q*np.sin(a[14:])]), s*.07, (.3, .3)), PLUM)
    for dx, dy, q in ((-.45, -.25, .12), (-.05, -.48, .11), (.35, -.28, .08)): c.add(dot(*R_([(dx*s, dy*s)])[0], q*s), ICE)
    c.add(ribbon(np.vstack([cap, cap[:2]]), 4), LIL)
shroom(-525, 650, 55, -.15); shroom(-590, 612, 36, -.5); shroom(-820, 225, 44, -.3)
# the coin
R = 188
c.add(dot(PX, 0, R+20), BG); c.add(dot(PX, 0, R), ICE)
for i in range(72):
    a = i*math.pi/36; c.add(ribbon(np.linspace((PX+(R-28)*math.cos(a), (R-28)*math.sin(a)), (PX+(R-8)*math.cos(a+.035), (R-8)*math.sin(a+.035)), 6), 6.5, jit=0), BG)
c.add(circle(PX, 0, R-3, 7)+circle(PX, 0, R-33, 6), BG)
c.add(dot(PX, 0, R-40), SEA)
c.add(circle(PX, 0, R-42, 5), BG)
qx, qy = GX-PX, GY; qr = np.hypot(qx, qy)
tone = np.where(qr < R-45, np.clip(.16+.5*ss(-80, 160, (qx+qy)*.7)+.12*np.sin(TH*0+np.arctan2(qy, qx)*40)*ss(40, 140, qr), 0, .85), 0)
c.add(engrave(rings(PX, 0, 8, R-45, 10), tone, 10, lo=.05), BG)
c.add(circle(PX, 0, R-52, 4), ICE)
V = [np.array((PX+(R-54)*math.cos(-math.pi/2+i*2*math.pi/5), (R-54)*math.sin(-math.pi/2+i*2*math.pi/5))) for i in range(5)]
order = [0, 2, 4, 1, 3, 0]
for i in range(5):
    P = np.linspace(V[order[i]], V[order[i+1]], 40)
    c.add(ribbon(P, 30, jit=0), BG); c.add(ribbon(P, 20, jit=0), ICE); c.add(ribbon(P, 3.5, (.05, .05)), MID)
for p in V: c.add(dot(*p, 18), BG); c.add(dot(*p, 13), VIO)
c.add(dot(PX, 0, 37), BG); c.add(dot(PX, 0, 30), ICE); c.add(dot(PX, 0, 20), VIO); c.add(star(PX, 0, 19, 8, .34), ICE)
# vine gripping the coin
for a0, a1, ph_ in ((1.75, 3.9, 0), (1.45, -.55, 1.5)):
    a = np.linspace(a0, a1, 90); rr = R+6+20*np.sin(np.linspace(0, 4*math.pi, 90)+ph_)
    P = np.c_[PX+rr*np.cos(a), rr*np.sin(a)]
    form(P, lambda t: 17*(1-t)+4, SEA, BG, gap=8, line=ICE, halo=7, lw=3)
    for i in (26, 50, 74, 88):
        sg = 1 if a1 > a0 else -1; leaf(*P[i], a[i]+sg*.75, 66, 20, SEA)

# ---------------------------------------------------------------- the ring round the reading space
c.add(circle(0, 0, 455, 2.5)+circle(0, 0, 472, 7)+circle(0, 0, 512, 3), SEA)
c.add([dot(*pol(i*math.pi/36, 492), 7.5 if i % 6 == 0 else 3.8) for i in range(72)], ICE)
# alchemical signs: on the diagonals, where one element hands over to the next, and at the four points
def sign(x, y, kind, r):
    up, bar = dict(fire=(True, False), water=(False, False), air=(True, True), earth=(False, True))[kind]
    c.add(dot(x, y, r+14), BG); c.add(circle(x, y, r, 6), ICE); c.add(circle(x, y, r-13, 2.5), SEA)
    d = -1 if up else 1
    T = [np.array((x, y+d*r*.58)), np.array((x+r*.54, y-d*r*.36)), np.array((x-r*.54, y-d*r*.36))]
    c.add([ribbon(np.linspace(T[i], T[(i+1) % 3], 16), r*.11, jit=0) for i in range(3)], LIL)
    if bar: c.add(ribbon(np.linspace((x-r*.55, y+d*r*.1), (x+r*.55, y+d*r*.1), 16), r*.1), LIL)
sign(0, -1335+32, 'fire', 46) if False else None
for x, y, k in ((-428, -428, 'earth'), (428, -428, 'fire'), (428, 428, 'air'), (-428, 428, 'water')):
    pass
for a, k in ((-math.pi/4, 'fire'), (math.pi/4, 'air'), (3*math.pi/4, 'water'), (-3*math.pi/4, 'earth')):
    sign(*pol(a, 540), k, 54)
for x, y, k in ((1185, 0, 'air'), (-1185, 0, 'earth')):
    sign(x, y, k, 76)
for x, y in ((-175, 520), (175, 520), (890, -420), (880, 450), (-930, 170), (-940, -130)):
    spark(x, y, 22)

# ---------------------------------------------------------------- border: cord, the four signs, stars
c.add(''.join(ribbon(edge(k, np.linspace(-1024, 1024, 60), 62), 124, jit=0) for k in range(4)), BG)
c.add(frame(22, 9)+frame(40, 2.5), ICE)
c.add(frame(128, 7)+frame(148, 2.5), SEA)
for k in range(4):
    s = np.linspace(-940, 940, 340)
    for sg, col in ((1, SEA), (-1, VIO)):
        c.add(ribbon(edge(k, s, 84+sg*19*np.sin(s*math.pi/94)), 6, jit=.05), col)
    for i, x in enumerate(np.arange(-940, 941, 188)):
        p = edge(k, x, 84)[0]; knd = ('fire', 'air', 'water', 'earth')[i % 4]
        c.add(dot(*p, 33), BG); c.add(circle(*p, 29, 4), ICE)
        up, bar = dict(fire=(1, 0), water=(0, 0), air=(1, 1), earth=(0, 1))[knd]; d = -1 if up else 1
        T = [(x, 84+d*17), (x+17, 84-d*12), (x-17, 84-d*12)]   # s, inset
        inset = lambda s_, v: edge(k, s_, 84+v)[0]
        pts = [inset(x, d*17), inset(x+17, -d*11), inset(x-17, -d*11)]
        c.add([ribbon(np.linspace(pts[j], pts[(j+1) % 3], 10), 5.5, jit=0) for j in range(3)], LIL)
        if bar: c.add(ribbon(np.linspace(inset(x-18, d*3), inset(x+18, d*3), 10), 5, jit=0), LIL)
    for x in np.arange(-846, 847, 188):
        c.add(star(*edge(k, x, 84)[0], 14, 4, .28), ICE)
    c.add(dot(*edge(k, -978, 84)[0], 22)+dot(*edge(k, 978, 84)[0], 22), ICE)
    c.add(dot(*edge(k, -978, 84)[0], 9)+dot(*edge(k, 978, 84)[0], 9), BG)
c.save(200)

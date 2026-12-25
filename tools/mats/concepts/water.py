# Still Water: moonlit pond. A grey heron waits, two koi circle the moon's reflection, lotus and reeds. All original linework.
from lib import *
import os, math, random
os.makedirs('/tmp/br/mats2/w', exist_ok=True)

BG = '#101f3a'      # 60: night ink
SEA = '#3f8591'     # 30: moonlit teal
LIL = '#b6a1ea'     # 10: lotus lilac
ICE = '#e3f1ec'     # tint of the teal: paper light
DEEP = '#1d3f58'    # shades between ground and teal
MID = '#2a5d70'

c = Cloth('water', BG)
rn = random.Random(11)
MX, MY, MR = 0, -880, 208
HOR = -430
RX, RY = 0, 805
inside = dia(140)

def V(*p): return np.array(p, float)
def shape(P, fill, edge_=None, w=6, halo=0, halo_c=BG):
    d = poly(P)
    if halo: c.l.append('<path fill="%s" stroke="%s" stroke-width="%d" stroke-linejoin="round" d="%s"/>' % (halo_c, halo_c, halo*20, d))
    c.add(d, fill)
    if edge_: c.add(ribbon(np.vstack([P, P[:2]]), w, jit=.05), edge_)
def resample(P, n):
    L = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; t = np.linspace(0, L[-1], n)
    return np.c_[np.interp(t, L, P[:, 0]), np.interp(t, L, P[:, 1])]
def normals(P):
    T = np.gradient(P, axis=0); T /= np.hypot(*T.T)[:, None] + 1e-9
    return T, np.c_[-T[:, 1], T[:, 0]]
def E(cx, cy, rx, ry, a0=0, a1=2*math.pi, n=60, turn=0):
    a = np.linspace(a0, a1, n); p = np.c_[rx*np.cos(a), ry*np.sin(a)]
    k, s = math.cos(turn), math.sin(turn)
    return np.c_[p[:, 0]*k - p[:, 1]*s + cx, p[:, 0]*s + p[:, 1]*k + cy]

# ---------------- sky: the moon's halo cut in rings ----------------
qm = np.hypot(GX-MX, GY-MY)
sky = inside & (GY < HOR)
n1 = noise(260, 4, 3); n2 = noise(120, 9, 2)
tone = np.where(sky, .08 + .66*np.exp(-np.maximum(qm-MR, 0)/230) + .07*np.sin(qm/34), 0)
tone = tone*(qm > MR+34)
c.add(engrave(rings(MX, MY, MR+36, 1050, 15, 9*n1, step=13), tone, 15, lo=.07), SEA)
# fine rays
ang = np.arctan2(GY-MY, GX-MX)
rt = np.where(sky & (qm > MR+60) & (qm < 500), .34*(1-ss(MR+60, 500, qm)), 0)
c.add(engrave(spokes(MX, MY, MR+55, 520, 120), rt, 9, lo=.05), ICE)
c.add(circle(MX, MY, MR+14, 3) + circle(MX, MY, MR+28, 7), ICE)
# the moon, modelled with craters
dx, dy = (GX-MX)/MR, (GY-MY)/MR; q = np.hypot(dx, dy); z = np.sqrt(np.clip(1-q*q, 0, 1)); H = z*MR*.45
rs = np.random.RandomState(8)
for i in range(30):
    a, b = rs.uniform(-.8, .8, 2); s = rs.uniform(.05, .17)*(1.2 if i < 6 else .6); e = np.hypot(dx-a, dy-b)/s
    H += MR*s*.9*(np.exp(-((e-1)/.28)**2) - .8*np.exp(-(e/.8)**4))*(q < 1)*.55
c.add(dot(MX, MY, MR), ICE)
mare = ss(.05, .45, noise(120, 31, 3))
lit = shade(H, 1.1, -.55, -.55, .65)
mt = np.where(q < .985, np.clip((1-lit)*1.05 + .28*mare - .08, 0, .88), 0)
c.add(engrave(lines(-.5, 8.4, H, .35, step=9), mt, 8, lo=.09, jit=.02), DEEP)
c.add(circle(MX, MY, MR, 7), DEEP)

# stars
placed = []
for _try in range(6000):
    if len(placed) >= 40: break
    x, y = rn.uniform(-1100, 1100), rn.uniform(-1180, HOR-130)
    if abs(x)+abs(y) > 1215 or math.hypot(x-MX, y-MY) < MR+110 or any(math.hypot(x-a, y-b) < 85 for a, b in placed): continue
    if -760 < x < -180 and y > -640: continue
    placed.append((x, y))
for i, (x, y) in enumerate(placed):
    r = rn.uniform(8, 17) if i % 5 else rn.uniform(22, 30)
    c.add(dot(x, y, r*1.15), BG); c.add(star(x, y, r, 4 if i % 3 else 8, .26), LIL if i % 4 == 0 else ICE)

# long night clouds, the lowest one cutting the moon
def cloud(x, y, L, h, col):
    t = np.linspace(0, 1, 70); X = x-L/2+L*t
    top = y - h*np.sin(math.pi*t)**.7*(.65+.35*np.abs(np.sin(t*math.pi*3.3+x)))
    bot = y + h*.22*np.sin(math.pi*t)
    P = np.vstack([np.c_[X, top], np.c_[X, bot][::-1]])
    shape(P, BG, halo=5)
    for k, f in enumerate((1, .68, .4, .14)):
        c.add(ribbon(np.c_[X, y-(y-top)*f], 7-k, (.25, .25)), col)
    c.add(ribbon(np.c_[X, bot], 4, (.2, .2)), col)
cloud(150, -745, 520, 46, ICE)
cloud(-330, -940, 330, 34, SEA)
cloud(470, -610, 420, 36, SEA)

# ---------------- far shore ----------------
X = np.linspace(-1200, 1200, 400)
def ridge(base, amp, seed, col, line, gap):
    r = np.random.RandomState(seed); Y = base - amp*np.abs(np.interp(X, np.linspace(-1150, 1150, 15), r.uniform(.15, 1, 15))) - 6*np.interp(X, np.linspace(-1150, 1150, 90), r.rand(90))
    Y *= 1
    Y = base + (Y-base)*(.35 + .65*ss(80, 430, np.abs(X)))
    keep = np.abs(X) + np.abs(Y) < 1330
    x_, y_ = X[keep], Y[keep]
    P = np.vstack([np.c_[x_, y_], [[x_[-1], HOR+4], [x_[0], HOR+4]]])
    shape(P, col)
    c.add(ribbon(np.c_[x_, y_], 6), line)
    for k in range(1, 9):
        yy = y_ + k*gap
        m = yy < HOR - 4
        e = np.flatnonzero(np.diff(np.r_[0, m.astype(int), 0]))
        for a, b in zip(e[::2], e[1::2]):
            if b-a > 6: c.add(ribbon(np.c_[x_[a:b], yy[a:b]], max(1.6, 5-k*.5), (.3, .3)), line)
ridge(HOR, 165, 5, MID, SEA, 19)
ridge(HOR, 88, 9, DEEP, SEA, 15)
def pine(x, h):
    y = HOR + 2
    for i in range(7):
        f = i/7; yy = y - h*f*.86; w = h*.27*(1-f*.85)
        P = [(x-w, yy+4), (x-w*.3, yy-h*.09), (x, yy-h*.23), (x+w*.3, yy-h*.09), (x+w, yy+4), (x, yy-h*.05)]
        c.add(poly(P), BG)
        c.add(ribbon(smooth([P[0], P[1], P[2]], 6), 4, (.5, 0)), SEA)
for x, h in ((-430, 70), (-385, 105), (-340, 62), (250, 74), (296, 118), (345, 84), (395, 55), (770, 92), (820, 60), (-900, 80)):
    pine(x, h)

# ---------------- water ----------------
water = inside & (GY > HOR)
calm = ss(330, 800, RR)
w1 = noise(330, 14, 3)
swell = .5+.5*np.sin(GY/33 + 5*w1 + GX/520)
tone = np.where(water, .09 + calm*(.20 + .50*swell**1.6), 0)
wl = []
for y0 in np.arange(HOR+10, 1330, 14.5):
    x = np.arange(-1300, 1300, 19.)
    yy = y0 + 7*np.sin(x/95 + y0*.11) + 14*samp(w1, x, np.full_like(x, y0))
    wl.append(np.c_[x, np.maximum(yy, HOR+6)])
c.add(engrave(wl, tone, 14.5, lo=.05), SEA)
c.add(ribbon(np.c_[np.linspace(-830, 830, 100), np.full(100, HOR+1)], 5, (.3, .3)), ICE)
# faint rings widening under the middle of the cloth
for i, r in enumerate((150, 245, 355)):
    for a0, a1 in ((.25, 1.35), (1.8, 2.9), (3.5, 4.3), (5.1, 5.95)):
        c.add(ribbon(E(0, 90, r, r*.34, a0 + i*.3, a1 + i*.3, 36), 5.5, (.4, .4)), MID)
# the moon path: broken glints falling toward the reflection
for i, y in enumerate(np.arange(HOR+28, 620, 30)):
    u = (y-HOR)/1050
    faint = abs(y) < 390
    for k in range(1 if faint else 3):
        L = rn.uniform(30, 120)*(.5 if faint else 1); x = rn.uniform(-1, 1)*(60+150*u)
        c.add(ribbon(np.c_[np.linspace(x-L/2, x+L/2, 16), np.full(16, y+rn.uniform(-8, 8))], 4 if faint else 8, (.45, .45)), SEA if faint else ICE)

def ripples(x, y, r0, n, step, col, flat=.3, w=6):
    for i in range(n):
        r = r0 + i*step*(1+i*.12)
        for a0, a1 in ((-.15, math.pi+.15), (math.pi+.45, 2*math.pi-.45)):
            P = E(x, y, r, r*flat, a0, a1, 70)
            P = P[np.abs(P[:, 0]) + np.abs(P[:, 1]) < 1240]
            if len(P) > 10:
                c.add(ribbon(P, w*(1-i/(n+1)), (.3, .3)), col)

# ---------------- reflection of the moon ----------------
c.add(poly(E(RX, RY, 335, 310, n=90)), BG)
for r, w in ((300, 3), (328, 6), (356, 2)):
    for a0 in (0, math.pi):
        P = E(RX, RY, r, r*.91, a0+.12, a0+math.pi-.12, 80)
        P = P[np.abs(P[:, 0]) + np.abs(P[:, 1]) < 1240]
        c.add(ribbon(P, w, (.25, .25)), SEA)
R = 190
for i, y in enumerate(np.arange(-R+8, R, 19.)):
    half = math.sqrt(max(R*R-y*y, 0)); off = 15*math.sin(i*1.7)
    t = np.linspace(-half+off, half+off, 40)
    c.add(ribbon(np.c_[RX+t, RY+y+3*np.sin(t/34+i)], 13.5 - 5*abs(y)/R, (.12, .12)), ICE if i % 4 != 2 else SEA)
for y, L in ((-225, 130), (222, 150), (250, 80)):
    c.add(ribbon(np.c_[np.linspace(-L/2, L/2, 20), np.full(20, RY+y)], 7, (.4, .4)), ICE)

# ---------------- reeds and cattails ----------------
def blade(x0, y0, x1, y1, bend, w, col):
    t = np.linspace(0, 1, 44)[:, None]
    p0, p2 = V(x0, y0), V(x1, y1); p1 = V(x0 + bend*.1, y0 + (y1-y0)*.65)
    P = (1-t)**2*p0 + 2*(1-t)*t*p1 + t**2*p2
    T, N_ = normals(P); W = w/2*np.clip((1-t[:, 0])*1.5, 0, 1)**.7
    S = np.vstack([P+N_*W[:, None], (P-N_*W[:, None])[::-1]])
    shape(S, col, halo=4)
    c.add(ribbon(P[2:36], w*.16, (.1, .6)), BG)
def cattail(x0, y0, x1, y1, col):
    t = np.linspace(0, 1, 50)
    P = np.c_[x0+(x1-x0)*t**1.6, y0+(y1-y0)*t]
    c.add(ribbon(P, 17), BG); c.add(ribbon(P, 9), col)
    a, b = resample(P, 100)[68], resample(P, 100)[88]
    d = (b-a)/np.hypot(*(b-a)); n = V(-d[1], d[0]); mid = (a+b)/2; L = np.hypot(*(b-a))/2
    ang_ = math.atan2(d[1], d[0])
    spine = np.array([a + (b-a)*s for s in np.linspace(0, 1, 30)])
    ws = 25*np.clip(np.sin(np.linspace(.12, math.pi-.12, 30))*3, 0, 1)
    S = np.vstack([spine+n*ws[:, None], (spine-n*ws[:, None])[::-1]])
    shape(S, col, halo=5)
    for i in range(1, 29):
        for f in (-.6, -.15, .3, .7):
            p = spine[i] + n*ws[i]*(f + (i % 2)*.18)
            c.add(dot(*p, 3.4 if f > 0 else 2.2), BG)
for side in (-1, 1):
    specs = [(1010, 330, 1085, -70, 30), (960, 390, 905, -240, 34), (905, 430, 1010, -30, 26), (860, 455, 790, -130, 30),
             (815, 500, 935, 120, 24), (760, 500, 720, 200, 22), (990, 300, 1140, 60, 22)]
    for i, (x0, y0, x1, y1, w) in enumerate(specs):
        blade(side*x0, y0, side*x1, y1 - (0 if side > 0 else 40), side*(x1*1-x0)*1, w, (SEA, MID, ICE, SEA, MID, SEA, MID)[i])
for x0, y0, x1, y1 in ((880, 430, 850, -370), (930, 370, 995, -215), (-945, 380, -900, -310), (-880, 430, -990, -220), (800, 450, 735, -430)):
    cattail(x0, y0, x1, y1, SEA)

# ---------------- lily pads ----------------
def pad(x, y, r, turn, flat=.42):
    notch = .24
    a = np.linspace(turn+notch, turn+2*math.pi-notch, 90)
    wob = 1 + .025*np.sin(a*9)
    P = np.c_[x+r*wob*np.cos(a), y+r*flat*wob*np.sin(a)]
    S = np.vstack([[x, y], P])
    shape(S + [0, 16], BG, halo=8)
    shape(S + [0, 11], DEEP, ICE, 3)
    shape(S, SEA, halo=0)
    for k in np.linspace(3, 86, 17).astype(int):
        end = V(x, y) + (P[k]-V(x, y))*.9
        c.add(ribbon(np.linspace([x, y], end, 18), 9, (0, .9)), BG)
        mid = V(x, y) + (P[k]-V(x, y))*.55
        for s in (-1, 1):
            tip = V(x, y) + (P[min(max(k+s*4, 0), 89)]-V(x, y))*.86
            c.add(ribbon(np.linspace(mid, tip, 10), 4, (0, .9)), BG)
    for f in (.93,):
        c.add(ribbon((P-[x, y])*f+[x, y], 4, (.1, .1)), BG)
    c.add(ribbon(np.vstack([[x, y], P, [x, y]]), 6), ICE)
    c.add(dot(x, y, r*.045), ICE)
ripples(690, 400, 230, 3, 46, SEA, .34)
pad(820, 215, 130, 2.5)
pad(570, 315, 185, -2.0)
pad(775, 440, 120, -.5)
pad(505, 505, 92, 3.6)
pad(-470, 640, 100, -.4)
pad(-600, 535, 66, 2.2)

# ---------------- lotus ----------------
def petal(base, ang_, L, W, fill, tip, lines_=5, bend=0):
    t = np.linspace(0, 1, 40)
    u = V(math.cos(ang_), math.sin(ang_)); n = V(-u[1], u[0])
    spine = base + np.outer(t*L, u) + np.outer(bend*t*t, n)
    wd = W*np.sin(math.pi*t**.78)**.85*(1-.12*t)
    A = spine + np.outer(wd, n); B = spine - np.outer(wd, n)
    S = np.vstack([A, B[::-1]])
    shape(S, fill, halo=5)
    # coloured tip
    T = np.vstack([A[26:], B[26:][::-1]])
    c.add(poly(T), tip)
    for f in np.linspace(-.8, .8, 9):
        c.add(ribbon(np.linspace(spine[27]+n*wd[27]*f, spine[19+int(4*abs(f))]+n*wd[21]*f, 8), 8, (0, .9)), tip)
    for f in np.linspace(-.72, .72, lines_):
        P = spine + np.outer(wd*f, n)
        c.add(ribbon(P[1:int(34-10*abs(f))], 5.5 if f > 0 else 3.2, (.05, .75)), BG)
    for i in range(4, 24, 3):
        c.add(ribbon(np.linspace(spine[i]+n*wd[i]*.98, spine[i+5]+n*wd[i+5]*.55, 8), 4, (0, .8)), BG)
    c.add(ribbon(np.vstack([S, S[:2]]), 5), BG)
def stem(P, w):
    S = smooth(P, 16)
    c.add(ribbon(S, w+16), BG); c.add(ribbon(S, w), SEA); c.add(ribbon(S + [w*.18, 0], w*.28), BG)
    for p in resample(S, 22)[1:-1:2]: c.add(dot(p[0]-w*.22, p[1], 3), ICE)
def lotus(x, y, s):
    b = V(x, y)
    for a, L in ((-2.86, .92), (-.28, .92), (-2.35, 1.02), (-.79, 1.02), (-1.95, 1.1), (-1.19, 1.1), (-1.57, 1.16)):
        petal(b, a, s*L, s*.23, LIL, ICE, 5)
    for a, L in ((-3.08, .8), (-.06, .8), (-2.55, .82), (-.59, .82), (-2.02, .86), (-1.12, .86)):
        petal(b+[0, s*.04], a, s*L, s*.21, ICE, LIL, 5, bend=0)
    # seed head and stamens
    for k in range(17):
        a = -math.pi + .2 + k*(math.pi-.4)/16
        tip = b + [math.cos(a)*s*.30, math.sin(a)*s*.34 - s*.06]
        c.add(ribbon(np.linspace(b+[0, -s*.04], tip, 10), 4), DEEP)
        c.add(dot(*tip, 9), BG); c.add(dot(*tip, 6), LIL)
    for a, L in ((3.0, .74), (.14, .74), (-2.42, .56), (-.72, .56), (2.55, .66), (.59, .66), (-1.98, .46), (-1.16, .46), (-1.57, .42), (1.95, .44), (1.19, .44)):
        petal(b+[0, s*.05], a, s*L, s*.17, ICE, LIL, 3)
stem([(650, 40), (625, 170), (645, 320)], 26)
stem([(515, -225), (560, -20), (545, 300)], 20)
lotus(652, 25, 218)
# closed bud
for a, L, W in ((-1.95, 112, 34), (-1.33, 112, 34), (-1.64, 140, 38)):
    petal(V(515, -215), a, L, W, LIL, ICE, 3)
for a in (-2.5, -.65):
    petal(V(515, -213), a, 66, 17, SEA, SEA, 3)

# ---------------- heron ----------------
ripples(-690, 468, 90, 5, 42, ICE, .27, 7)
def leg(P, w):
    S = resample(smooth(P, 14), 70); T, N_ = normals(S)
    u_ = np.linspace(0, 1, 70)
    W = w*np.interp(u_, [0, .15, .42, .5, .58, 1], [1.7, 1.05, .82, 1.3, .8, .9])
    c.add(ribbon(S, W+20, jit=0), BG); c.add(ribbon(S, W, jit=0), ICE)
    c.add(ribbon(S + N_*(W*.24)[:, None], W*.3, (0, 0)), SEA)
    for i in range(20, 68, 3):
        c.add(ribbon(np.linspace(S[i]-N_[i]*W[i]*.5, S[i]+N_[i]*W[i]*.05 + T[i]*5, 5), 4.5, (0, .7)), BG)
# standing leg and raised leg
leg([(-700, 80), (-748, 262), (-702, 462)], 27)
for e_ in ((-625, 490), (-650, 505), (-762, 488)):
    c.add(ribbon(smooth([(-702, 458), ((-702+e_[0])/2, 468), e_], 8), 17, (0, .7)), ICE)
leg([(-660, 90), (-575, 225), (-655, 315)], 23)
for e_ in ((-655, 385), (-690, 372), (-625, 372)):
    c.add(ribbon(smooth([(-655, 312), (e_[0]+4, 345), e_], 8), 12, (0, .8)), ICE)

def feather(a, b, w, fill, line=BG, bend=0, barbs=True, halo=3):
    a, b = V(*a), V(*b); t = np.linspace(0, 1, 30); d = b-a; L = np.hypot(*d); u = d/L; n = V(-u[1], u[0])
    spine = a + np.outer(t, d) + np.outer(bend*np.sin(math.pi*t), n)
    wd = w*np.sin(math.pi*np.clip(t*.86+.07, 0, 1))**.6*np.clip((1-t)*3, 0, 1)**.5
    S = np.vstack([spine+np.outer(wd, n), (spine-np.outer(wd, n))[::-1]])
    shape(S, fill, halo=halo)
    c.add(ribbon(spine[1:27], max(3.5, w*.13), (0, .5)), line)
    if barbs:
        step = 2 if L > 130 else 3
        for i in range(2, 25, step):
            for s, ww in ((1, 3.2), (-1, 5.0)):
                j = min(i+4, 29)
                c.add(ribbon(np.linspace(spine[i], spine[j]+n*s*wd[j]*.95, 7), min(ww, w*.2), (0, .5)), line)
    c.add(ribbon(np.vstack([S, S[:1]]), 4), line)

# tail and long primaries
for i, (bx, by, ex, ey, w) in enumerate((( -790, 30, -915, 335, 38), (-800, 0, -985, 305, 40), (-815, -30, -1050, 250, 40), (-830, -55, -1085, 185, 36))):
    feather((bx, by), (ex, ey), w, SEA if i % 2 else MID, BG if i % 2 else ICE, bend=-18, halo=6)
# body
body = smooth([(-570, -185), (-520, -100), (-530, 5), (-590, 90), (-690, 125), (-800, 110), (-900, 70), (-920, 0), (-845, -105), (-740, -160), (-650, -180)], 9, True)
shape(body, ICE, halo=12)
# belly engraving: short curved cuts following the breast, heavier underneath
from matplotlib.path import Path
inbody = Path(body)
for j, y0 in enumerate(np.arange(-150, 135, 13.)):
    x = np.linspace(-930, -515, 140)
    P = np.c_[x, y0 + 70*((x+720)/210)**2*-.55 + 30]
    m = inbody.contains_points(P) & inbody.contains_points(P+[14, 0]) & inbody.contains_points(P-[14, 0])
    heavy = np.clip((y0+90)/200, 0, 1)
    for k0 in range(0, 140, 17):
        q_ = P[k0+(j % 3)*4:k0+(j % 3)*4+15][m[k0+(j % 3)*4:k0+(j % 3)*4+15]]
        if len(q_) > 4: c.add(ribbon(q_, 2.5 + 8*heavy, (.4, .4)), DEEP)
# wing: rows from the longest feathers up to the coverts
rows = [(7, V(-690, -35), V(-800, 25), V(-1020, 215), V(-900, 285), 36, SEA, BG),
        (8, V(-640, -100), V(-780, -30), V(-890, 80), V(-895, 190), 30, MID, BG),
        (8, V(-610, -125), V(-800, -80), V(-745, -5), V(-900, 55), 26, SEA, BG)]
for n_, a0, a1, b0, b1, w, fill, ln in rows:
    for i in range(n_-1, -1, -1):
        f = i/(n_-1)
        feather(a0+(a1-a0)*f, b0+(b1-b0)*f, w, fill if i % 2 or fill != MID else SEA, ln, bend=-10, halo=2)
for row, (x0, y0, x1, y1, nf, L) in enumerate(((-612, -148, -850, -75, 11, 74), (-590, -160, -810, -122, 10, 56))):
    for i in range(nf-1, -1, -1):
        f = i/(nf-1); a = V(x0+(x1-x0)*f, y0+(y1-y0)*f - 14*math.sin(math.pi*f))
        feather(a, a+[-L*.72, L*.66], 17, ICE if row else SEA, BG, halo=1)
c.add(ribbon(body[:40], 7, (.1, .1)), BG)

# neck
spine = resample(smooth([(-585, -105), (-545, -205), (-600, -285), (-652, -370), (-640, -460), (-575, -525), (-495, -545)], 16), 150)
u = np.linspace(0, 1, 150)
W = np.interp(u, [0, .12, .3, .55, .8, .92, 1], [82, 58, 36, 31, 34, 45, 50])
T, N_ = normals(spine)
A, B = spine+N_*W[:, None], spine-N_*W[:, None]
neck = np.vstack([A, B[::-1]])
c.add(ribbon(A, 30, jit=0) + ribbon(B, 30, jit=0), BG)
c.add(poly(neck), ICE)
# cross-contour cuts, heavy on the far side
for i in range(4, 146, 3):
    v = np.linspace(-1, .25, 14)
    q_ = spine[i] + N_[i]*(v*W[i]*.97)[:, None] + T[i]*(np.sqrt(1-v*v)*W[i]*.30)[:, None]
    side = 1 if N_[i][0]*.6 + N_[i][1]*.8 > 0 else -1
    q_ = spine[i] + N_[i]*(v*side*-1*W[i]*.97)[:, None] + T[i]*(np.sqrt(1-v*v)*W[i]*.30)[:, None]
    c.add(ribbon(q_, np.linspace(10, 1.5, 14), (.05, .3)), DEEP)
# throat speckle stripe
for i in range(16, 122, 6):
    for off in (.45, .70):
        p = spine[i] + N_[i]*W[i]*off + T[i]*(8 if off > .5 else 0)
        c.add(ribbon(np.linspace(p, p+T[i]*-20, 6), 9, (.5, .1)), BG)
c.add(ribbon(A, 7, jit=.05) + ribbon(B, 7, jit=.05), BG)
# breast plumes
for i, (ex, ey) in enumerate(((-520, 75), (-548, 95), (-580, 105), (-508, 35), (-615, 92))):
    feather((-578+i*3, -135+i*5), (ex, ey), 13, ICE if i % 2 else SEA, BG, bend=-22, barbs=True, halo=2)

# head, beak
head = smooth([(-548, -548), (-512, -590), (-455, -592), (-412, -562), (-408, -530), (-450, -497), (-505, -492), (-545, -512)], 9, True)
shape(head, ICE, halo=6)
up = smooth([(-425, -578), (-330, -535), (-190, -447)], 14)
lo_ = smooth([(-190, -447), (-320, -498), (-428, -523)], 14)
beak = np.vstack([up, lo_[1:]])
shape(beak, LIL, BG, 8, halo=7)
c.add(ribbon(np.linspace([-425, -547], [-198, -450], 30), 8, (.05, .5)), BG)
for k, f in enumerate((.25, .5, .75)):
    c.add(ribbon(np.linspace([-418, -541+f*16], [-270, -480+f*4], 20), 4, (.1, .7)), BG)
c.add(ribbon(np.linspace([-400, -556], [-372, -544], 8), 7, (.4, .4)), BG)
c.add(ribbon(beak[:len(up)], 6), BG)
# black eye stripe and two trailing plumes
stripe = np.vstack([smooth([(-425, -574), (-470, -583), (-525, -578), (-585, -555)], 9), smooth([(-585, -555), (-520, -553), (-470, -556), (-425, -570)], 9)])
shape(stripe, BG)
for P in ([(-520, -572), (-615, -585), (-700, -550), (-760, -490)], [(-525, -560), (-605, -556), (-672, -515), (-705, -455)]):
    S = smooth(P, 16); c.add(ribbon(S, 24, (.05, .8)), BG); c.add(ribbon(S, 11, (.05, .8)), LIL)
for k in range(7):
    c.add(ribbon(smooth([(-540, -532+k*7), (-500, -522+k*6), (-460, -520+k*4)], 8), 4, (.2, .6)), DEEP)
ex, ey = -468, -552
c.add(dot(ex, ey, 21), BG); c.add(dot(ex, ey, 15), LIL); c.add(dot(ex+3, ey, 8), BG); c.add(dot(ex-3, ey-5, 3.5), ICE)
c.add(ribbon(head[:28], 5), BG); c.add(ribbon(head[36:], 5), BG)

# ---------------- koi ----------------
def koi(a0, a1, seed, patches, fill):
    rr_ = np.random.RandomState(seed)
    a = np.linspace(a0, a1, 160)
    rad = 232 + 18*np.sin(np.linspace(0, 2*math.pi, 160))*np.linspace(.2, 1, 160)
    sp = np.c_[RX+rad*np.cos(a), RY+rad*.95*np.sin(a)]
    T, N_ = normals(sp)
    u = np.linspace(0, 1, 160)
    W = np.interp(u, [0, .03, .1, .22, .38, .55, .72, .88, 1], [14, 34, 58, 72, 70, 56, 36, 17, 14])
    def at(i, v): return sp[i] + N_[i]*W[i]*v
    def fan(root, dirv, spread, L, n, col):
        base = math.atan2(dirv[1], dirv[0]); tips = []
        for k in range(n):
            f = k/(n-1); an = base + (f-.5)*spread
            l = L*(1-.3*abs(f-.35))
            tips.append(root + l*V(math.cos(an), math.sin(an)))
        outline = smooth([root] + tips + [root], 6)
        shape(outline, col, halo=6)
        for k, tp in enumerate(tips):
            mid = (root+tp)/2 + V(-(tp-root)[1], (tp-root)[0])*.08
            c.add(ribbon(smooth([root, mid, root+(tp-root)*.97], 12), 7, (.3, .7)), BG)
        c.add(ribbon(outline, 5), ICE)
    # tail: two flowing lobes
    end = sp[-1]; back = T[-1]
    for s in (-1, 1):
        d = back + N_[-1]*s*.55
        fan(end - back*14, d, .72, 165 if s > 0 else 135, 8, SEA)
    # pectoral and pelvic fins
    for i, L, sw in ((38, 112, 1.05), (92, 66, .8)):
        for s in (-1, 1):
            d = N_[i]*s*.9 + T[i]*.75
            fan(at(i, s*.8), d, sw*.85, L, 6, SEA)
    A = sp + N_*W[:, None]; B = sp - N_*W[:, None]
    nose = sp[0] - T[0]*np.array([1, 1])*26
    sil = np.vstack([[nose], A, B[::-1]])
    shape(sil, fill, halo=9)
    # patches of colour
    for iu, v0, ru, rv, col in patches:
        th = np.linspace(0, 2*math.pi, 60)
        wob = 1 + .28*np.sin(th*3 + iu) + .12*np.sin(th*7 + seed)
        ii = np.clip(iu*159 + ru*159*np.cos(th)*wob, 6, 158).astype(int)
        vv = np.clip(v0 + rv*np.sin(th)*wob, -.97, .97)
        P = sp[ii] + N_[ii]*(W[ii]*vv)[:, None]
        c.add(poly(P), col)
    # scales
    for row, i in enumerate(range(38, 140, 7)):
        for v in np.arange(-.75, .8, .3) + (.15 if row % 2 else 0):
            if abs(v) > .84: continue
            th = np.linspace(-1.25, 1.25, 9)
            P = np.array([sp[min(int(i + 7*math.cos(t)), 159)] + N_[i]*W[i]*(v + .17*math.sin(t)) for t in th])
            c.add(ribbon(P, 3.2 + 3.4*abs(v), (.3, .3)), BG)
    # rounded shading at both flanks
    for s in (-1, 1):
        for k, (f, w) in enumerate(((.95, 9), (.82, 5))):
            c.add(ribbon(sp[24:150] + N_[24:150]*(W[24:150]*f*s)[:, None], w*(1 if s > 0 else .65), (.2, .2)), BG)
    # dorsal
    D_ = sp[48:118]
    for i in range(50, 118, 5):
        c.add(ribbon(np.linspace(sp[i], sp[i+10] + N_[i+10]*13, 8), 5, (0, .6)), BG)
    c.add(ribbon(D_, 10, (.1, .4)), BG)
    c.add(ribbon(A, 7) + ribbon(B, 7), BG)
    c.add(ribbon(smooth([B[3], nose, A[3]], 10), 7), BG)
    # gill covers, eyes, barbels
    for s in (-1, 1):
        g = smooth([at(20, .05*s), at(31, .5*s), at(33, .86*s), at(26, 1.0*s)], 10)
        c.add(ribbon(g, 7, (.4, .1)), BG)
        c.add(ribbon(g - T[26]*11, 3.5, (.4, .2)), BG)
        e = at(14, .74*s)
        c.add(dot(*e, 13.5), BG); c.add(dot(*e, 10), ICE); c.add(dot(*(e - T[14]*2), 6.5), BG)
        c.add(ribbon(smooth([at(9, .62*s), at(13, .4*s), at(19, .68*s)], 8), 5, (.3, .3)), BG)
        m = at(2, .5*s)
        wh = smooth([m, m - T[2]*30 + N_[2]*s*22, m - T[2]*30 + N_[2]*s*55 + T[2]*12], 10)
        c.add(ribbon(wh, 13, (0, .8)), BG); c.add(ribbon(wh, 6, (0, .8)), ICE)
    c.add(ribbon(smooth([at(5, -.4), sp[8] - T[8]*6, at(5, .4)], 8), 4, (.3, .3)), BG)
# heads lead clockwise, each chasing the other's tail
koi(math.radians(18), math.radians(-118), 3, [(.14, .1, .07, .5, LIL), (.46, -.45, .15, .65, LIL), (.72, .4, .11, .75, LIL)], ICE)
koi(math.radians(198), math.radians(62), 5, [(.09, -.15, .06, .75, ICE), (.36, .5, .13, .6, ICE), (.62, -.3, .12, .8, ICE)], LIL)

# small fry ripples and fallen petals
for x, y, a in ((-330, 510, .4), (455, 630, -2.3), (-590, 330, -.2)):
    petal(V(x, y), a, 72, 19, LIL, ICE, 3, bend=10)
    ripples(x+30, y+14, 62, 2, 26, SEA, .32, 5)

# ---------------- dragonfly ----------------
def dragonfly(x, y, a, s):
    u = V(math.cos(a), math.sin(a)); n = V(-u[1], u[0]); o = V(x, y)
    for side in (-1, 1):
        for root, sweep, L, w in ((14, -.28, 118, 22), (-12, .42, 102, 25)):
            d = n*side + u*-sweep; d /= np.hypot(*d); nn = V(-d[1], d[0]); t = np.linspace(0, 1, 30)
            sp_ = o + u*root*s + np.outer(t*L*s, d)
            wd = w*s*np.sin(math.pi*np.clip(t*.92+.03, 0, 1))**.55*(.45+.55*t)
            S = np.vstack([sp_+np.outer(wd, nn), (sp_-np.outer(wd, nn))[::-1]])
            shape(S, DEEP, ICE, 4, halo=5)
            c.add(ribbon(sp_[:28], 3.5, (0, .5)), ICE)
            for i in range(4, 28, 3):
                for k in (-1, 1):
                    c.add(ribbon(np.linspace(sp_[i], sp_[min(i+3, 29)]+nn*k*wd[i]*.85, 5), 2.4), SEA)
    for i in range(12):
        p = o - u*(14+i*12)*s
        c.add(dot(*p, (13.5-i*.6)*s), BG); c.add(dot(*p, (10-i*.5)*s), LIL if i % 2 else ICE)
    for p, r in ((o+u*4*s, 21), (o+u*30*s, 15)):
        c.add(dot(*p, (r+4)*s), BG); c.add(dot(*p, r*s), LIL)
    for side in (-1, 1): c.add(dot(*(o+u*38*s+n*side*11*s), 9*s), ICE)
dragonfly(455, -540, math.radians(-148), 1.0)

# ---------------- border: scale-wave band between rules ----------------
c.add([poly(np.vstack([edge(k, [-1024, 1024], 0), edge(k, [1024-128, -1024+128], 128)])) for k in range(4)], BG)
def scallops(k):
    r = 44; n = 19; step = 1776/n
    for row, (d0, off) in enumerate(((72, .5), (98, 0), (122, .5))):
        for i in range(n + (0 if off else 1)):
            s = -888 + (i+off)*step
            th = np.linspace(math.pi, 2*math.pi, 15)
            def arc(rad): return edge(k, s + rad*np.cos(th), d0 + rad*np.sin(th))
            c.add(poly(arc(r+3)), BG)
            c.add(ribbon(arc(r), 6.5), ICE)
            c.add(ribbon(arc(r*.68), 8), SEA)
            c.add(ribbon(arc(r*.36), 5), SEA)
            c.add(dot(*edge(k, s, d0-6)[0], 6), LIL)
for k in range(4):
    scallops(k)
c.add(frame(14, 8) + frame(27, 3), ICE)
c.add(frame(129, 7), ICE); c.add(frame(143, 3), SEA)
# corner blossoms
for k, (x, y) in enumerate(((0, -1), (1, 0), (0, 1), (-1, 0))):
    px, py = x*(D-76*1.41421), y*(D-76*1.41421)
    c.add(dot(px, py, 62), BG); c.add(circle(px, py, 56, 5), ICE)
    for i in range(8):
        a = i*math.pi/4; t = np.linspace(0, 1, 16); u_ = V(math.cos(a), math.sin(a)); n = V(-u_[1], u_[0])
        sp_ = V(px, py) + np.outer(t*48, u_); wd = 13*np.sin(math.pi*t**.8)
        c.add(poly(np.vstack([sp_+np.outer(wd, n), (sp_-np.outer(wd, n))[::-1]])), LIL if i % 2 == 0 else ICE)
    c.add(dot(px, py, 13), BG); c.add(dot(px, py, 7), ICE)

c.save(150)

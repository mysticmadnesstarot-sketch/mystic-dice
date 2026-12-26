# Still water: an ink-wash painting. Pale rice paper, loose brush, two koi turning round each other.
from paint import *
PAPER, INK, WASH, JADE, RED = rgb(26, 34, 82), rgb(12, 16, 46), rgb(84, 104, 178), rgb(62, 80, 150), rgb(250, 106, 56)
ground(PAPER)
WHITE, MIST = rgb(226, 232, 252), rgb(150, 168, 226)
def tooth(cell, seed):
    r = np.random.RandomState(seed); return cv2.resize(r.rand(S//cell, S//cell).astype(np.float32), (S, S), interpolation=cv2.INTER_CUBIC)
T1, T2 = tooth(90, 1), tooth(14, 2)
def wash(P, col, a=.5, soft=14, pool=.35):
    """a wet shape: uneven inside, darker where the water dried at the edge"""
    m = mask(P); ys, xs = np.nonzero(cv2.dilate(m, np.ones((5, 5), np.uint8), iterations=12))
    x0, x1, y0, y1 = max(xs.min()-60, 0), min(xs.max()+60, S), max(ys.min()-60, 0), min(ys.max()+60, S)
    sub = m[y0:y1, x0:x1]
    dx = ((T2[y0:y1, x0:x1]-.5)*soft*2).astype(np.float32); gx, gy = np.meshgrid(np.arange(sub.shape[1], dtype=np.float32), np.arange(sub.shape[0], dtype=np.float32))
    sub = cv2.remap(sub, gx+dx, gy+dx[::-1], cv2.INTER_LINEAR)
    f = sub.astype(np.float32)/255; edge = np.clip(f-cv2.erode(f, np.ones((13, 13), np.uint8)), 0, 1); edge = cv2.GaussianBlur(edge, (0, 0), 3)
    al = np.clip(cv2.GaussianBlur(f, (0, 0), 2)*a*(.55+.9*T1[y0:y1, x0:x1])+edge*pool*a, 0, 1)[..., None]
    img[y0:y1, x0:x1] += (col-img[y0:y1, x0:x1])*al
def brush(P, w, col=INK, a=.85, hairs=14):
    """a dry brush stroke: many fine hairs, pressing in and lifting off"""
    P = np.asarray(P, float); T = np.gradient(P, axis=0); N = np.c_[-T[:, 1], T[:, 0]]/(np.hypot(*T.T)+1e-9)[:, None]; s = np.linspace(0, 1, len(P))
    for _ in range(hairs):
        off = rng.uniform(-.5, .5); i0 = int(rng.uniform(0, .1)*len(P)); i1 = int(len(P)*rng.uniform(.75, 1))
        Q = P+N*(off*w*np.sin(math.pi*np.clip(s*.9+.05, 0, 1))**.5)[:, None]
        line(Q[i0:i1], w/hairs*2.4, col, a*rng.uniform(.5, 1), (.15, .35))
# the pond
wash(circle(0, 0, 745), WASH, .42, 40, .5); wash(circle(0, 0, 500), rgb(52, 68, 134), .75, 40, 0)
for r in range(70, 500, 36): line(circle(0, 0, r, 400), 2, MIST, .34, closed=True)
for r, a0, span, w in ((565, .25, 2.2, 30), (565, 3.4, 2.2, 30), (650, 1.7, 1.2, 14), (650, 4.84, 1.2, 14), (490, 4.3, 1.5, 9), (490, 1.16, 1.5, 9)):
    brush(circle(0, 0, r, 260, a0, a0+span), w, INK, .6)
def koi(flip):
    """drawn along an arc of the pond; the second is the first turned half way round"""
    a = np.linspace(-2.45, -.75, 90); spine = np.c_[650*np.cos(a), 650*np.sin(a)][::-1]   # head first
    spine = turn(spine, flip)
    T = np.gradient(spine, axis=0); N = np.c_[-T[:, 1], T[:, 0]]/np.hypot(*T.T)[:, None]; s = np.linspace(0, 1, 90)
    W = np.interp(s, [0, .06, .18, .34, .6, .8, .86], [22, 74, 102, 96, 52, 22, 14]); n = int(.86*89)
    body = np.vstack([(spine+N*W[:, None])[:n], (spine-N*W[:, None])[:n][::-1]])
    def at(t, side): i = int(t*89); return spine[i]+N[i]*side, math.atan2(T[i, 1], T[i, 0])
    def fin(t, side, l, wd, ang, col, al):
        p, th = at(t, side*W[int(t*89)]*.8); u = th+side*np.sign(side)*0+ang*side
        d = np.array((math.cos(u), math.sin(u))); m = np.array((-d[1], d[0])); P = S_([p, p+d*l*.45+m*wd, p+d*l, p+d*l*.5-m*wd*.6])
        wash(P, col, al, 9)
        for k in (-.5, 0, .5): brush(open_([p, p+d*l*.5+m*wd*k*.6, p+d*l*.9+m*wd*k]), 5, INK, .5, 3)
    for side in (-1, 1): fin(.24, side, 185, 66, 1.0, WASH, .38); fin(.55, side, 100, 36, .75, WASH, .34)
    end, th = at(.82, 0)
    for k in (-1, 1):
        d = np.array((math.cos(th+k*.42), math.sin(th+k*.42))); m = np.array((-d[1], d[0])); P = S_([end, end+d*110+m*k*46, end+d*260+m*k*26, end+d*150-m*k*14, end+d*70-m*k*12])
        wash(P, RED, .5, 12)
        for j in (.1, .5, .9): brush(open_([end, end+d*120+m*k*40*j, end+d*240+m*k*30*j]), 7, INK, .45, 3)
    wash(body, WHITE, 1.0, 5, 0)
    for t0, side, rx, col, al in ((.13, 20, 74, RED, .95), (.37, -34, 90, RED, .92), (.56, 16, 52, INK, .8), (.69, -6, 40, RED, .9)):
        p, th = at(t0, side); P = turn(circle(p[0], p[1], rx, 60)*[1, 1], 0); P = (P-p)*[1, .72]+p
        P = turn(P, th, p); m = np.minimum(mask(P+rng.normal(0, 5, P.shape)), mask(body)); paint(cv2.GaussianBlur(m, (0, 0), 3), col, al)
    for side in (1, -1): brush((spine+N*(side*W)[:, None])[:n], 13, INK, .85, 7)
    brush(spine[18:66], 10, INK, .35, 5)
    for side in (-1, 1):
        p, th = at(.085, side*40); dot(*p, 17, INK); dot(p[0]-5, p[1]-5, 5, WHITE)
        head, th = at(.012, side*14); d = np.array((-math.cos(th), -math.sin(th))); m = np.array((-d[1], d[0]))*side
        brush(open_([head, head+d*48+m*26, head+d*60+m*74]), 6, INK, .8, 3)
def pad(x, y, r, a, col=JADE):
    t = np.linspace(a+.28, a+2*math.pi-.28, 80); P = np.vstack([(x, y), np.c_[x+r*np.cos(t), y+r*np.sin(t)]])
    wash(P, col, .72, 12, .7)
    for u in np.linspace(a+.8, a+5.5, 7): line(open_([(x, y), (x+r*.45*math.cos(u+.08), y+r*.45*math.sin(u+.08)), (x+r*.82*math.cos(u), y+r*.82*math.sin(u))]), 3, MIST, .85)
    line(np.c_[x+r*np.cos(t), y+r*np.sin(t)], 3, MIST, .9)
def lotus(x, y):
    for a, l in ((-2.6, 120), (-.55, 120), (-2.1, 145), (-1.05, 145), (-1.57, 165)):
        d = np.array((math.cos(a), math.sin(a))); m = np.array((-d[1], d[0])); p = np.array((x, y)); P = S_([p, p+d*l*.45+m*34, p+d*l, p+d*l*.45-m*34])
        wash(P, WHITE, 1, 4, 0); wash(P, MIST, .25, 6, 1.6); brush(open_([p, p+d*l*.45+m*34, p+d*l]), 6, INK, .7, 4); brush(open_([p, p+d*l*.45-m*34, p+d*l]), 6, INK, .7, 4)
    for dx in (-18, 0, 18): dot(x+dx, y-16-(dx == 0)*12, 8, RED)
def leaflet(x, y, a, l, w, col):
    d = np.array((math.cos(a), math.sin(a))); m = np.array((-d[1], d[0])); p = np.array((x, y))
    wash(S_([p, p+d*l*.45+m*w, p+d*l, p+d*l*.45-m*w]), col, .85, 5, .7); line(open_([p, p+d*l*.45, p+d*l*.85]), 3, MIST, .85); line(S_([p, p+d*l*.45+m*w, p+d*l, p+d*l*.45-m*w]), 2.4, MIST, .7, closed=True)
# a thick bank of growth round the whole pond, beneath everything else
def bank():
    cols = (rgb(48, 64, 128), rgb(66, 86, 156), rgb(90, 112, 184), rgb(112, 134, 204), JADE)
    spots = []
    while len(spots) < 70:   # half of them; the other half is the same turned round
        x, y = rng.uniform(-1400, 1400), rng.uniform(-1400, 0)
        if abs(x)+abs(y) < 1320 and math.hypot(x, y) > 690 and all(math.hypot(x-u, y-v) > 112 for u, v in spots): spots.append((x, y))
    for i, (x, y) in enumerate(spots):
        kind = i % 5; col = cols[rng.randint(len(cols))]; r = rng.uniform(52, 82); ang = rng.uniform(0, 6.28)
        for s_, a_ in ((1, 0), (-1, math.pi)):
            X, Y = s_*x, s_*y
            if kind == 0: pad(X, Y, r, ang+a_, col)
            elif kind < 4:   # a spray of leaves fanning out from the water
                th = math.atan2(Y, X)
                for k in (-1.05, -.45, .12, .7, 1.25): leaflet(X-r*.7*math.cos(th), Y-r*.7*math.sin(th), th+k-.1, r*(1.9-abs(k)*.45), r*.34, cols[(i+int(k*3)) % len(cols)])
            else:            # grasses
                th = math.atan2(Y, X)
                for k in (-.6, -.15, .35): brush(open_([(X-70*math.cos(th), Y-70*math.sin(th)), (X+40*math.cos(th+k), Y+40*math.sin(th+k)), (X+125*math.cos(th+k*1.6), Y+125*math.sin(th+k*1.6))], 24), 20, col, .9, 10)
bank()
# pads and a flower above and below, answering each other across the pond
pad(-190, -930, 165, .7); pad(175, -865, 112, 2.6); lotus(20, -850)
pad(190, 930, 165, 3.84); pad(-175, 865, 112, 5.74); lotus(-20, 990)
for s in (-1, 1):
    pad(s*830, s*40, 108, 1.5+s); pad(s*770, -s*150, 66, 4)
    for x, y in ((s*520, -s*520), (s*620, -s*400), (s*440, -s*640)): brush(circle(x, y, 30, 40, .3, 5.6), 7, INK, .45, 4)
# greenery: drawn for one half, then turned half way round so the pond stays balanced
MOSS, LEAF, SAGE = rgb(58, 76, 144), rgb(86, 108, 180), rgb(130, 150, 212)
def greenery(flip):
    T = lambda x, y: tuple(turn(np.array([(x, y)]), flip)[0])
    for x, y, r, a, col in ((500, -510, 112, 2.2, LEAF), (625, -420, 70, .4, MOSS), (400, -640, 58, 4.4, SAGE), (-520, -500, 96, 5.3, MOSS),
                            (-410, -615, 66, 1.2, LEAF), (-640, -390, 50, 3.0, SAGE), (335, -760, 48, 3.6, JADE)):
        pad(*T(x, y), r, a+flip, col)
    # reeds standing in from the side corner
    for x0, y0, x1, y1, w, col in ((1215, 60, 930, -360, 30, MOSS), (1190, 90, 850, -190, 26, LEAF), (1225, 40, 1070, -300, 22, SAGE),
                                   (1170, 110, 915, -40, 20, MOSS), (1200, 100, 1010, -330, 14, LEAF)):
        P = open_([T(x0, y0), T((x0+x1)/2+45, (y0+y1)/2-35), T(x1, y1)], 30)
        brush(P, w, col, .9, 16)
    # leafy sprigs leaning over the water from the edges
    for stem in (((-1010, -330), (-870, -300), (-760, -185), (-745, -70)), ((-800, -545), (-690, -490), (-640, -350)), ((720, -610), (670, -520), (700, -360))):
        P = open_([T(*q) for q in stem], 30); brush(P, 9, MOSS, .9, 6)
        for k, i in enumerate(range(5, len(P)-2, max(1, len(P)//8))):
            d = P[i+1]-P[i-1]; th = math.atan2(d[1], d[0]); side = 1 if k % 2 else -1
            leaflet(*P[i], th+side*.85, 96, 24, (LEAF, MOSS, SAGE)[k % 3])
    for _ in range(110):   # duckweed
        cx, cy = ((250, -720), (-270, -740), (700, -250), (-760, 140))[rng.randint(4)]
        x, y = cx+rng.normal(0, 55), cy+rng.normal(0, 45)
        if abs(x)+abs(y) < 1330: dot(*T(x, y), rng.uniform(5, 12), (LEAF, SAGE, MOSS)[rng.randint(3)], rng.uniform(.6, .95))
greenery(0); greenery(math.pi)
koi(0); koi(math.pi)
for _ in range(140):
    x, y = rng.uniform(-1300, 1300, 2)
    if abs(x)+abs(y) < 1300 and math.hypot(x, y) > 730: dot(x, y, rng.uniform(2, 6), INK, rng.uniform(.3, .7))
brush(np.linspace(dia(44)[0], dia(44)[1], 200), 26, INK, .8, 18); brush(np.linspace(dia(44)[1], dia(44)[2], 200), 26, INK, .8, 18)
brush(np.linspace(dia(44)[2], dia(44)[3], 200), 26, INK, .8, 18); brush(np.linspace(dia(44)[3], dia(44)[0], 200), 26, INK, .8, 18)
for d, w in ((30, 8), (62, 3), (92, 3)): line(dia(d), w, MIST, closed=True)
finish('water', (26, 34, 82), 6, 4)

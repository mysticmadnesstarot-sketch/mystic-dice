"""THIRD EYE altar mat: two engraved crows, a radiant third eye, moons, keys, candles.
Cool palette, 60-30-10: twilight blue ground, raven ink, moon-mint accent."""
from lib import *
from matplotlib.path import Path

BG, INK, MINT = '#56679f', '#0c0d18', '#d3f0e8'      # 60 / 30 / 10
DEEP, DUSK, MIST = '#353f70', '#242a50', '#8798c9'   # shades of the ground
SHEEN, RIM = '#44569b', '#a9bde6'                    # feather light: stays low so the birds read black
c = Cloth('crow', BG)
rs = np.random.RandomState(11)
EY = -815.

def L(p, q, n=12): return np.linspace(p, q, n)
def shut(P): return np.vstack([P, P[:3]])
def bez(a, m, b, n):
    t = np.linspace(0, 1, n)[:, None]
    return (1-t)**2*np.asarray(a, float) + 2*(1-t)*t*np.asarray(m, float) + t**2*np.asarray(b, float)

# ---------------- sky: rays from the eye, calm rings behind the cards ----------------
tone = np.where(dia(100), .13 + .30*ss(250, 1300, np.hypot(GX, GY-EY)), 0) * ss(500, 640, RR)
c.add(engrave(spokes(0, EY, 250, 2500, 300, 14), tone, 17, lo=.05), DEEP)
n1 = noise(300, 4, 3)
c.add(engrave(rings(0, 0, 14, 600, 13), np.where(RR < 585, .10 + .22*ss(150, 560, RR) + .08*n1, 0)*(1-ss(540, 590, RR)), 13, lo=.05), DEEP)
# light thrown by the eye
glow = np.hypot(GX, GY-EY)
c.add(engrave(rings(0, EY, 250, 520, 15), np.where(dia(100), .55*(1-ss(270, 510, glow)), 0), 14, lo=.04), MIST)

# ---------------- the third eye ----------------
def third_eye():
    for i in range(48):
        a = i*math.pi/24 - math.pi/2
        u = np.array([math.cos(a), math.sin(a)]); n = np.array([-u[1], u[0]])
        long_ = i % 4 == 0
        r1 = 370 if long_ else 305 if i % 2 == 0 else 270
        s = np.linspace(0, 1, 30)[:, None]
        P = [0, EY] + u*(232 + (r1-232)*s)
        if i % 2: P = P + n*np.sin(s*math.pi*2.2)*9
        P = P[(np.abs(P[:, 0]) + np.abs(P[:, 1])) < 1250]
        if long_:
            c.add(ribbon(P, 30, (0, .95)), INK); c.add(ribbon(P, 15, (0, .95)), MINT)
        else:
            c.add(ribbon(P, 11, (0, .8)), MINT if i % 2 == 0 else INK)
    c.add(dot(0, EY, 232), INK)
    c.add(circle(0, EY, 218, 7), MINT); c.add(circle(0, EY, 201, 2.5), RIM)
    c.add([dot(209.5*math.cos(a)*1, EY+209.5*math.sin(a), 3.6) for a in np.arange(60)*math.pi/30], MINT)
    # inner sunburst engraving
    c.add([ribbon(L((math.cos(a)*92, EY+math.sin(a)*92), (math.cos(a)*(190 if i % 2 else 165), EY+math.sin(a)*(190 if i % 2 else 165)), 8), 6, (0, .9))
           for i, a in enumerate(np.arange(72)*math.pi/36)], SHEEN)
    t = np.linspace(-1, 1, 70)
    up = np.c_[192*t, EY - 112*(1-t*t)**.9]; lo = np.c_[192*t, EY + 98*(1-t*t)**.9]
    eye = np.vstack([up, lo[::-1]])
    c.add(ribbon(shut(eye), 30), INK); c.add(poly(eye), MINT)
    # white of the eye, engraved toward the corners and under the lid
    wt = []
    for k in range(1, 12):
        y = EY - 100 + k*15
        for sgn in (-1, 1):
            x = np.linspace(sgn*190, sgn*(95 + 4*k), 20)
            q = 1-(x/192)**2
            ok = (y > EY - 112*q**.9 + 3) & (y < EY + 98*q**.9 - 3)
            if ok.sum() > 3: wt.append(ribbon(np.c_[x[ok], np.full(ok.sum(), y)], 6, (.05, .7)))
    c.add(wt, BG)
    c.add(dot(0, EY-6, 90), INK); c.add(dot(0, EY-6, 82), BG)
    c.add([ribbon(L((math.cos(a)*40, EY-6+math.sin(a)*40), (math.cos(a)*(80 if i % 2 else 66), EY-6+math.sin(a)*(80 if i % 2 else 66)), 8), 7, (0, .8))
           for i, a in enumerate(np.arange(56)*math.pi/28)], MINT)
    c.add(circle(0, EY-6, 62, 3), INK); c.add(dot(0, EY-6, 39), INK)
    c.add(dot(-24, EY-30, 15), MINT); c.add(dot(20, EY+14, 6), MINT)
    c.add(ribbon(up, 26, (.12, .12)), INK); c.add(ribbon(lo, 13, (.15, .15)), INK)
    crease = np.c_[206*t, EY - 30 - 128*(1-t*t)**.8]
    c.add(ribbon(crease, 11, (.3, .3)), MINT)
    for i in range(6, 66, 5):
        p = up[i]; d = np.array([p[0]*.42, -60]); d /= np.hypot(*d)
        c.add(ribbon(bez(p, p+d*22, p+d*38 + [np.sign(p[0])*14, 0], 10), 8, (0, .8)), INK)
third_eye()

# ---------------- feathers ----------------
def feather(a, b, w, bend=0., barb=12., rim=3.0, lit=1, shaft=True, halo=0):
    a = np.asarray(a, float); b = np.asarray(b, float)
    d = b-a; ln = np.hypot(*d); u = d/ln; n = np.array([-u[1], u[0]])
    N_ = max(14, int(ln/11))
    S = bez(a, (a+b)/2 + n*bend, b, N_)
    s = np.linspace(0, 1, N_)
    T = np.gradient(S, axis=0); T /= np.hypot(*T.T)[:, None]; Nn = np.c_[-T[:, 1], T[:, 0]]
    hw = w/2*np.clip(s/.3+.2, 0, 1)*np.clip(1-s**3.2, 0, 1)**.62
    A = S + Nn*hw[:, None]; B = S - Nn*hw[:, None]
    P = np.vstack([A, B[::-1]])
    if halo: c.add(ribbon(shut(P), halo, jit=0), DUSK)
    c.add(poly(P), INK)
    # the side turned to the eye (up and toward centre) takes the light
    litA = A[N_//2]; litB = B[N_//2]
    E = A if (litA - litB) @ np.array([.45, -.9]) * lit > 0 else B
    st = max(1, int(round(barb/(ln/(N_-1)))))
    k = int(.18*N_) if ln > 120 else int(.3*N_)
    bright = []; dim = []
    for i in range(1, N_-k, st):
        j = i + k
        for side, lst, wd, f0, f1 in ((E, bright, barb*.30, .10, .80), (B if E is A else A, dim, barb*.19, .28, .86)):
            p = S[i] + (side[j]-S[i])*f0; q = S[i] + (side[j]-S[i])*f1
            m = (p+q)/2 + T[i]*(np.hypot(*(q-p))*.10)
            lst.append(ribbon(bez(p, m, q, 4), wd, (.3, .7), jit=0))
    if bright: c.add(bright, SHEEN)
    if dim: c.add(dim, '#252f5c')
    if shaft and ln > 90: c.add(ribbon(S[:int(N_*.9)], max(2.6, w*.045), (0, .9)), RIM)
    c.add(ribbon(E[int(N_*.12):], rim, (.25, .15)), RIM)

def crow(side):
    """side -1 = left bird (facing right), +1 its mirror"""
    def M(P): P = np.array(P, float); return P*[-side, 1] if P.ndim > 1 else P*np.array([-side, 1])
    def F(a, b, w, bend=0., **k): feather(M(a), M(b), w, -bend*side, **k)
    def S(pts, n=10, closed=True): return smooth(M(pts), n, closed)
    # tail: a long wedge hanging below the perch
    base = np.array([-650, 200.])
    for tip, w in (((-850, 395), 72), ((-590, 545), 76), ((-805, 455), 82), ((-645, 560), 86), ((-750, 515), 90), ((-700, 550), 94)):
        F(base, tip, w, 10, barb=13)
    # raised wing: the far fan, primaries, then two rows of coverts
    tips = [(-668, -572), (-756, -508), (-852, -418), (-950, -320), (-1040, -226), (-1112, -132), (-1160, -34), (-1150, 66), (-1086, 154), (-996, 226), (-900, 280), (-812, 318)]
    bases = smooth([(-712, -372), (-762, -298), (-750, -196), (-708, -108), (-660, -40), (-632, 30)], 12)
    pick = lambda i: bases[int(i/(len(tips)-1)*(len(bases)-1))]
    for i in range(len(tips)-1, -1, -1):
        F(pick(i), tips[i], 112 - abs(i-4)*3.5, 34 - i*3, barb=14, rim=3.6)
    for i in range(len(tips)-1, -1, -1):
        b = pick(i); t = b + (np.array(tips[i])-b)*.56 + [8, 14]
        F(b+[14, 6], t, 80, 16 - i*1.5, barb=13, rim=4.6, halo=9)
    for i in range(len(tips)-1, -1, -1):
        b = pick(i); t = b + (np.array(tips[i])-b)*.30 + [14, 26]
        F(b+[30, 10], t, 58, 8, barb=11, rim=4.0, shaft=False, halo=8)
    # small scale coverts clothing the arm of the wing
    arm = smooth([(-640, -84), (-666, -180), (-700, -276), (-716, -356), (-708, -420)], 12)
    for j in range(len(arm)-1, -1, -4):
        p = arm[j]
        for o in (-30, 4):
            q = p + [o, -o*.25]
            F(q + [12, -20], q + [-34, 44], 36, 8, barb=9, rim=3.2, shaft=False, halo=6)
    # silhouette of head and body
    body = [(-592, -458), (-526, -477), (-465, -458), (-428, -416), (-418, -360), (-436, -300), (-468, -262), (-478, -200), (-462, -120), (-458, -30), (-484, 76), (-540, 182), (-600, 262), (-668, 300), (-712, 250), (-730, 130), (-724, -20), (-694, -150), (-652, -262), (-632, -340), (-632, -410)]
    O = S(body, 12)
    c.add(ribbon(shut(O), 20), INK); c.add(poly(O), INK)
    # branch is drawn now so belly and feet sit over it
    branch(side)
    c.add(poly(O), INK)
    # contour feathers, lapped tail-first so each row covers the next
    inside = Path(O)
    ax_ = np.array([-.33, .944]); nx = np.array([.944, .33]); o = np.array([-560, -270.])
    rows = []
    for r in range(17):
        v = r*34
        for q in range(-5, 6):
            p = o + ax_*v + nx*(q*40 + (r % 2)*20) + rs.randn(2)*3
            if inside.contains_point(M(p), radius=0) and p[1] > -215: rows.append((v, p, q))
    for v, p, q in sorted(rows, key=lambda z: -z[0]):
        ln = 58 + 42*min(1, v/480)
        d = ax_ + nx*q*.035; d = d/np.hypot(*d)
        tip = p + d*ln
        if not inside.contains_point(M(tip)): tip = p + d*ln*.62
        F(p, tip, 36 + 8*min(1, v/400), q*1.6, barb=9, rim=2.1, shaft=v > 250)
    # folded shoulder over the breast joins wing to body
    for a, b, w in (((-668, -120), (-726, 224), 74), ((-640, -130), (-664, 204), 70), ((-650, -185), (-712, 110), 72), ((-622, -180), (-628, 90), 66), ((-650, -235), (-690, -10), 66), ((-610, -220), (-598, -12), 58)):
        F(a, b, w, 18, barb=12, rim=4.2, halo=8)
    # nape mantle: small lapped feathers from the crown down over the shoulder roots
    for y, xs, ln, w in ((-92, (-690, -656, -622, -588), 76, 36), (-132, (-672, -638, -604, -572), 72, 34), (-174, (-680, -646, -612, -580), 68, 32), (-216, (-660, -626, -594, -564), 64, 30),
                         (-256, (-640, -608, -576), 60, 28), (-294, (-632, -602, -574), 54, 25), (-326, (-624, -596, -570), 46, 22)):
        for x in xs:
            p = np.array([x, y]) + rs.randn(2)*3
            F(p, p + [-ln*.22 + (x+600)*.12, ln], w, -6, barb=8.5, rim=2.8, shaft=False, halo=5)
    # throat hackles
    for a, b, w in (((-520, -288), (-500, -92), 30), ((-492, -292), (-462, -130), 27), ((-550, -276), (-552, -100), 31), ((-470, -296), (-438, -176), 22), ((-526, -300), (-482, -160), 28), ((-580, -282), (-592, -122), 29), ((-500, -312), (-456, -215), 22), ((-558, -312), (-536, -172), 28), ((-464, -318), (-424, -252), 16)):
        F(a, b, w, -12, barb=7.5, rim=2, shaft=False)
    # crown: short engraved strokes sweeping from the bill back to the nape
    for j, (y0, ym, y1, x1) in enumerate(((-420, -470, -424, -604), (-408, -452, -394, -622), (-392, -430, -362, -626), (-372, -402, -330, -630), (-350, -372, -300, -628), (-336, -340, -276, -610), (-320, -322, -266, -582))):
        P = bez((-438, y0), (-526, ym), (x1, y1), 48)
        for a in range(j % 3, 40, 10):
            c.add(ribbon(M(P[a:a+10]), 5.4 - j*.3, (.35, .5)), SHEEN if j % 2 else '#53669f')
    c.add(ribbon(M(bez((-590, -456), (-500, -500), (-430, -420), 30)), 5, (.3, .3)), RIM)
    # bill
    up = S([(-440, -418), (-384, -420), (-322, -398), (-272, -352), (-250, -296), (-258, -284), (-286, -322), (-344, -346), (-436, -354)], 10)
    low = S([(-440, -348), (-362, -340), (-292, -318), (-272, -302), (-312, -288), (-378, -282), (-440, -292)], 10)
    for P in (low, up): c.add(ribbon(shut(P), 12), INK); c.add(poly(P), INK)
    c.add(ribbon(M(smooth([(-426, -408), (-372, -408), (-318, -386), (-276, -346), (-259, -306)], 12)), 7, (.1, .5)), MINT)
    for k, wd in enumerate((3.8, 3.2, 2.6)):
        c.add(ribbon(M(smooth([(-410, -394+k*13), (-356, -392+k*13), (-312, -372+k*12), (-282, -342+k*9)], 10)), wd, (.3, .5)), RIM)
    c.add(ribbon(M(smooth([(-440, -351), (-362, -343), (-296, -322), (-262, -294)], 12)), 5, (.1, .3)), RIM)
    c.add(ribbon(M(smooth([(-424, -316), (-370, -310), (-322, -306)], 10)), 3.4, (.2, .7)), SHEEN)
    # nasal bristles
    for k in range(13):
        y = -424 + k*5.6
        c.add(ribbon(M(bez((-458, y), (-418, y-12+k), (-376-4*abs(k-5), y-6+k*2.2), 14)), 5.5, (.1, .9)), INK)
        if k % 3 == 0: c.add(ribbon(M(bez((-452, y+2), (-420, y-9+k), (-392, y-3+k*2), 12)), 2.2, (.2, .8)), RIM)
    # watching eye
    ex, ey = M(np.array([-497, -384.]))
    c.add(dot(ex, ey, 31), INK); c.add(circle(ex, ey, 27, 6), MINT); c.add(circle(ex, ey, 18, 4), RIM)
    c.add(dot(ex, ey, 11), '#05060c'); c.add(dot(ex - side*7, ey-7, 5.5), MINT)
    for k, r in enumerate((39, 48)):
        a0, a1 = (math.pi*.95, math.pi*1.8) if side < 0 else (math.pi*1.2, math.pi*2.05)
        c.add(circle(ex, ey, r, 3.2-k*.6, a0=a0, a1=a1), SHEEN)
    feet(M, side)

def limb(P, w0, w1, hi=True):
    """gnarled wood with bark engraving"""
    s = np.linspace(0, 1, len(P)); W = w0 + (w1-w0)*s + 4*np.sin(s*37)
    c.add(ribbon(P, W+8, jit=.05), INK)
    T = np.gradient(P, axis=0); T /= np.hypot(*T.T)[:, None]; Nn = np.c_[-T[:, 1], T[:, 0]]
    Nn = Nn*np.where(Nn[:, 1:2] > 0, -1, 1)          # up side
    bark = []
    for off in (.30, .16, .02, -.14):
        Q = P + Nn*(W*off)[:, None]
        i = rs.randint(0, 6)
        while i < len(P)-8:
            l = rs.randint(7, 20)
            bark.append(ribbon(Q[i:i+l] + rs.randn(2)*2, max(1.6, (off+.2)*11)*(w0+w1)/(w0+w1+10), (.4, .4)))
            i += l + rs.randint(3, 9)
    c.add(bark, MIST if hi else SHEEN)

def branch(side):
    def M(P): return np.array(P, float)*[-side, 1]
    def B(pts, w0, w1): limb(smooth(M(pts), 30, False), w0, w1)
    B([(-1215, 118), (-1040, 232), (-880, 300), (-730, 352), (-580, 350), (-440, 372), (-330, 440), (-278, 505)], 58, 15)
    B([(-880, 300), (-898, 392), (-866, 438), (-878, 490)], 20, 3)
    B([(-440, 372), (-392, 322), (-396, 268), (-364, 236)], 19, 3)
    B([(-398, 296), (-340, 300), (-312, 274)], 10, 3)
    for x, y, a in ((-362, 232, -.9), (-310, 272, -.3), (-878, 492, 1.8), (-276, 508, 1.1)):
        for da in (-.55, .5):
            p = M((x, y)); q = M((x+math.cos(a+da)*52, y+math.sin(a+da)*52))
            d = q-p; n = np.array([-d[1], d[0]])/np.hypot(*d)
            leaf = np.vstack([bez(p, (p+q)/2+n*19, q, 16), bez(q, (p+q)/2-n*19, p, 16)])
            c.add(ribbon(shut(leaf), 7), INK); c.add(poly(leaf), INK); c.add(ribbon(L(p, q), 3.2, (0, .8)), RIM)

def feet(M, side):
    for hx, hy, back in ((-654, 262, 0), (-570, 222, 1)):
        leg = smooth(M([(hx, hy), (hx+12, hy+50), (hx+8, 346)]), 14, False)
        c.add(ribbon(leg, 37), RIM); c.add(ribbon(leg, 30), INK)
        for i in range(4, len(leg)-2, 4):
            d = leg[i+1]-leg[i-1]; d /= np.hypot(*d); n = np.array([-d[1], d[0]])
            c.add(ribbon(np.array([leg[i]+n*11, leg[i]+d*6, leg[i]-n*11]), 3.6, (.2, .2)), RIM)
        x = hx+8
        for pts in ([(x, 340), (x+40, 326), (x+62, 352), (x+64, 392)], [(x, 344), (x+18, 344), (x+32, 372), (x+28, 406)], [(x, 344), (x-34, 334), (x-52, 362), (x-46, 392)]):
            T = smooth(M(pts), 12, False)
            c.add(ribbon(T, 33, (0, .25)), RIM); c.add(ribbon(T, 24, (0, .25)), INK)
            for i in range(5, len(T)-10, 5):
                d = T[i+1]-T[i-1]; d /= np.hypot(*d); n = np.array([-d[1], d[0]])
                c.add(ribbon(np.array([T[i]+n*8, T[i]+d*4, T[i]-n*8]), 2.8, (.2, .2)), RIM)
            claw = bez(T[-6], 2*T[-1]-T[-8], T[-1] + [-side*-10, 30], 14)
            c.add(ribbon(claw, 21, (0, .9)), RIM); c.add(ribbon(claw, 14, (0, .9)), INK); c.add(ribbon(claw[2:10], 2.6, (.3, .5)), MINT)

# ---------------- keys hanging from the branches ----------------
def key(x, y, s, tilt):
    T = lambda P: rot(P, tilt, s, x, y)
    parts = []
    bow = []
    for dx, dy in ((0, -.34), (-.25, 0), (.25, 0), (0, .16)):
        a = np.linspace(0, 2*math.pi, 40); bow.append(T(np.c_[dx+.21*np.cos(a), .42+dy+.21*np.sin(a)]))
    shank = T(L((0, .68), (0, 2.05), 20))
    teeth = [T(L((0, v), (.36, v), 8)) for v in (1.72, 2.0)] + [T(L((.36, 1.72), (.36, 1.86), 6))]
    col = [T(L((-.15, v), (.15, v), 8)) for v in (.78, .9)]
    for P in bow + [shank] + teeth + col: c.add(ribbon(P, s*.17, jit=0), INK)
    for P in bow + [shank] + teeth + col: c.add(ribbon(P, s*.085, jit=0), MINT)
    c.add(dot(*T([(0, .42)])[0], s*.11), INK); c.add(dot(*T([(0, .42)])[0], s*.06), MINT)

for side in (-1, 1):
    crow(side)
for side in (-1, 1):
    hx, hy = side*318, 455
    cord = bez((hx, hy-8), (hx+side*14, hy+50), (hx, hy+104), 20)
    c.add(ribbon(cord, 11), INK); c.add(ribbon(cord, 4.5), MINT)
    key(hx, hy+88, 112, side*.07)

# ---------------- moons, waxing to waning, under the reading ----------------
def moon(x, y, R, ph):
    c.add(dot(x, y, R+17), INK); c.add(circle(x, y, R+9, 3), RIM)
    if ph == 0:
        c.add(dot(x, y, R), MINT)
        for dx, dy, r in ((-.3, -.25, .24), (.32, .1, .17), (-.1, .42, .13), (.22, -.42, .1)):
            c.add(circle(x+dx*R, y+dy*R, r*R, 3), BG)
        c.add([ribbon(np.c_[x+q*R*np.cos(np.linspace(-.7, 1.6, 30)), y+q*R*np.sin(np.linspace(-.7, 1.6, 30))], 3.2, (.3, .3)) for q in (.9, .8, .7)], BG)
        return
    sg = 1 if ph < 0 else -1          # lit side
    k = {1: 0., 2: .58}[abs(ph)]      # terminator bulge: quarter, crescent
    t = np.linspace(-math.pi/2, math.pi/2, 40)
    lit = np.vstack([np.c_[sg*R*np.cos(t), R*np.sin(t)], np.c_[sg*k*R*np.cos(t[::-1]), R*np.sin(t[::-1])]]) + [x, y]
    c.add(poly(lit), MINT); c.add(circle(x, y, R, 3), MINT)
    c.add([ribbon(np.c_[x+sg*q*R*np.cos(t[6:-6]), y+R*.94*np.sin(t[6:-6])], 2.8, (.3, .3)) for q in (k+(1-k)*.4, k+(1-k)*.16)], BG)

for i, ph in enumerate((-2, -1, 0, 1, 2)):
    a = math.pi/2 - (i-2)*.214
    moon(560*math.cos(a), 560*math.sin(a), 52 if ph == 0 else 40, ph)

# ---------------- candles on a crescent ----------------
def candle(x, top, base, w, s):
    fy = top - 16
    c.add([ribbon(L((x+math.cos(a)*s*.62, fy-s*.5+math.sin(a)*s*.62), (x+math.cos(a)*s*(1.12 if i % 2 else .92), fy-s*.5+math.sin(a)*s*(1.12 if i % 2 else .92)), 8), 5, (0, .8))
           for i, a in enumerate(np.arange(22)*math.pi/11 + .14)], MINT)
    fl = smooth([(0, -1.05), (.12, -.74), (.27, -.42), (.20, -.10), (0, 0), (-.20, -.10), (-.26, -.40), (-.09, -.70)], 10, True)*s + [x, fy]
    c.add(ribbon(shut(fl), 13), INK); c.add(poly(fl), MINT)
    inner = (fl - [x, fy-s*.04])*.52 + [x, fy-s*.04]
    c.add(poly(inner), MIST); c.add(dot(x, fy-s*.17, s*.09), INK)
    c.add(ribbon(L((x, fy-4), (x+3, top+6)), 7), INK)
    body = np.array([(x-w/2, top), (x+w/2, top), (x+w/2+3, base), (x-w/2-3, base)])
    c.add(ribbon(shut(body), 13), INK); c.add(poly(body), MINT)
    c.add([ribbon(L((x+w*(.46-j*.11), top+8), (x+w*(.46-j*.11), base-4), 16), w*(.085-j*.012), (.1, .05)) for j in range(5)], DEEP)
    c.add(ribbon(L((x-w*.34, top+30), (x-w*.34, base-10), 16), w*.035, (.3, .3)), MIST)
    drip = smooth([(x-w/2-5, top-6), (x-w*.18, top+4), (x+w*.2, top-3), (x+w/2+5, top-6), (x+w/2+6, top+30), (x+w*.34, top+18), (x+w*.2, top+22), (x+w*.08, top+10), (x-w*.08, top+20), (x-w*.16, top+66), (x-w*.3, top+68), (x-w*.34, top+22), (x-w/2-6, top+26)], 6, True)
    c.add(ribbon(shut(drip), 7), INK); c.add(poly(drip), MINT)

candle(-108, 930, 1070, 58, 62)
candle(108, 945, 1070, 58, 62)
candle(0, 850, 1085, 76, 86)
a = np.linspace(math.radians(12), math.radians(168), 60)
dish = np.vstack([np.c_[215*np.cos(a), 1062+88*np.sin(a)], np.c_[215*np.cos(a[::-1]), 1066+30*np.sin(a[::-1])]])
c.add(ribbon(shut(dish), 16), INK); c.add(poly(dish), MINT)
for q in (.34, .56, .76):
    b = a[6:-6]
    c.add(ribbon(np.c_[215*(1-q*.04)*np.cos(b), 1066+(30+58*q)*np.sin(b)], 3+5*q, (.3, .3)), DEEP)

# ---------------- stars ----------------
def spark(x, y, r):
    c.add(star(x, y, r+9, 4, .3), INK); c.add(star(x, y, r, 4, .2), MINT)
for x, y, r in ((300, -590, 30), (390, -500, 15), (215, -440, 19), (115, -395, 10), (880, 395, 24), (420, 690, 30), (330, 800, 16), (505, 590, 13), (240, 700, 11), (1180, 0, 0)):
    if r:
        for s in (-1, 1): spark(s*x, y, r)
spark(0, -420, 22)
for x, y in ((250, -530), (360, -660), (170, -370), (460, 660), (270, 850), (940, 340), (60, -480)):
    for s in (-1, 1): c.add(dot(s*x, y, 6), MINT)

# ---------------- border: ink band of moons and eyes between ruled lines ----------------
c.add([poly(np.vstack([edge(k, [-1024, 1024], 0), edge(k, [1024-112, -1024+112], 112)])) for k in range(4)], INK)
c.add(frame(14, 8) + frame(108, 6), MINT)
c.add(frame(29, 3) + frame(95, 3), RIM)
c.add(frame(132, 9), INK); c.add(frame(148, 3), MINT)
light, mid = [], []
n = 15
for k in range(4):
    for i in range(n):
        s = -888 + 1776*i/(n-1)
        P = lambda q: edge(k, s + np.asarray(q, float)[:, 0], 62 - np.asarray(q, float)[:, 1])
        if i % 2 == 0:  # small watching eye
            al = np.vstack([smooth([(-36, 0), (-18, -15), (0, -19), (18, -15), (36, 0)], 6), smooth([(36, 0), (18, 13), (0, 17), (-18, 13), (-36, 0)], 6)])
            light.append(poly(P(al)))
            p = edge(k, s, 62)[0]; mid.append((p, i))
        else:           # crescent horns
            t = np.linspace(math.radians(35), math.radians(325), 30)
            outer = np.c_[21*np.cos(t), 21*np.sin(t)]
            inner = np.c_[9 + 17*np.cos(t[::-1]), 17*np.sin(t[::-1])]
            light.append(poly(P(np.vstack([outer, inner]))))
        if i < n-1:
            light.append(dot(*edge(k, s+1776/(n-1)/2, 62)[0], 5.5))
            for o in (-1, 1):
                light.append(ribbon(edge(k, s + 1776/(n-1)/2 + np.array([0, 0]), np.array([62+o*13, 62+o*27]))if False else L(edge(k, s+1776/(n-1)/2, 62+o*12)[0], edge(k, s+1776/(n-1)/2, 62+o*25)[0], 6), 4, (0, .8)))
c.add(light, MINT)
for p, i in mid:
    c.add(dot(*p, 13.5), BG); c.add(dot(*p, 6.5), INK)
c.save(300)

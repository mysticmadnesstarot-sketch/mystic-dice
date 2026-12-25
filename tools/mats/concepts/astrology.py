"""ASTROLOGY altar mat: an illustrated, engraved zodiac wheel.
All figures and sign glyphs are drawn here as point lists. Violet ground, periwinkle/silver, turquoise."""
from lib import *
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, binary_dilation
import lib

# compact paths (half-unit grid, redundant points dropped) to keep the SVG small
def _rdp(P, eps):
    keep = np.zeros(len(P), bool); keep[[0, -1]] = True; st = [(0, len(P)-1)]
    while st:
        a, b = st.pop()
        if b-a < 2: continue
        v = P[b]-P[a]; Q = P[a+1:b]-P[a]; L = math.hypot(*v)
        d = np.abs(Q[:, 0]*v[1]-Q[:, 1]*v[0])/L if L > 1e-6 else np.hypot(*Q.T)
        i = int(d.argmax())
        if d[i] > eps:
            m = a+1+i; keep[m] = True; st += [(a, m), (m, b)]
    return P[keep]
def poly(P, close=True):
    P = np.asarray(P, float)
    if len(P) > 4:
        m = len(P)//2; P = np.vstack([_rdp(P[:m+1], .65), _rdp(P[m:], .65)[1:]])
    Q = np.round(P*2).astype(int); d = np.diff(Q, axis=0)
    out = 'M%d %dl' % tuple(Q[0]) + ' '.join('%d %d' % (a, b) for a, b in d if a or b)
    return out.replace(' -', '-') + ('z' if close else '')
lib.poly = poly

BG = '#231a48'; PALE = '#e9e6f8'; MID = '#8f88cf'; DIM = '#5d549e'; ACC = '#45c2bd'; INK = BG
TAU = 2*math.pi

# ------------------------------------------------------------------ figure kit (local coords about +-100)
FIG = []          # ops of the figure being drawn
def closed(pts, n=8):
    return smooth(pts, n, True)
def part(pts, col=PALE, ang=.6, sharp=False, sh=1.0, out=4.2, sp=6.2):
    FIG.append(('part', np.asarray(pts, float) if sharp else closed(pts), col, ang, sh, out, sp))
def spine(pts, rad, n=10):
    pts = np.asarray(pts, float); C = smooth(pts, n)
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]
    sc = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]
    R = np.interp(sc/sc[-1], np.linspace(0, 1, len(rad)) if len(rad) != len(pts) else s/s[-1], rad)
    T = np.gradient(C, axis=0); T /= np.hypot(*T.T)[:, None]+1e-9
    return C, R, T, np.c_[-T[:, 1], T[:, 0]]
def tube(pts, rad, col=PALE, bands=True, sh=1.0, out=4.0, sp=6.0, caps=True):
    C, R, T, Nn = spine(pts, rad)
    L = C+Nn*R[:, None]; Rr = C-Nn*R[:, None]
    def cap(i, sgn):
        a = np.linspace(0, math.pi, 9)[1:-1]
        return np.array([C[i]+R[i]*(math.cos(t)*Nn[i]*sgn + math.sin(t)*T[i]*sgn) for t in a])
    P = np.vstack([L, cap(-1, 1), Rr[::-1], cap(0, -1)]) if caps else np.vstack([L, Rr[::-1]])
    FIG.append(('tube', P, col, (C, R, T, Nn) if bands else None, sh, out, sp))
def line(pts, w=3.6, col=INK, tp=(.2, .4), sm=True):
    FIG.append(('line', smooth(pts, 10) if sm else np.asarray(pts, float), col, w, tp))
def disc(x, y, r, col=INK):
    FIG.append(('disc', np.array([[x, y]], float), col, r))
def ring(x, y, r, w=3, col=INK):
    a = np.linspace(0, TAU, 40); line(np.c_[x+r*np.cos(a), y+r*np.sin(a)], w, col, (0, 0), False)
def sparkle(x, y, r, col=PALE):
    a = np.arange(8)*math.pi/4; rr = np.where(np.arange(8) % 2 == 0, r, r*.2)
    FIG.append(('flat', np.c_[x+rr*np.cos(a), y+rr*np.sin(a)], col))
def flat(pts, col, sm=True):
    FIG.append(('flat', closed(pts) if sm else np.asarray(pts, float), col))
def eye(x, y, w, h, a=0, iris=ACC):
    t = np.linspace(0, 1, 16); c_, s_ = math.cos(a), math.sin(a)
    R = lambda P: np.c_[x+P[:, 0]*c_-P[:, 1]*s_, y+P[:, 0]*s_+P[:, 1]*c_]
    up = np.c_[-w+2*w*t, -h*np.sin(math.pi*t)]; lo = np.c_[-w+2*w*t, h*.75*np.sin(math.pi*t)]
    FIG.append(('flat', R(np.vstack([up, lo[::-1]])), PALE))
    disc(x, y, h*.78, iris); disc(x, y, h*.40, INK); disc(x-h*.2, y-h*.25, h*.14, PALE)
    line(R(up), 3.4, sm=False, tp=(.1, .1)); line(R(lo), 2.0, sm=False)
    line(R(up+[0, -h*.55]), 1.8, sm=False, tp=(.4, .4))

# ------------------------------------------------------------------ the twelve
def aries():
    # far legs, leaping
    tube([(22,22),(52,40),(46,64),(58,80)], [13,8,5,5], MID)
    tube([(-48,22),(-72,48),(-62,68),(-78,88)], [15,9,5,5], MID)
    tube([(-62,-6),(-84,-18),(-90,-36)], [10,8,2])
    # body and neck
    tube([(-56,8),(-30,2),(6,10),(26,4)], [28,36,34,30], sh=.9)
    tube([(14,6),(34,-18),(42,-38)], [27,20,18])
    # fleece curls
    rs = np.random.RandomState(2)
    for gx in range(-72, 40, 13):
        for gy in range(-22, 40, 12):
            x = gx+rs.uniform(-3, 3)+(gy//12 % 2)*6; y = gy+rs.uniform(-3, 3)
            if ((x+20)/58)**2+((y-8)/27)**2 < 1:
                a = np.linspace(.2, 4.4, 14); r = 6.2*(1-a/9)
                line(np.c_[x+r*np.cos(a), y+r*np.sin(a)], 2.6, sm=False)
    # near legs
    tube([(20,26),(34,54),(62,50),(78,66)], [15,9,6,5.5])
    tube([(-42,28),(-44,54),(-24,70),(-30,92)], [18,10,6,5.5])
    for x, y, a in ((80,69,.7), (-31,95,1.8), (59,83,.7), (-80,91,2.0)):
        u = np.array([math.cos(a), math.sin(a)]); v = np.array([-u[1], u[0]]); p = np.array([x, y])
        flat([p-v*7-u*3, p+v*7-u*3, p+v*5+u*9, p-v*5+u*9], ACC, False)
    # head
    tube([(38,-44),(56,-38),(72,-20),(80,-6)], [21,18,12,9])
    eye(56,-38, 8, 5, .6)
    line([(73,-11),(79,-10),(84,-13)], 3); line([(70,0),(78,3),(86,-1)], 2.6); disc(83,-9, 2.2)
    # curled horn
    t = np.linspace(0, 1, 40); a = -.5-t*5.6; r = 34*(1-.64*t)
    P = np.c_[36+r*np.cos(a), -42+r*np.sin(a)]
    tube(P[::3], [13,11,8,2], ACC, sp=5.4)
    sparkle(68,-72, 12); sparkle(-40,-52, 9)

def taurus():
    # shoulders
    part([(-78,92),(-66,42),(-34,18),(34,18),(66,42),(78,92),(40,82),(0,96),(-40,82)], MID, 1.3)
    # horns
    for s in (-1, 1):
        tube([(s*26,-42),(s*62,-44),(s*82,-64),(s*72,-94)], [14,11,7,1], ACC, sp=5.4)
        for k in (38, 46, 54):
            line([(s*k,-56),(s*(k+4),-44),(s*k,-33)], 2.4)
        # ears
        part([(s*30,-28),(s*58,-30),(s*80,-16),(s*58,-6),(s*32,-10)], PALE, s*.5)
        flat([(s*42,-21),(s*58,-22),(s*70,-16),(s*56,-12),(s*42,-14)], MID)
    # head
    part([(-38,-40),(0,-50),(38,-40),(44,-10),(30,22),(27,52),(30,68),(18,82),(0,85),(-18,82),(-30,68),(-27,52),(-30,22),(-44,-10)], PALE, .12, sh=1.1)
    # forehead curls
    for x, y, d in ((-20,-40,1),(-7,-45,1),(7,-45,-1),(20,-40,-1),(-12,-33,-1),(12,-33,1),(0,-36,1)):
        a = np.linspace(0, 5, 18); r = 8*(1-a/7)
        line(np.c_[x+d*r*np.cos(a), y+r*np.sin(a)], 2.8, sm=False)
    for s in (-1, 1):
        eye(s*23,-6, 11, 7, s*.22)
        line([(s*8,-16),(s*24,-22),(s*40,-12)], 4)
        line([(s*30,4),(s*20,26),(s*18,48)], 2.6)
    part([(-24,54),(0,47),(24,54),(27,68),(15,79),(0,81),(-15,79),(-27,68)], MID, 0, sh=.8)
    for s in (-1, 1): flat([(s*9,64),(s*13,58),(s*19,61),(s*17,69),(s*12,70)], INK)
    a = np.linspace(-.35, math.pi+.35, 30); line(np.c_[13*np.cos(a), 78+15*np.sin(a)], 5.5, ACC, (0, 0), False)
    # garland of blossoms over the neck
    for x, y in ((-62,58),(-48,74),(-30,87),(30,87),(48,74),(62,58)):
        for i in range(5):
            a = i*TAU/5+x; disc(x+7*math.cos(a), y+7*math.sin(a), 5.6, PALE)
        disc(x, y, 4.4, ACC)
    sparkle(0,-76, 13, ACC)

FACE = [(-8,-52),(8,-44),(17,-28),(16,-19),(22,-10),(31,1),(27,6),(19,6),(22,12),(16,16),(20,21),(14,26),(19,34),(12,43),(-2,44),(-8,52),(-7,66),(1,82),(-36,84),(-30,60),(-36,40),(-50,14),(-50,-18),(-34,-46)]
def profile(x, y, s, d, hair, seed, closed_eye=False):
    T = lambda P: np.asarray(P, float)*[d*s, s]+[x, y]
    part(T(FACE), PALE, d*.9, sh=.8, sp=5.8)
    line(T([(1,-16),(8,-19),(14,-15)]), 2.6*s+1)
    if closed_eye:
        line(T([(2,-10),(8,-7),(14,-10)]), 3.2)
        for k in (3, 7, 11): line(T([(k,-8),(k+1,-4)]), 1.6, tp=(0, .6))
    else:
        eye(*T([(8,-9)])[0], 7*s, 4.4*s, 0)
    line(T([(20,11.5),(14,12),(9,10)]), 2.4)
    flat(T([(21,8),(18,5),(12,10),(18,12)]), ACC); flat(T([(19,14),(12,13),(14,19),(19,18)]), ACC)
    line(T([(20,2),(17,3)]), 2.2)
    # ear
    line(T([(-18,-6),(-13,-10),(-9,-3),(-12,9),(-18,12)]), 2.8)
    # hair locks
    rs = np.random.RandomState(seed)
    for i, (P, R) in enumerate(hair):
        tube(T(P), np.array(R)*s, ACC if i % 3 == 1 else MID, False, sp=5)
        C, Rr, Tn, Nn = spine(T(P), np.array(R)*s)
        for o in (-.45, .1, .55):
            line(C+Nn*(Rr*o)[:, None], 2.3, tp=(.15, .5), sm=False)

def gemini():
    for d, x, seed in ((1,-44,1), (-1,44,2)):
        hair = [([(-20,-50),(-52,-30),(-58,10),(-44,44),(-58,72)], [12,17,15,10,1]),
                ([(-6,-57),(-38,-52),(-60,-20),(-66,24),(-54,48)], [8,12,11,8,1]),
                ([(6,-52),(-16,-60),(-42,-42),(-40,-10),(-28,8)], [7,12,11,7,1])]
        profile(x, 0, 1.0, d, hair, seed, closed_eye=(d < 0))
    sparkle(0,-58, 20, PALE); sparkle(0,-92, 10, ACC); sparkle(0,48, 12, ACC)
    for y in (-30, 66, 82): disc(0, y, 3.2, PALE)
    ring(0,-58, 26, 2.4, ACC)

def cancer():
    for s in (-1, 1):
        for k, (a, b, c_) in enumerate((((34,4),(66,-4),(86,20)), ((34,16),(68,20),(82,50)), ((28,28),(56,44),(64,76)), ((18,36),(34,60),(34,88)))):
            tube([(s*a[0],a[1]),(s*b[0],b[1])], [8.5,7.5], PALE)
            tube([(s*b[0],b[1]),(s*(c_[0]+b[0])/2+s*4,(b[1]+c_[1])/2),(s*c_[0],c_[1])], [7,5,1], MID)
        tube([(s*30,-6),(s*62,-28),(s*58,-48)], [11,12,13])
        # pincer
        part([(s*44,-44),(s*76,-52),(s*86,-74),(s*76,-94),(s*58,-99),(s*66,-86),(s*62,-72),(s*52,-66),(s*36,-60)], PALE, s*.8, sh=1.1)
        part([(s*38,-58),(s*26,-70),(s*30,-88),(s*46,-98),(s*40,-84),(s*44,-74),(s*54,-66)], ACC, s*.3)
        tube([(s*13,-18),(s*17,-38)], [4,3.5], MID); disc(s*18,-42, 7.5, PALE); disc(s*18,-43, 4, INK)
    part([(-46,-4),(-34,-22),(-12,-26),(0,-22),(12,-26),(34,-22),(46,-4),(38,28),(18,44),(0,47),(-18,44),(-38,28)], PALE, .05, sh=1.25)
    line([(-30,-6),(-12,8),(0,4),(12,8),(30,-6)], 3.2)
    line([(-22,28),(0,20),(22,28)], 2.8)
    # moon on the shell
    a = np.linspace(0, TAU, 30); disc(0,-6, 10, ACC); disc(5,-9, 8.5, PALE)
    for x, y in ((-30,10),(30,10),(-24,-12),(24,-12),(0,32),(-12,36),(12,36)): disc(x, y, 2.8)

def leo():
    for ringn, (n, r0, r1, col, off) in enumerate(((18,48,98,MID,0), (16,40,82,ACC,.5), (15,34,66,PALE,0))):
        for i in range(n):
            a = TAU*(i+off)/n-math.pi/2
            sw = .30 if math.cos(a) > 0 else -.30
            Ln = r1*(1+.10*max(0, math.sin(a)))
            P = [(math.cos(a-sw*.3)*r0*.5, math.sin(a-sw*.3)*r0*.5+4), (math.cos(a)*r0*1.08, math.sin(a)*r0*1.08+4), (math.cos(a+sw*.25)*(r0+Ln)/1.9, math.sin(a+sw*.25)*(r0+Ln)/1.9+5), (math.cos(a+sw)*Ln, math.sin(a+sw)*Ln+5)]
            tube(P, [11,13,9,.6], col, False, out=3.6, sp=5)
            C, R, T, Nn = spine(P, [11,13,9,.6])
            for o in (-.35, .3): line((C+Nn*(R*o)[:, None])[8:], 2.2, sm=False, tp=(.3, .4))
    for s in (-1, 1):
        part([(s*22,-38),(s*40,-56),(s*54,-42),(s*44,-22)], PALE, s); flat([(s*32,-39),(s*41,-47),(s*47,-40),(s*40,-30)], INK)
    part([(-30,-36),(0,-44),(30,-36),(42,-10),(38,18),(30,40),(14,56),(0,59),(-14,56),(-30,40),(-38,18),(-42,-10)], PALE, .1, sh=1.0)
    for s in (-1, 1):
        eye(s*19,-8, 11.5, 7, s*.3, ACC)
        line([(s*6,-12),(s*16,-22),(s*36,-22)], 4.5)
        line([(s*7,-8),(s*7,12),(s*11,22)], 3)
        line([(s*4,-30),(s*12,-34),(s*24,-33)], 2.2)
        for k in range(3):
            for j in range(3): disc(s*(9+j*6), 33+k*4.6+j*1.4, 1.5)
            line([(s*22,34+k*5),(s*46,30+k*9),(s*64,34+k*14)], 2, PALE, (0, .7))
    flat([(-12,18),(0,15),(12,18),(5,28),(0,31),(-5,28)], INK)
    line([(0,29),(0,39)], 3); line([(-18,42),(-8,45),(0,39),(8,45),(18,42)], 3.4)
    line([(-10,51),(0,53),(10,51)], 2.6)
    sparkle(0,-28, 8, ACC)

def virgo():
    hair = [([(2,-52),(-34,-48),(-54,-10),(-46,34),(-64,66),(-52,96)], [12,19,18,15,11,1]),
            ([(-22,-52),(-58,-34),(-72,8),(-70,44),(-86,66),(-80,86)], [7,11,11,9,6,1]),
            ([(6,-50),(-18,-54),(-40,-30),(-36,6),(-24,22),(-30,48),(-18,80)], [7,13,12,9,9,8,1])]
    profile(-4,-2, 1.02, 1, hair, 3, closed_eye=True)
    # robe
    part([(-48,100),(-40,78),(-14,66),(4,80),(20,72),(32,100)], MID, 1.2)
    # wheat
    def ear(p0, p1, tip):
        line([p0, p1, tip], 3.6, PALE, (0, .2))
        C = smooth(np.array([p1, tip], float), 20)
        d = np.array(tip, float)-p1; d /= np.hypot(*d); n = np.array([-d[1], d[0]])
        for k in range(1, 8):
            q = np.array(p1)+(np.array(tip)-p1)*k/8
            for s in (-1, 1):
                e = q+d*13+n*s*9
                tube([q+n*s*2, q+d*6+n*s*7.5, e], [1,4.6,.6], ACC, False, out=2.2, sp=4.5)
                line([e, e+d*12+n*s*4], 1.6, PALE, (0, .8))
        tube([tip, np.array(tip)+d*14], [3.5,.5], ACC, False, out=2)
    ear((44,94), (48,20), (38,-62))
    ear((38,96), (62,34), (80,-32))
    ear((50,96), (52,50), (64,-74))
    # hand holding the sheaf
    tube([(22,92),(32,66),(44,56)], [11,7,7])
    for k in range(4): tube([(42,52+k*6.5),(54,50+k*7),(60,55+k*7)], [3.8,3.4,2.4])
    line([(36,74),(62,72)], 6, ACC, (.1, .1))
    for x, y in ((-30,-70),(-12,-78),(6,-74)): sparkle(x, y, 8 if x != -12 else 11)

def libra():
    tube([(0,-58),(0,70)], [6,8], PALE)
    for y in (-30, 6, 42): tube([(-11,y),(11,y)], [5,5], ACC)
    part([(-42,92),(-36,80),(-16,76),(-8,62),(8,62),(16,76),(36,80),(42,92)], PALE, .2, sharp=False)
    tube([(-80,-48),(-50,-60),(-20,-50),(0,-54),(20,-50),(50,-60),(80,-48)], [3,5,5,8,5,5,3], PALE)
    disc(0,-54, 14, PALE); ring(0,-54, 14, 3); eye(0,-54, 10, 5.5)
    a = np.linspace(math.pi*1.05, math.pi*1.95, 30); line(np.c_[26*np.cos(a), -58+26*np.sin(a)], 3, ACC, (.1, .1), False)
    sparkle(0,-92, 16, PALE)
    for s in (-1, 1):
        x = s*76
        ring(x,-44, 6, 3, PALE)
        for dx in (-24, 0, 24):
            P = np.array([(x,-40), (x+dx, 24)], float)
            for k in np.linspace(.06, .96, 9):
                q = P[0]+(P[1]-P[0])*k; ring(q[0], q[1], 3.2, 2, PALE)
        a = np.linspace(0, math.pi, 24)
        part(np.vstack([np.c_[x-30*np.cos(a), 26+24*np.sin(a)]]), PALE, .1, sharp=True, sh=1.2)
        line([(x-30,26),(x+30,26)], 6, ACC, (0, 0))
        disc(x, 54, 4.5, ACC)
    # feather weighed against a heart of stars
    tube([(-92,20),(-76,8),(-62,4),(-52,-6)], [1,8,6,.5], ACC, False, out=2.5)
    line([(-94,22),(-52,-6)], 2.2)
    sparkle(76,8, 15, ACC); disc(64,18, 3.5, PALE); disc(90,16, 3, PALE)

def scorpio():
    for s in (-1, 1):
        for k, (a, b, c_) in enumerate((((14,-4),(42,-16),(58,2)), ((14,9),(46,8),(60,30)), ((13,22),(40,32),(48,58)))):
            tube([(s*a[0],a[1]),(s*b[0],b[1])], [6,5.5], MID)
            tube([(s*b[0],b[1]),(s*(b[0]+c_[0])/2+s*5,(b[1]+c_[1])/2-2),(s*c_[0],c_[1])], [5,3.6,.8], PALE)
        tube([(s*14,-22),(s*46,-36),(s*56,-56)], [8,8,7], PALE)
        part([(s*46,-52),(s*66,-54),(s*76,-70),(s*70,-88),(s*52,-98),(s*60,-84),(s*56,-74),(s*48,-72),(s*40,-62)], PALE, s*.8, sh=1.2)
        part([(s*44,-62),(s*34,-72),(s*36,-86),(s*46,-96),(s*44,-82),(s*50,-72)], ACC, s*.4)
    part([(-18,-26),(0,-34),(18,-26),(17,-6),(0,0),(-17,-6)], PALE, .1, sh=1.2)
    for k, (y, w) in enumerate(((0,19),(11,20),(22,19),(33,16))):
        part([(-w,y-5),(0,y-1),(w,y-5),(w-3,y+8),(0,y+12),(-w+3,y+8)], PALE, .05, sh=1.1, out=3.4)
    # tail curls up and over
    T = [(0,48),(8,66),(28,80),(54,82),(76,68),(86,46),(84,24),(74,10)]
    R = [11,10.5,10,9.5,9,8.5,8,7]
    C = smooth(T, 10)
    for k in range(0, len(C)-2, 11):
        i, j = k, min(k+13, len(C)-1)
        r = np.interp(k/len(C), [0,1], [12,8])
        tube([C[i], C[(i+j)//2], C[j]], [r*.75, r, r*.7], PALE, False, out=3.4)
    tube([(74,8),(68,-4),(66,-12)], [8,11,7], ACC)
    tube([(66,-14),(70,-28),(82,-34)], [5,3.5,.4], ACC, out=3)
    for s in (-1, 1): disc(s*6,-22, 4); disc(s*6,-23, 1.5, ACC)
    for x, y in ((-60,62),(-42,82),(-72,82)): sparkle(x, y, 12 if y < 70 else 8, ACC)

def sagittarius():
    # far legs + tail
    tube([(30,30),(58,46),(52,68),(62,86)], [11,7,4.5,4], MID)
    tube([(-44,30),(-56,58),(-48,72),(-56,92)], [13,7,4.5,4], MID)
    for k, (dy, ex) in enumerate(((0,-98),(10,-92),(-9,-90),(18,-80))):
        tube([(-58,14),(-78,4+dy),(-86,28+dy),(ex,56+dy)], [6,9,6,.5], ACC if k % 2 else MID, False, out=2.6)
    # horse body
    tube([(-48,22),(-22,24),(8,26),(28,20)], [27,24,23,25], PALE)
    tube([(26,26),(50,50),(78,40),(84,60)], [13,7.5,5,4.5])
    tube([(-48,30),(-32,56),(-44,72),(-28,92)], [16,8,5,4.5])
    for x, y in ((86,64),(-26,95),(63,90),(-57,95)):
        flat([(x-7,y-4),(x+5,y-5),(x+9,y+6),(x-7,y+6)], ACC, False)
    # torso
    tube([(24,16),(20,-8),(18,-30)], [20,13,18], PALE)
    line([(2,8),(18,16),(40,6)], 5, ACC); line([(4,15),(20,23),(40,14)], 2.6)
    line([(19,-30),(20,-18),(18,-8)], 2.4)
    # drawing arm (far), then a head in profile with hair streaming back
    tube([(10,-28),(-22,-14),(-14,-30),(6,-32)], [9,7,6,4.5], MID)
    for i, P in enumerate(([(20,-90),(-2,-94),(-18,-78),(-22,-60),(-40,-52)], [(12,-86),(-10,-84),(-26,-90),(-46,-76)], [(10,-76),(-2,-66),(-4,-54),(-18,-46)])):
        tube(P, [6,10,8,5,.5][:len(P)], ACC if i != 1 else MID, False, out=2.6)
    H = lambda P: np.asarray(P, float)*.43+[19,-69]
    part(H(FACE), PALE, .9, sh=.5, out=3.4)
    line(H([(-2,-15),(8,-20),(17,-14)]), 3.4)
    line(H([(1,-7),(8,-10),(14,-7)]), 2.6); disc(*H([(9,-5)])[0], 2.3)
    line(H([(20,13),(13,14),(8,11)]), 2.6)
    tube([(28,-88),(14,-94),(0,-86),(-4,-70),(6,-60)], [3,8,9,7,.5], ACC, False, out=2.6)
    line([(2,-83),(14,-86),(28,-83)], 3.6, PALE)
    # bow arm, bow, arrow (aimed up and right)
    u = np.array([.955,-.30]); v = np.array([.30,.955]); g = np.array([64,-50], float)
    bow = [g-v*56-u*20, g-v*46-u*6, g-v*22+u*2, g, g+v*22+u*2, g+v*46-u*6, g+v*56-u*20]
    nock = np.array([6,-32], float)
    line([bow[0], nock, bow[-1]], 2.2, PALE, (0, 0), False)
    tube(bow, [1.5,4,5.5,6.5,5.5,4,1.5], ACC, out=3)
    tube([(26,-27),(44,-36),(g[0],g[1])], [9,7,4.5])
    d = g-nock; d /= np.hypot(*d); n = np.array([-d[1], d[0]])
    tip = g+d*34
    line([nock-d*6, tip], 4.4, PALE, (0, 0), False)
    flat([tip+d*18, tip+n*9-d*3, tip+d*3, tip-n*9-d*3], PALE, False)
    for k in (0, 7, 14):
        for s in (-1, 1): line([nock+d*k, nock+d*(k-9)+n*s*9], 3, ACC, (0, .5), False)
    sparkle(-60,-20, 9); sparkle(64,4, 7)

def capricorn():
    # fish tail: coils round and ends in a fluke
    T = [(6,6),(-20,34),(-18,66),(10,84),(46,80),(64,56),(52,36),(32,40)]
    R = [30,27,23,18,14,10,7,5]
    tube(T, R, ACC, False, out=4)
    C, Rr, Tn, Nn = spine(T, R)
    step = 0
    for i in range(3, len(C)-4, 4):
        step += 1
        for o in ([-.6, 0, .6] if step % 2 else [-.3, .3]):
            p = C[i]+Nn[i]*Rr[i]*o; w = Rr[i]*.34
            line([p-Nn[i]*w, p+Tn[i]*w*1.25, p+Nn[i]*w], 2.6, INK, (.15, .15))
    for s, P in enumerate(([(34,40),(22,20),(-4,14),(2,30),(18,36)], [(34,42),(34,20),(48,6),(58,20),(42,32)])):
        part(P, PALE if s else MID, 1.0)
        for q in P[1:4]: line([(34,41), q], 2)
    # chest, neck, head
    tube([(4,14),(18,-10),(26,-42)], [31,24,15], PALE)
    for k in range(7):
        x, y = 2+k*4.5, 24-k*9
        line([(x,y),(x+6,y+9),(x+4,y+17)], 2.6)
    tube([(20,-54),(40,-54),(58,-38),(68,-26)], [17,15,10,7.5])
    eye(36,-55, 7.5, 4.6, .5)
    disc(70,-29, 2.2); line([(60,-22),(68,-18),(76,-23)], 2.6)
    tube([(56,-20),(58,-6),(50,6)], [5,4,.5], PALE, False, out=2.6)
    # horns sweeping back, and ear
    for o, col in (((8,-6), MID), ((0,0), ACC)):
        P = [(26+o[0],-68+o[1]),(8+o[0],-90+o[1]),(-22+o[0],-92+o[1]),(-48+o[0],-72+o[1]),(-54+o[0],-50+o[1])]
        tube(P, [9,8,6,4,.6], col, sp=5)
        C2, R2_, T2, N2 = spine(P, [9,8,6,4,.6])
        for i in range(5, len(C2)-6, 5): line([C2[i]+N2[i]*R2_[i], C2[i]+T2[i]*3, C2[i]-N2[i]*R2_[i]], 2.4)
    part([(22,-58),(0,-60),(-18,-48),(2,-44),(20,-48)], PALE, .3)
    # forelegs, folded and reaching
    tube([(20,-2),(48,10),(70,-2),(80,12)], [11,7,5,4.5])
    tube([(10,6),(40,28),(68,20),(72,34)], [10,6.5,4.5,4], MID)
    for x, y in ((81,15),(73,37)): flat([(x-6,y-3),(x+6,y-4),(x+8,y+8),(x-5,y+8)], ACC, False)
    # sea
    for k, y in enumerate((72, 88)):
        x = np.linspace(-84, -34, 40) if k == 0 else np.linspace(-72, 82, 90)
        line(np.c_[x, y+5*np.sin(x/8.5)], 3.4, PALE, (.2, .2), False)
    sparkle(-52,-8, 13); sparkle(-68,24, 7, ACC)

def aquarius():
    hair = [([(2,-52),(-30,-52),(-52,-24),(-56,8),(-80,18),(-92,6)], [10,15,14,10,7,1]),
            ([(-12,-56),(-46,-56),(-70,-36),(-92,-40)], [7,11,8,1]),
            ([(6,-50),(-16,-52),(-34,-30),(-30,-4),(-46,30),(-70,40)], [6,11,9,8,6,1])]
    # torso under head
    part([(-70,96),(-60,44),(-36,30),(-14,38),(0,58),(-6,96)], MID, 1.0)
    for x in (-52,-38,-24): line([(x,46),(x+6,68),(x+2,94)], 3)
    profile(-30,-22, .82, 1, hair, 4)
    # water first so the jar lip sits over it
    streams = ([(70,3),(84,26),(68,48),(80,70),(70,96)], [(64,7),(68,30),(46,52),(50,74),(32,96)], [(74,-1),(96,22),(92,48),(102,72),(96,92)])
    for i, P in enumerate(streams):
        tube(P, [6,9,10,11,9], ACC if i == 0 else (MID if i == 1 else ACC), False, out=3)
        C, R, T, Nn = spine(P, [6,9,10,11,9])
        for o in (-.45, .05, .5): line(C+Nn*(R*o)[:, None], 2.4, PALE if o < .1 else INK, (.2, .3), False)
    for x, y in ((40,94),(74,86),(46,66),(80,4)): disc(x, y, 3.6, PALE)
    # amphora, tipped
    a = 2.02; J = lambda P: rot(P, a, 1.0, 39, -31)
    for s in (-1, 1):
        tube(J([(s*11,-38),(s*32,-34),(s*27,-10)]), [4.5,4.5,4.5], PALE)
    part(J([(-11,-42),(11,-42),(9,-30),(22,-18),(28,2),(20,28),(8,40),(-8,40),(-20,28),(-28,2),(-22,-18),(-9,-30)]), PALE, a+.2, sh=1.35)
    tube(J([(-15,-45),(15,-45)]), [4.5,4.5], ACC)
    line(J([(-25,-6),(0,-1),(25,-6)]), 3.2); line(J([(-27,8),(0,14),(27,8)]), 3.2)
    x = np.linspace(-24, 24, 40); line(J(np.c_[x, 1+6+3.5*np.sin(x/4)]), 3, ACC, (.1, .1), False)
    # arms
    tube([(-44,46),(-18,60),(22,32),(36,6)], [12,9,6.5,5])
    for k in range(3): tube([(32+k*5,6-k*3),(42+k*5,-6-k*2)], [3.6,2.4])
    sparkle(6,-84, 14); sparkle(48,-70, 9, ACC); sparkle(78,-44, 7)

def pisces():
    def fish(phi, col, fin):
        c_, s_ = math.cos(phi), math.sin(phi)
        R_ = lambda P: np.asarray(P, float) @ np.array([[c_, s_], [-s_, c_]])
        a = np.linspace(-2.75, .05, 9); P = np.c_[57*np.cos(a), 57*np.sin(a)-2]
        rad = [3,9,14,18,22,24,24,20,10]
        # tail and fins
        tail = P[0]
        part(R_([tail+[4,-2], tail+[-20,8], tail+[-22,30], tail+[-4,20], tail+[2,30], tail+[14,26], tail+[8,4]]), fin, 1.2, out=3.2)
        for q in ((-18,24),(-2,18),(8,24)): line(R_([tail+[2,0], tail+q]), 2)
        part(R_([(-30,-68),(-8,-92),(22,-84),(20,-66),(-4,-72)]), fin, .4, out=3.2)
        for q in ((-16,-85),(-2,-87),(12,-84)): line(R_([(q[0]*.6,-68), q]), 2)
        part(R_([(6,-40),(2,-18),(18,-22),(30,-38)]), fin, 1.0, out=3.2)
        tube(R_(P), rad, col, False, out=4, sp=5.5)
        C, Rr, T, Nn = spine(R_(P), rad)
        k = 0
        for i in range(14, len(C)-20, 5):
            k += 1
            for o in ([-.6, 0, .6] if k % 2 else [-.3, .3]):
                p = C[i]+Nn[i]*Rr[i]*o; w = Rr[i]*.3
                line([p-Nn[i]*w, p-T[i]*w*1.2, p+Nn[i]*w], 2.4, INK, (.15, .15))
        i = len(C)-19
        line([C[i]+Nn[i]*Rr[i]*.95, C[i]+T[i]*9, C[i]-Nn[i]*Rr[i]*.95], 3.8)
        e = C[-9]-Nn[-9]*3
        disc(e[0], e[1], 7.5, PALE); ring(e[0], e[1], 7.5, 2.6); disc(e[0], e[1], 3.6)
        line([C[-1]+T[-1]*7, C[-4]+Nn[-4]*4], 3)
    fish(0, PALE, ACC)
    fish(math.pi, MID, ACC)
    line([(62,4),(34,22),(0,0),(-34,-22),(-62,-4)], 2.6, PALE, (0, 0))
    sparkle(0,0, 24); ring(0,0, 14, 2.4, ACC)
    for x, y in ((-80,-70),(80,70),(78,-72),(-78,72)): sparkle(x, y, 9, PALE if x*y > 0 else ACC)

SIGNS = [aries, taurus, gemini, cancer, leo, virgo, libra, scorpio, sagittarius, capricorn, aquarius, pisces]

# ------------------------------------------------------------------ renderer
def raster(P, pad=4):
    lo = np.floor(P.min(0))-pad; hi = np.ceil(P.max(0))+pad
    w, h = int(hi[0]-lo[0])+1, int(hi[1]-lo[1])+1
    im = Image.new('L', (w, h)); ImageDraw.Draw(im).polygon([tuple(p) for p in (P-lo)], fill=255)
    return np.array(im) > 127, lo
def look(A, lo, Q):
    i = np.clip(np.round(Q[:, 1]-lo[1]).astype(int), 0, A.shape[0]-1); j = np.clip(np.round(Q[:, 0]-lo[0]).astype(int), 0, A.shape[1]-1)
    return A[i, j]
def runs(Q, w, mn=3):
    on = w > .7
    e = np.flatnonzero(np.diff(np.r_[0, on.astype(int), 0])); o = []
    for a, b in zip(e[::2], e[1::2]):
        if b-a >= mn:
            ww = w[a:b].copy(); ww[0] *= .3; ww[-1] *= .3; o.append(ribbon(Q[a:b], ww, jit=.04))
    return ''.join(o)
def volume(P, col, sh, sp, ang, sp_info):
    M, lo = raster(P)
    d = distance_transform_edt(M)
    Rm = max(6, min(d.max(), 34))
    q = np.clip(d/Rm, 0, 1); H = gaussian_filter(Rm*np.sqrt(1-(1-q)**2), 2.2)
    gy, gx = np.gradient(H*.95)
    lam = np.clip((gx*.62+gy*.66+.55)/np.sqrt(gx**2+gy**2+1)/1.06, 0, 1)
    tone = np.clip(.90-1.18*lam, 0, .74)*sh
    if col != PALE: tone = np.clip(tone*1.05+.04, 0, .74)
    tone *= (d > 1.2)
    out = []
    if sp_info is not None:      # cross-contour bands round a limb
        C, R, T, Nn = sp_info
        s = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]
        for v in np.arange(sp*.6, s[-1], sp):
            c0 = np.array([np.interp(v, s, C[:, 0]), np.interp(v, s, C[:, 1])]); r = np.interp(v, s, R)
            i = min(np.searchsorted(s, v), len(C)-1)
            u = np.linspace(-1, 1, max(6, int(r*.7)))[:, None]
            Q = c0+Nn[i]*r*u+T[i]*r*.42*(1-u**2)
            out.append(runs(Q, look(tone, lo, Q)*sp*1.05))
    else:
        c_, s_ = math.cos(ang), math.sin(ang)
        ctr = lo+np.array(M.shape[::-1])/2; ext = math.hypot(*M.shape)/2
        u = np.arange(-ext, ext, 4.0)
        for v in np.arange(-ext, ext, sp):
            Q = ctr+np.c_[u*c_-v*s_, u*s_+v*c_]
            h = look(H, lo, Q)*.55
            Q = Q+np.c_[h*s_, -h*c_]
            out.append(runs(Q, look(tone, lo, Q)*sp))
    return ''.join(out)

def build(fn, cx, cy, S):
    FIG.clear(); fn(); ops = []
    T = lambda P: P*S+[cx, cy]
    for o in FIG:
        k = o[0]
        if k == 'part':
            _, P, col, ang, sh, out, sp = o; ops.append(('part', T(P), col, ang, sh, out*min(1.2, S*.8), sp, None))
        elif k == 'tube':
            _, P, col, info, sh, out, sp = o
            if info is not None: info = (T(info[0]), info[1]*S, info[2], info[3])
            ops.append(('part', T(P), col, .7, sh, out*min(1.2, S*.8), sp, info))
        elif k == 'line': ops.append(('line', T(o[1]), o[2], o[3]*S*.72, o[4]))
        elif k == 'disc': ops.append(('disc', T(o[1])[0], o[2], o[3]*S))
        else: ops.append(('flat', T(o[1]), o[2]))
    return ops
def paint(c, ops):
    for o in ops:
        if o[0] == 'part':
            _, P, col, ang, sh, out, sp, info = o
            c.add(poly(P), col)
            v = volume(P, col, sh, sp, ang, info)
            if v: c.add(v, INK)
            c.add(ribbon(np.vstack([P, P[:2]]), out, jit=.12), INK)
        elif o[0] == 'line':
            _, P, col, w, tp = o
            if len(P) > 2: c.add(ribbon(P, w, tp), col)
            else: c.add(ribbon(np.linspace(P[0], P[1], 8), w, tp), col)
        elif o[0] == 'disc': c.add(dot(o[1][0], o[1][1], o[3]), o[2])
        else: c.add(poly(o[1]), o[2])

# ------------------------------------------------------------------ layout
def pol(a, r, x=0, y=0): return (x+r*math.cos(a), y+r*math.sin(a))
ANG = [math.pi-math.pi/12-i*math.pi/6 for i in range(12)]   # anticlockwise from Aries at the left
RI, RO = 478, 892
FS = [1.62, 1.66, 1.62, 1.64, 1.55, 1.60, 1.62, 1.66, 1.62, 1.62, 1.60, 1.70]
ALL = []
for i, fn in enumerate(SIGNS):
    x, y = pol(ANG[i], 706); x -= 14 if fn is aquarius else 0
    ALL.append(build(fn, x, y, FS[i]))

# mask of the figures, for the clear halo cut around them
im = Image.new('L', (N, N)); dr = ImageDraw.Draw(im)
g2 = lambda P: [((x+D+ST)/ST, (y+D+ST)/ST) for x, y in P]
for ops in ALL:
    for o in ops:
        if o[0] in ('part', 'flat'): dr.polygon(g2(o[1]), fill=255)
        elif o[0] == 'line' and len(o[1]) > 2: dr.line(g2(o[1]), fill=255, width=2)
        elif o[0] == 'disc':
            x, y, r = o[1][0], o[1][1], o[3]; a, b = g2([(x-r, y-r), (x+r, y+r)]); dr.ellipse([a, b], fill=255)
GL = [pol(a, 516) for a in ANG]
for p in GL:
    a, b = g2([(p[0]-34, p[1]-34), (p[0]+34, p[1]+34)]); dr.ellipse([a, b], fill=255)
halo = binary_dilation(np.array(im) > 0, iterations=4)
keep = 1-gaussian_filter(halo.astype(float), .8)

c = Cloth('astrology', BG)
# --- the wheel: twelve houses, light raying out from every sign
tone = np.zeros((N, N)); sect = ((np.pi-TH) % TAU)/(math.pi/6); frac = sect % 1
band = (RR > RI+10) & (RR < RO-10)
tone = np.where(band, .14+.34*np.sin(math.pi*frac)**.6*ss(RI, RO+60, RR)+.05*np.sin(RR/17), 0)
for i in range(12):
    m = band & (sect.astype(int) == i)
    x, y = pol(ANG[i], 708); q = np.hypot(GX-x, GY-y)
    t = np.where(m, (.58-.38*ss(120, 300, q))*(.25+.75*ss(50, 190, q))*keep, 0)
    if i % 2 == 0:
        c.add(engrave(spokes(x, y, 40, 300, 130, 6, i*.1), t, 9.5, lo=.05), DIM)
    else:
        c.add(engrave(rings(x, y, 40, 300, 10), t*.9, 10, lo=.05), DIM)
# --- calm centre: fine rings, a soft twelve-fold rose, rete lines
rose = .5+.5*np.cos(12*TH+RR/70.)
t = np.where(RR < 440, .10+.46*ss(90, 440, RR)*(.25+.75*rose**1.5), 0)
c.add(engrave(rings(0, 0, 14, 438, 11.5), t, 11.5, lo=.04), DIM)
for k in range(12):
    a = k*math.pi/6
    for s in (-1, 1):
        u = np.linspace(0, 1, 40)
        P = np.c_[(118+300*u)*np.cos(a+s*.52*np.sin(math.pi*u/2)), (118+300*u)*np.sin(a+s*.52*np.sin(math.pi*u/2))]
        c.add(ribbon(P, 2.4, (.3, .1)), MID)
    c.add(star(*pol(a, 420), 13, 4, .25), ACC)
rs = np.random.RandomState(31)
c.add([star(*pol(rs.uniform(0, TAU), rs.uniform(150, 415)), rs.choice([6, 9, 13]), 4, .25) for _ in range(46)], MID)
c.add(circle(0, 0, 300, 2)+circle(0, 0, 310, 1.2), MID)
c.add(circle(0, 0, 118, 3)+circle(0, 0, 104, 1.6), MID)
for k in range(24):
    a = k*math.pi/12; L = 92 if k % 6 == 0 else 66 if k % 2 == 0 else 42
    c.add(poly([pol(a-.11, 20), pol(a, L), pol(a+.11, 20)]), DIM)
c.add(star(0, 0, 44, 8, .3), MID); c.add(dot(0, 0, 10), BG); c.add(dot(0, 0, 5), ACC)
# --- ring mouldings
c.add(circle(0, 0, 438, 3)+circle(0, 0, 452, 9)+circle(0, 0, RI, 4), PALE)
c.add([dot(*pol(i*TAU/72, 465), 4.6 if i % 6 else 7.5) for i in range(72)], ACC)
c.add(circle(0, 0, RO, 4)+circle(0, 0, RO+28, 9), PALE)
tk = []
for i in range(180):
    a = i*TAU/180; tk.append(ribbon(np.linspace(pol(a, RO+3), pol(a, RO+(22 if i % 5 == 0 else 13)), 4), 2.8, jit=0))
c.add(tk, MID)
for i in range(12):
    a = math.pi-i*math.pi/6
    P = np.linspace(pol(a, RI+4), pol(a, RO-4), 30)
    c.add(ribbon(P, 4), MID)
    for q, r in ((612, 6), (690, 10), (768, 6)):
        c.add(dot(*pol(a, q), r+5), BG); c.add(star(*pol(a, q), r*1.9, 4, .25), PALE)
# --- figures
for ops in ALL: paint(c, ops)
# --- sign glyphs on little seals
def glyph(i, x, y, s):
    o = []
    L = lambda P, w=4.6, sm=True: o.append(ribbon(smooth(np.array(P, float)*s+[x, y], 8) if sm else np.linspace(*(np.array(P, float)*s+[x, y]), 8), w, jit=.04))
    C = lambda a, b, r: o.append(circle(x+a*s, y+b*s, r*s, 4.6))
    if i == 0:
        for d in (-1, 1): L([(0,18),(0,0),(d*5,-13),(d*13,-15),(d*17,-7),(d*13,-1)])
    if i == 1: C(0,7,10); L([(-16,-16),(-10,-5),(0,-3),(10,-5),(16,-16)])
    if i == 2:
        for d in (-1, 1): L([(d*6,-12),(d*6,12)], sm=False); L([(-15,d*16),(0,d*11),(15,d*16)])
    if i == 3:
        for d in (1, -1): C(-d*9,-d*5,5.5); L([(-d*14,-d*7),(0,-d*14),(d*15,-d*9)])
    if i == 4: C(-9,7,6.5); L([(-4,4),(-9,-8),(0,-16),(10,-9),(4,6),(7,16),(15,12)])
    if i == 5:
        for a in (-15,-5,5): L([(a,13),(a,-8)], sm=False)
        L([(-19,-6),(-15,-12),(-10,-6),(-5,-12),(0,-6),(5,-12),(10,-6)]); L([(5,6),(15,-2),(16,6),(8,13),(0,19)])
    if i == 6: L([(-17,13),(17,13)], sm=False); L([(-17,3),(-7,3),(-10,-8),(0,-15),(10,-8),(7,3),(17,3)])
    if i == 7:
        for a in (-15,-5,5): L([(a,13),(a,-8)], sm=False)
        L([(-19,-6),(-15,-12),(-10,-6),(-5,-12),(0,-6),(5,-12),(5,8),(9,13),(18,11)]); L([(13,6),(19,11),(14,17)], sm=False) if False else (L([(12,6),(19,11)], sm=False), L([(19,11),(14,18)], sm=False))
    if i == 8: L([(-14,14),(14,-14)], sm=False); L([(1,-15),(15,-15)], sm=False); L([(15,-15),(15,-1)], sm=False); L([(-10,0),(2,12)], sm=False)
    if i == 9: L([(-17,-13),(-11,-10),(-7,8),(-2,-10),(4,-12),(6,4),(4,14),(-3,19)]); C(11,8,7)
    if i in (10,):
        for d in (-6, 8): L([(-17,d+4),(-9,d-5),(-1,d+4),(7,d-5),(15,d+4)], sm=False) if False else o.append(ribbon(np.array([(-17,d+4),(-9,d-5),(-1,d+3),(7,d-5),(16,d+3)], float)*s+[x, y], 4.6, jit=0))
    if i == 11:
        for d in (-1, 1): L([(d*14,-16),(d*6,-7),(d*5,0),(d*6,7),(d*14,16)])
        L([(-13,0),(13,0)], sm=False)
    return ''.join(o)
for i, (x, y) in enumerate(GL):
    c.add(dot(x, y, 34), BG); c.add(circle(x, y, 32, 3.6), ACC); c.add(circle(x, y, 26, 1.6), MID)
    c.add(glyph(i, x, y, 1.02), PALE)

# --- heavens beyond the wheel: banks of engraved cloud
BODIES = [(0,-1096,162), (0,1096,162), (-1108,0,128), (1108,0,128)]
out = (RR > RO+48) & dia(132)
for x, y, r in BODIES: out &= np.hypot(GX-x, GY-y) > r+8
rs = np.random.RandomState(12); stars = []
for _ in range(20000):
    x, y = rs.uniform(-1200, 1200, 2); r = rs.choice([10,15,22,30], p=[.35,.3,.22,.13])
    if math.hypot(x, y) < RO+38+r or abs(x)+abs(y) > D-168-r or any(math.hypot(x-a, y-b) < r+s+22 for a, b, s in stars) or any(math.hypot(x-a, y-b) < s+r+10 for a, b, s in BODIES): continue
    stars.append((x, y, r))
for x, y, r in stars: out &= np.hypot(GX-x, GY-y) > r*.9+5
cl = noise(230, 21, 3); w = .5+.5*np.sin((RR-RO)/27+6*cl)
c.add(engrave(rings(0, 0, RO+44, 1420, 10.5, 30*cl), np.where(out, .08+.72*w**2, 0), 10.5, lo=.05), MID)
c.add([star(x, y, r, 8 if r > 18 else 4, .3) for x, y, r in stars if r != 15], PALE)
c.add([star(x, y, r*1.1, 4, .25) for x, y, r in stars if r == 15], ACC)

def orb_tone(x, y, r, lx=-.55, ly=-.55):
    dx, dy = (GX-x)/r, (GY-y)/r; q = dx*dx+dy*dy; z = np.sqrt(np.clip(1-q, 0, 1))
    lam = np.clip(dx*lx+dy*ly+z*.63, 0, 1)
    return np.where(q < 1, np.clip(.86-1.1*lam, .0, .8), 0), z*r*.4
# --- sun, above: a sleeping face in a crown of rays
x, y = 0, -1096
for i in range(32):
    a = i*TAU/32-math.pi/2
    if i % 2 == 0:
        L = 160 if i % 4 == 0 else 138
        P = [pol(a-.085, 86, x, y), pol(a, L, x, y), pol(a+.085, 86, x, y)]
        c.add(poly(P), PALE); c.add(poly([pol(a, 90, x, y), pol(a, L-8, x, y), pol(a+.075, 90, x, y)]), ACC)
    else:
        u = np.linspace(0, 1, 20); q = 86+52*u; aa = a+.09*np.sin(u*7)
        c.add(ribbon(np.c_[x+q*np.cos(aa), y+q*np.sin(aa)], 13, (0, .9)), MID)
c.add(dot(x, y, 84), PALE)
t, H = orb_tone(x, y, 84)
c.add(engrave(lines(.55, 6.6, H, .7), t, 6.6, lo=.07), INK)
s_ = lambda P, w=4: c.add(ribbon(smooth(np.array(P, float)+[x, y], 10), w, (.25, .3)), INK)
for d in (-1, 1):
    s_([(d*54,-20),(d*32,-36),(d*11,-24),(d*8,4)], 4.6)
    s_([(d*16,-10),(d*31,-1),(d*48,-11)], 4.8)
    for k in (22, 31, 40): s_([(d*k,-4),(d*(k+2),5)], 2.2)
s_([(-9,4),(-6,14),(0,11),(8,13),(10,5)], 3.4)
c.add(poly(closed([(-23,35),(-9,27),(0,31),(9,27),(23,35),(9,45),(0,47),(-9,45)], 6)+[x, y]), ACC)
s_([(-25,34),(-10,36),(0,34),(10,36),(25,34)], 3.6)
c.add(circle(x, y, 84, 6), INK); c.add(circle(x, y, 93, 3), PALE)
# --- moon, below: crescent with a face in profile
x, y = 0, 1096
a = np.linspace(0, TAU, 90)
c.add(circle(x, y, 156, 3)+circle(x, y, 140, 1.8), MID)
c.add([dot(*pol(i*TAU/28, 148, x, y), 4) for i in range(28)], ACC)
M = [(-6,-122),(-58,-108),(-100,-70),(-118,-10),(-108,52),(-70,98),(-14,122),(42,114),(88,84),(48,88),(8,76),(-14,58),(-22,44),(-8,36),(-20,28),(-12,20),(-28,14),(-6,2),(-24,-20),(-22,-36),(-34,-52),(-28,-86),(-6,-122)]
P = smooth(np.array(M, float), 8)+[x, y]
c.add(poly(P), PALE)
FIG.clear()
c.add(volume(P, PALE, 1.0, 6.4, -.6, None), INK); c.add(ribbon(P, 5.5), INK)
s_ = lambda Q, w=4: c.add(ribbon(smooth(np.array(Q, float)+[x, y], 10), w, (.25, .3)), INK)
s_([(-68,-44),(-52,-52),(-34,-42)], 5); s_([(-64,-30),(-50,-23),(-38,-30)], 4.6)
for k in (-58, -50, -43): s_([(k,-26),(k-1,-17)], 2.2)
s_([(-34,15),(-27,19),(-20,18)], 3); s_([(-44,36),(-26,37),(-14,36)], 3.4)
c.add(poly(closed([(-42,35),(-28,28),(-14,35),(-27,46)], 6)+[x, y]), ACC); s_([(-44,36),(-28,37),(-13,36)], 3)
for k in (0, 1, 2): c.add(circle(x-76+k*4, y+8+k*30, 9-k*2, 3), INK)
c.add(star(x+52, y-24, 34, 8, .3), PALE); c.add(star(x+82, y+34, 17, 4, .25), ACC); c.add(star(x+36, y-78, 15, 4, .25), ACC)
# --- side corners (off a phone): ringed planet and comet
def planet(x, y):
    th = np.linspace(0, TAU, 120); E = lambda rx, ry: rot(np.c_[rx*np.cos(th), ry*np.sin(th)], -.4, 1, x, y)
    for rx, ry, w in ((118,36,8), (102,29,4), (90,24,2.5)): c.add(ribbon(E(rx, ry)[58:121], w), MID)
    c.add(dot(x, y, 58), ACC); t, H = orb_tone(x, y, 58); c.add(engrave(lines(-.4, 6, H, .8), np.clip(t+.08, 0, .8), 6, lo=.06), INK); c.add(circle(x, y, 58, 5), INK)
    for rx, ry, w, col in ((118,36,9,PALE), (102,29,5,PALE), (90,24,3,ACC)):
        Q = E(rx, ry)[:61]; c.add(ribbon(Q, w+7), BG); c.add(ribbon(Q, w), col)
planet(-1108, 0)
x, y = 1108, 0
for k, (off, L, w) in enumerate(((-.34,150,8), (-.16,190,10), (.02,215,12), (.2,180,9), (.36,140,7))):
    u = np.linspace(0, 1, 40); aa = -2.2+off*(1-.3*u); q = 20+(L-40)*u
    Q = np.c_[x+40+q*np.cos(aa)+14*np.sin(u*5)*u, y+55+q*np.sin(aa)]
    c.add(ribbon(Q, w*1.3, (0, .9)), PALE if k % 2 == 0 else ACC)
c.add(dot(x+40, y+55, 38), BG); c.add(star(x+40, y+55, 46, 8, .42), PALE); c.add(dot(x+40, y+55, 11), ACC)

# --- border: layered rules, then a running band of crescents, stars and arcs
for k in range(4):
    c.add(poly(np.vstack([edge(k, [-1024, 1024], 0), edge(k, [1024-108, -1024+108], 108)])), BG)
c.add(frame(16, 11)+frame(32, 3), PALE)
c.add(frame(106, 7), PALE); c.add(frame(122, 2.5), MID)
n = 18; w = (2048-2*108)/n
for k in range(4):
    for i in range(n):
        s = -1024+108+w*(i+.5)
        for r_, ww, col in ((w*.52, 4, MID), (w*.40, 2, DIM)):
            a = np.linspace(.12, math.pi-.12, 24)
            c.add(ribbon(edge(k, s+r_*np.cos(a), 100-r_*.72*np.sin(a)), ww), col)
        p = edge(k, s, 79)[0]
        if i % 2 == 0: c.add(star(*p, 24, 8, .3, k*math.pi/2+math.pi/4-math.pi/2), PALE); c.add(dot(*p, 5), BG)
        else:
            u = np.linspace(0, TAU, 24); c.add(dot(p[0], p[1], 15), ACC)
            q = edge(k, s+7, 73)[0]; c.add(dot(q[0], q[1], 12.5), BG)
        c.add(dot(*edge(k, s+w/2, 90)[0], 5.5), ACC)
    p = edge(k, -1024+62, 62)[0]
    c.add(dot(*p, 40), BG); c.add(circle(*p, 36, 5), PALE); c.add(star(*p, 30, 8, .3), ACC)
c.save(500)
f = '/tmp/br/mats2/astrology.svg'; svg = open(f).read().replace('scale(.1)', 'scale(.5)')
open(f, 'w').write(svg); print('final', len(svg)//1024, 'KB')

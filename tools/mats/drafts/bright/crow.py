# Third Eye in a litho tattoo manner: white ink on black, bold contours, stipple shading, painted back to front.
import math, io, base64, pathlib
import numpy as np, cv2
from PIL import Image
from lib import smooth
S, O = 2896, 1448
INK = np.array((234, 226, 210), np.float32); PAPER = np.array((18, 26, 72), np.float32)   # INK is the white line, PAPER the black ground
rng = np.random.RandomState(9)
img = np.empty((S, S, 3), np.float32); img[:] = PAPER

def px(P): return np.round((np.asarray(P, float)+O)*16).astype(np.int32)
def mask_of(P):
    m = np.zeros((S, S), np.uint8); cv2.fillPoly(m, [px(P)], 255, cv2.LINE_AA, 4); return m
def paint(m, col):
    ys, xs = np.nonzero(m)
    if len(ys): img[ys, xs] += (col-img[ys, xs])*(m[ys, xs, None]/255.)
def line(P, w, col=INK, taper=(0, 0)):
    P = np.asarray(P, float)
    if len(P) < 2: return
    if taper == (0, 0):
        m = np.zeros((S, S), np.uint8); cv2.polylines(m, [px(P)], False, 255, int(round(w)), cv2.LINE_AA, 4); paint(m, col); return
    s = np.linspace(0, 1, len(P)); W = np.ones(len(P))*w/2
    if taper[0]: W *= np.clip(s/taper[0], 0, 1)
    if taper[1]: W *= np.clip((1-s)/taper[1], 0, 1)
    T = np.gradient(P, axis=0); N = np.c_[-T[:, 1], T[:, 0]]/(np.hypot(*T.T)+1e-9)[:, None]
    paint(mask_of(np.vstack([P+N*W[:, None], (P-N*W[:, None])[::-1]])), col)
def dots(m, dens, col=INK, sp=9, r=3.0):
    """dotwork: a jittered grid, each dot kept by the density under it"""
    ys, xs = np.nonzero(m > 127)
    if not len(ys): return
    gx, gy = np.meshgrid(np.arange(xs.min(), xs.max(), sp), np.arange(ys.min(), ys.max(), sp))
    gx = gx+rng.uniform(-sp*.45, sp*.45, gx.shape); gy = gy+rng.uniform(-sp*.45, sp*.45, gy.shape)
    gx, gy = gx.ravel(), gy.ravel(); ix = np.clip(gx.astype(int), 0, S-1); iy = np.clip(gy.astype(int), 0, S-1)
    d = dens(ix-O, iy-O, iy, ix); keep = (m[iy, ix] > 127) & (rng.rand(len(ix)) < d)
    d2 = np.zeros((S, S), np.uint8)
    for x, y, q in zip(gx[keep], gy[keep], d[keep]):
        cv2.circle(d2, (int(x*16), int(y*16)), int(16*r*(.6+.55*min(q, 1))), 255, -1, cv2.LINE_AA, 4)
    paint(np.minimum(d2, m), col)
def shape(P, fill=PAPER, outline=9, rim=0, rimw=60, grad=None, ink=INK, dotcol=INK):
    """one cut-out: fill, stipple gathering at its edge (rim) or along a direction (grad), then the contour"""
    m = mask_of(P); paint(m, fill)
    if rim or grad:
        dist = cv2.distanceTransform((m > 127).astype(np.uint8), cv2.DIST_L2, 3)
        def dens(x, y, iy, ix):
            d = np.zeros(len(x))
            if rim: d = rim*np.clip(1-dist[iy, ix]/rimw, 0, 1)**1.4
            if grad:
                (x0, y0), (x1, y1), a, b = grad; t = np.clip(((x-x0)*(x1-x0)+(y-y0)*(y1-y0))/((x1-x0)**2+(y1-y0)**2), 0, 1)
                d = np.maximum(d, a+(b-a)*t)
            return d
        dots(m, dens, dotcol)
    if outline: line(np.vstack([P, P[:2]]), outline, ink)
def disc_pts(x, y, r, n=180):
    a = np.linspace(0, 2*math.pi, n, endpoint=False); return np.c_[x+r*np.cos(a), y+r*np.sin(a)]
def disc(x, y, r, **k): shape(disc_pts(x, y, r), **k)
def S_(pts, n=14): return smooth(pts, n, True)

def quill(x, y, a, l, w, fill=INK, shaft=True, light=False):
    """a tattoo feather: rounded tip, dark, a pale shaft and a few barbs"""
    u = np.array([math.cos(a), math.sin(a)]); n = np.array([-u[1], u[0]]); t = np.linspace(0, 1, 30)
    mid = np.array([x, y])+np.outer(t*l, u)+np.outer(l*.05*np.sin(t*math.pi), n); wd = w*np.sin(math.pi*np.clip(t*.88+.07, 0, 1))**.55
    P = np.vstack([mid+np.outer(wd, n), (mid-np.outer(wd, n))[::-1]])
    if light: shape(P, PAPER, 7, grad=((x, y), (x+u[0]*l, y+u[1]*l), .9, .05))
    else:
        shape(P, C(32, 36, 108), 6)
    if shaft:
        c = INK
        line(mid[3:25], 6, c, (.1, .8))
        for i in (8, 12, 16, 20):
            for s in (-1, 1): line([mid[i], mid[i+4]+n*s*wd[i+3]*.7], 3, c, (.1, .7))

def C(*c): return np.array(c, np.float32)
yy, xx = np.mgrid[0:S, 0:S]; rr = np.hypot(xx-O, yy-O)[..., None].astype(np.float32)
img += (C(96, 30, 128)-img)*np.clip((rr-650)/750, 0, 1)
del yy, xx, rr
# ---- sky: fine rings of dots behind, the calm moon in the middle
m = mask_of([(0, -1448), (1448, 0), (0, 1448), (-1448, 0)])
dots(m, lambda x, y, iy, ix: .08+.5*np.clip((np.hypot(x, y)-560)/700, 0, 1)*0+.55*np.exp(-((np.hypot(x, y)-585)/130)**2), r=3.1)
for r in (640, 690): line(np.vstack([disc_pts(0, 0, r, 240), disc_pts(0, 0, r, 240)[:2]]), 3)
disc(0, 0, 530, fill=C(24, 118, 140), outline=11, rim=.75, rimw=170)
line(np.vstack([disc_pts(0, 0, 556, 240), disc_pts(0, 0, 556, 240)[:2]]), 4)
for x, y, r in ((-250, -150, 80), (-160, -90, 46), (230, 280, 98), (320, 180, 40), (-80, 360, 34)):
    mm = mask_of(disc_pts(x, y, r)); dist = cv2.distanceTransform((mm > 127).astype(np.uint8), cv2.DIST_L2, 3)
    dots(mm, lambda X, Y, iy, ix: .34*np.clip(1-dist[iy, ix]/(r*.8), 0, 1)+.04, r=2.4)

# ---- leaf boughs
def leaf(x, y, a, l, w):
    u = np.array([math.cos(a), math.sin(a)]); n = np.array([-u[1], u[0]]); t = np.linspace(0, 1, 24)
    mid = np.array([x, y])+np.outer(t*l, u); wd = w*np.sin(math.pi*t**.8)
    shape(np.vstack([mid+np.outer(wd, n), (mid-np.outer(wd, n))[::-1]]), C(24, 134, 92), 7)
    half = mask_of(np.vstack([mid, (mid-np.outer(wd, n))[::-1]])); dots(half, lambda X, Y, iy, ix: np.full(len(X), .4), C(190, 224, 92), r=2.8)
    line(mid[:-4], 4, INK, (0, .7))
def bough(pts, w0, size):
    P = smooth(pts, 16); line(P, w0, INK, (0, .85))
    if w0 > 40: line(P, w0-20, PAPER, (0, .85)); line(P[6:-12], 4, INK, (.3, .5))   # the perch: a drawn limb, not a white bar
    for i in range(7, len(P)-3, 7):
        d = P[i+1]-P[i-1]; a = math.atan2(d[1], d[0]); k = 1 if (i//7) % 2 else -1
        leaf(*P[i], a+k*.82, size*(1-.3*i/len(P)), size*.2)
    leaf(*P[-2], math.atan2(*(P[-1]-P[-4])[::-1]), size*.75, size*.16)
for s in (-1, 1):
    X = lambda pts: [(s*x, y) for x, y in pts]
    bough(X([(1180, -240), (900, -400), (700, -500), (560, -480), (470, -400)]), 26, 140)
    bough(X([(1150, -180), (990, -180), (880, -70), (860, 80)]), 18, 118)
    bough(X([(860, -500), (740, -660), (590, -730), (440, -700)]), 16, 100)
    bough(X([(860, 500), (740, 660), (590, 730), (440, 700)]), 16, 100)

# ---- the third eye with a fine sunburst
ey = -880
for i in range(64):
    a = i*2*math.pi/64 - math.pi/2; L = (390 if i % 4 == 0 else 345) if i % 2 == 0 else 305
    line(np.linspace((250*math.cos(a), ey+250*math.sin(a)), (L*math.cos(a), ey+L*math.sin(a)), 12), 12 if i % 4 == 0 else 7, INK, (0, .95))
disc(0, ey, 245, fill=C(190, 46, 98), outline=11, rim=.9, rimw=85)
line(np.vstack([disc_pts(0, ey, 268), disc_pts(0, ey, 268)[:2]]), 4)
t = np.linspace(-1, 1, 90)
almond = np.vstack([np.c_[205*t, ey-118*(1-t*t)], np.c_[205*t[::-1], ey+110*(1-t[::-1]**2)]])
shape(almond, PAPER, 12, rim=.5, rimw=45)
disc(0, ey+10, 84, fill=C(20, 170, 176), outline=10, rim=1, rimw=55)
for i in range(36):
    a = i*math.pi/18; line([(38*math.cos(a), ey+10+38*math.sin(a)), (72*math.cos(a), ey+10+72*math.sin(a))], 4)
disc(0, ey+10, 38, outline=7); disc(-22, ey-12, 16, fill=INK, outline=0)
lid = np.vstack([np.c_[207*t, ey-120*(1-t*t)], np.c_[207*t[::-1], ey-34*(1-t[::-1]**2)]])
shape(lid, PAPER, 10, grad=((0, ey-125), (0, ey-30), .04, .6))
line(np.c_[207*t, ey-34*(1-t*t)], 24, INK, (.35, .35))
line(np.c_[180*t, ey-150-42*(1-t*t)], 14, INK, (.4, .4))
for u in np.linspace(-.8, .8, 9):
    x, y = 207*u, ey-34*(1-u*u); line([(x, y), (x+u*34, y+36)], 9, INK, (0, .9))

# ---- two crows at rest
def crow(s):
    M = lambda pts: np.array([(s*x, y) for x, y in pts], float)
    ang = lambda a: a if s > 0 else math.pi-a
    fan = lambda x, y, a, l, w, **k: quill(s*x, y, ang(a), l, w, **k)
    for k, (a, l) in enumerate(((1.12, 500), (1.44, 470), (1.27, 545))): fan(645+k*12, 235, a, l, 52)
    body = S_(M([(425, -250), (500, -285), (580, -250), (625, -150), (720, -40), (790, 110), (810, 290), (740, 420), (620, 440), (505, 345), (432, 190), (420, 30), (450, -80), (415, -160)]))
    shape(body, C(42, 48, 138), 11)
    mb = mask_of(body)   # breast: pale dots lifting off the black, then short hackle strokes
    dots(mb, lambda x, y, iy, ix: .16+.75*np.exp(-(((s*x-462)/70)**2+((y-60)/230)**2)), INK, sp=10, r=2.6)
    for row in range(8):
        for k in range(3):
            x, y = 455+k*26+(row % 2)*13, -70+row*46+k*16
            line(smooth(M([(x, y), (x+2, y+24), (x+16, y+46)]), 8), 6, INK, (.2, .8))
    for row, (n, x0, y0, dx, dy, l) in enumerate(((5, 555, 160, 44, 26, 280), (6, 535, 55, 42, 33, 170), (5, 540, -30, 34, 32, 115), (4, 545, -85, 28, 30, 82))):
        for k in range(n-1, -1, -1):
            fan(x0+k*dx, y0+k*dy, 1.0-k*.015, l, 30 if row else 34, shaft=row < 2, light=(row == 1 or (row == 2 and k % 2 == 0)))
    head = S_(M([(410, -232), (452, -290), (530, -300), (594, -250), (592, -176), (520, -140), (440, -158)]))
    shape(head, C(42, 48, 138), 10)
    top = S_(M([(432, -262), (352, -254), (270, -216), (228, -164), (262, -180), (330, -198), (436, -196)]), 10)
    low = S_(M([(428, -194), (300, -176), (330, -158), (434, -150)]), 10)
    shape(low, C(232, 150, 46), 9); shape(top, C(246, 178, 56), 9)
    line(smooth(M([(424, -238), (340, -234), (270, -200)]), 12), 9, INK, (.1, .6))
    line(smooth(M([(426, -196), (340, -192), (246, -172)]), 12), 6, INK, (.1, .6))
    for k in range(5):
        line(smooth(M([(446+k*18, -272+k*8), (510+k*18, -264+k*14), (552+k*12, -226+k*24)]), 10), 6, INK, (.3, .7))
    for k in range(4): fan(478+k*28, -158+k*10, 1.75-k*.12, 110+k*12, 16, shaft=False)
    disc(s*476, -228, 30, outline=7); disc(s*473, -228, 17, fill=C(250, 176, 40), outline=0); disc(s*473, -228, 9, outline=0); disc(s*468, -234, 4, fill=INK, outline=0)
    for x in (545, 668):   # scaled legs
        line(smooth(M([(x, 400), (x-6, 458), (x, 508)]), 10), 34)
        for y in range(420, 500, 20): line(M([(x-16, y), (x+10, y+6)]), 5, PAPER)
    bough(M([(1300, 470), (1000, 505), (760, 500), (520, 512), (330, 548), (170, 525)]), 56, 122)
    for x in (545, 668):
        for dx, dy in ((-62, 34), (-18, 58), (46, 42)):
            line(smooth(M([(x, 494), (x+dx*.75, 502+dy*.25), (x+dx, 512+dy)]), 10), 24, INK, (0, .75))
for s in (-1, 1): crow(s)

# ---- the candle medallion, twin to the eye
by = 880
for i in range(64):
    a = i*2*math.pi/64 + math.pi/2; L = (390 if i % 4 == 0 else 345) if i % 2 == 0 else 305
    line(np.linspace((250*math.cos(a), by+250*math.sin(a)), (L*math.cos(a), by+L*math.sin(a)), 12), 12 if i % 4 == 0 else 7, INK, (0, .95))
disc(0, by, 245, fill=C(76, 40, 130), outline=11, rim=.9, rimw=85)
line(np.vstack([disc_pts(0, by, 268), disc_pts(0, by, 268)[:2]]), 4)
def candle(x, top, w):
    base = by+130
    shape(S_([(x-w, top), (x, top+14), (x+w, top+4), (x+w*1.02, base), (x, base+14), (x-w*1.02, base)], 8), PAPER, 9, grad=((x-w*.2, top), (x+w, top), 0, .95))
    shape(S_([(x-w*1.05, top), (x-w*.3, top+22), (x-w*.5, top+74), (x-w*.8, top+52)], 8), PAPER, 6)
    line([(x, top+8), (x+4, top-26)], 8)
    flame = S_([(x+4, top-140), (x+30, top-78), (x+24, top-40), (x+2, top-24), (x-20, top-42), (x-24, top-78)])
    for i in range(12):
        a = i*math.pi/6; line([(x+50*math.cos(a), top-72+78*math.sin(a)), (x+68*math.cos(a), top-72+104*math.sin(a))], 5, INK, (0, .9))
    shape(flame, C(255, 140, 32), 9, grad=((x, top-140), (x, top-24), 0, .8), dotcol=C(255, 232, 110))
candle(-108, by+5, 32); candle(108, by+5, 32); candle(0, by-45, 42)
for y, w in ((by+160, 150), (by+188, 90)): line(np.c_[np.linspace(-w, w, 60), np.full(60, y)], 9, INK, (.45, .45))

# ---- stars, border
def star(x, y, r):
    a = np.arange(8)*math.pi/4-math.pi/2; rr = np.where(np.arange(8) % 2 == 0, r, r*.18)
    shape(np.c_[x+rr*np.cos(a), y+rr*np.sin(a)], INK, 0)
for s in (-1, 1):
    for x, y in ((760, -560), (640, -640), (900, -300), (760, 620), (980, -130), (540, 690), (900, 420)):
        for dx, dy, r in ((0, 0, 24), (44, 14, 19), (12, 42, 17)):
            disc(s*(x+dx), y+dy, r, fill=C(232, 46, 76), outline=6)
for x, y, q in ((900, 0, 44), (930, 205, 22), (930, -205, 22)):
    for s in (-1, 1): disc(s*x, y, q*1.1, outline=0); star(s*x, y, q)
def dia(m_): d = O-m_*1.41421; return np.array([(0, -d), (d, 0), (0, d), (-d, 0)], float)
ring = np.minimum(mask_of(dia(0)), 255-mask_of(dia(112))); paint(ring, PAPER)
for d_, w in ((22, 16), (50, 4), (100, 4), (118, 9)): line(np.vstack([dia(d_), dia(d_)[:2]]), w, INK)
for k in range(4):
    a0, a1 = dia(75)[k], dia(75)[(k+1) % 4]
    for t_ in np.linspace(.03, .97, 27): disc(*(a0+(a1-a0)*t_), 9, fill=INK, outline=0)

# ---- litho grain, turn to lie as the mat lies, and wrap for the renderer
grain = cv2.GaussianBlur(rng.normal(0, 1, (S, S)).astype(np.float32), (0, 0), 1.1)
mottle = cv2.resize(rng.normal(0, 1, (48, 48)).astype(np.float32), (S, S), interpolation=cv2.INTER_CUBIC)
img = np.clip(img+(grain*7+mottle*2.5)[..., None], 0, 255).astype(np.uint8)
out = Image.fromarray(img).rotate(45, Image.BICUBIC, fillcolor=(96, 30, 128))
c = (S-2048)//2; out = out.crop((c, c, c+2048, c+2048))
b = io.BytesIO(); out.save(b, 'JPEG', quality=88)
pathlib.Path('/tmp/br/bright/crow.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 2048 2048"><image width="2048" height="2048" href="data:image/jpeg;base64,%s"/></svg>' % base64.b64encode(b.getvalue()).decode())
Image.fromarray(img).resize((1400, 1400), Image.LANCZOS).save('/tmp/br/bright/crow.png')
print('ok', len(b.getvalue())//1024, 'KB')

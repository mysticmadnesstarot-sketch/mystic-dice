# Third Eye: black and white, built from overlapping silhouettes. No outline or feather linework.
from lib import *
BLACK, DEEP, GREY, ASH, WHITE = '#0e0e11', '#2b2b31', '#6c6b73', '#b9b7bd', '#f1eff0'
c = Cloth('crow', BLACK)
S = lambda pts, n=10: poly(smooth(pts, n, True))
def disc(x, y, r, col):
    a = np.linspace(0, 2*math.pi, 160, endpoint=False); c.add(poly(np.c_[x+r*np.cos(a), y+r*np.sin(a)]), col)

def feather(x, y, a, l, w):
    u = np.array([math.cos(a), math.sin(a)]); n = np.array([-u[1], u[0]]); t = np.linspace(0, 1, 26)
    mid = np.array([x, y])+np.outer(t*l, u)+np.outer(l*.07*np.sin(t*math.pi), n); wd = w*np.sin(math.pi*np.clip(t*.93+.04, 0, 1))**.6
    return poly(np.vstack([mid+np.outer(wd, n), (mid-np.outer(wd, n))[::-1]]))

def branch(pts, w0, w1, col):
    P = smooth(pts, 14); c.add(ribbon(P, np.linspace(w0, w1, len(P)), jit=.05), col)

def soft(pts, col, n=12): c.add(poly(smooth(pts, n, True)), col)
# far layer: a wide halo, then slow hills of mist at the foot
disc(0, -40, 800, DEEP)
def hill(y0, amp, phase, col):
    x = np.linspace(-1300, 1300, 120); y = y0 + amp*np.sin(x/330+phase)
    c.add(poly(np.vstack([np.c_[x, y], [(1300, 1600), (-1300, 1600)]])), col)
hill(640, 45, .6, GREY); hill(735, 40, 2.8, DEEP); hill(850, 30, 4.6, BLACK)
# the moon the cards sit on, with a soft second ring and a few pale seas
disc(0, 40, 585, GREY); disc(0, 40, 548, ASH); disc(0, 40, 505, WHITE)
PALE = '#e4e2e6'
for x, y, r in ((-250, -180, 85), (-165, -115, 52), (230, 250, 105), (310, 150, 46), (-90, 330, 38), (190, -240, 30)):
    disc(x, y+40, r, PALE)

# drooping boughs with long leaves
def leaf(x, y, a, l, w, col):
    u = np.array([math.cos(a), math.sin(a)]); n = np.array([-u[1], u[0]]); t = np.linspace(0, 1, 18)
    mid = np.array([x, y])+np.outer(t*l, u); wd = w*np.sin(math.pi*t**.8)
    c.add(poly(np.vstack([mid+np.outer(wd, n), (mid-np.outer(wd, n))[::-1]])), col)
def bough(pts, col, w0, size):
    P = smooth(pts, 14); c.add(ribbon(P, np.linspace(w0, 5, len(P)), jit=.03), col)
    for i in range(6, len(P)-2, 5):
        d = P[i+1]-P[i-1]; a = math.atan2(d[1], d[0]); k = 1 if (i//5) % 2 else -1
        leaf(*P[i], a+k*.8, size*(1-.35*i/len(P)), size*.17, col)
    leaf(*P[-1], math.atan2(*(P[-1]-P[-3])[::-1]), size*.7, size*.14, col)
for s in (-1, 1):
    X = lambda pts: [(s*x, y) for x, y in pts]
    bough(X([(1180, -250), (900, -420), (700, -520), (560, -500), (470, -430)]), GREY, 34, 120)
    bough(X([(1150, -200), (980, -200), (870, -90), (850, 60)]), GREY, 22, 105)
    bough(X([(880, -460), (760, -640), (600, -720), (440, -700)]), GREY, 20, 92)

# a resting third eye: lowered lid, soft even rays
ey = -880
for i in range(32):
    a = i*2*math.pi/32 - math.pi/2; L = 340 if i % 2 == 0 else 295
    c.add(ribbon(np.linspace((262*math.cos(a), ey+262*math.sin(a)), (L*math.cos(a), ey+L*math.sin(a)), 8), 17, (.45, .45), jit=0), ASH if i % 2 == 0 else GREY)
disc(0, ey, 236, BLACK)
t = np.linspace(-1, 1, 70)
def lens(w, up, down, col, dy=0):
    c.add(poly(np.vstack([np.c_[w*t, ey+dy-up*(1-t*t)], np.c_[w*t[::-1], ey+dy+down*(1-t[::-1]**2)]])), col)
lens(212, 122, 122, WHITE)
disc(0, ey+18, 82, BLACK); disc(0, ey+18, 58, GREY); disc(0, ey+18, 30, BLACK); disc(-24, ey-2, 15, WHITE)
# the upper lid comes down over the top of the iris
c.add(poly(np.vstack([np.c_[214*t, ey-124*(1-t*t)], np.c_[214*t[::-1], ey-30*(1-t[::-1]**2)]])), ASH)
c.add(ribbon(np.c_[214*t, ey-30*(1-t*t)], 20, (.3, .3), jit=0), BLACK)
c.add(ribbon(np.c_[160*t, ey-158-58*(1-t*t)], 16, (.35, .35), jit=0), GREY)

# two crows at rest: folded wings in scalloped rows, long quiet tails
def crow(s):
    M = lambda pts: np.array([(s*x, y) for x, y in pts], float)
    ang = lambda a: a if s > 0 else math.pi-a
    fan = lambda x, y, a, l, w, col: c.add(feather(s*x, y, ang(a), l, w), col)
    for k, (a, l) in enumerate(((1.12, 500), (1.27, 540), (1.42, 470))):
        fan(650+k*14, 240, a, l, 50, DEEP if k == 1 else BLACK)
    body = [(425, -250), (500, -285), (580, -250), (625, -150), (720, -40), (790, 110), (810, 290), (740, 420), (620, 440), (505, 345), (432, 190), (420, 30), (450, -80), (415, -160)]
    c.add(S(M([(x+(x-610)*.055, y+(y-70)*.04) for x, y in body])), ASH)
    c.add(S(M(body)), BLACK)
    wing = [(505, -75), (610, -65), (720, 30), (800, 180), (835, 340), (870, 480), (780, 420), (660, 340), (560, 210), (495, 70)]
    c.add(S(M(wing)), DEEP)
    for row, (n, x0, y0, dx, dy, r) in enumerate(((4, 545, -5, 34, 27, 30), (5, 560, 55, 38, 29, 33), (5, 590, 120, 40, 31, 36))):
        for k in range(n):
            x, y = x0+k*dx, y0+k*dy
            c.add(feather(s*(x-6), y-10, ang(.95), r*2.3, r*.72), BLACK)
            c.add(feather(s*(x-2), y-4, ang(.95), r*1.7, r*.46), DEEP)
    for k, (x, y, l) in enumerate(((600, 190, 330), (660, 210, 330), (715, 235, 300))):
        fan(x, y, 1.0-k*.04, l, 30, GREY if k == 1 else BLACK)
    c.add(S(M([(410, -232), (452, -288), (530, -298), (592, -250), (590, -180), (520, -150), (440, -158)])), BLACK)
    c.add(S(M([(430, -262), (352, -252), (272, -214), (232, -168), (262, -176), (330, -196), (430, -190)]), 8), BLACK)
    c.add(poly(M([(424, -196), (300, -176), (338, -160), (430, -160)])), BLACK)
    c.add(ribbon(smooth(M([(432, -210), (340, -204), (252, -172)]), 10), 5, (.1, .7)), GREY)
    for a, l in ((2.05, 115), (1.82, 145), (1.6, 125)):
        fan(462, -165, a, l, 24, BLACK)
    for k in range(3):   # a little sheen across the crown
        c.add(ribbon(smooth(M([(470+k*24, -272+k*16), (525+k*20, -262+k*20), (560+k*12, -228+k*26)]), 10), 7, (.3, .5)), DEEP)
    disc(s*478, -230, 27, ASH); disc(s*476, -230, 19, BLACK); disc(s*470, -236, 6, WHITE)
    # one long bough to sit on
    for x in (545, 665):
        branch(M([(x, 400), (x-5, 455), (x, 505)]), 28, 22, BLACK)
        for dx, dy in ((-62, 36), (-16, 56), (48, 40)):
            branch(M([(x, 494), (x+dx*.7, 505+dy*.3), (x+dx, 510+dy)]), 20, 3, BLACK)
    bough(M([(1300, 470), (1000, 500), (760, 495), (520, 505), (330, 540), (175, 520)]), BLACK, 70, 112)
for s in (-1, 1): crow(s)

# below: the phases in one slow arc, three still flames
for i, k in enumerate((-2, -1, 0, 1, 2)):
    x, y, r = k*150, 690-k*k*22, 60 if k == 0 else 45
    disc(x, y, r+15, BLACK); disc(x, y, r, WHITE)
    if k: disc(x-math.copysign(r*(.55 if abs(k) == 1 else .95), k), y, r*.96, BLACK if abs(k) == 2 else DEEP)
    else:
        for dx, dy, q in ((-18, -14, 14), (16, 12, 18), (8, -24, 8)): disc(x+dx, y+dy, q, PALE)
for y, w, col in ((1148, 300, DEEP), (1185, 215, GREY), (1215, 130, DEEP)):
    c.add(ribbon(np.c_[np.linspace(-w, w, 40), np.full(40, y)], 9, (.4, .4), jit=0), col)
def candle(x, top, w, col):
    base = 1115
    c.add(S([(x-w, top), (x, top+12), (x+w, top+4), (x+w*.95, base), (x, base+12), (x-w*.95, base)], 6), col)
    c.add(ribbon(np.linspace((x+w*.45, top+26), (x+w*.45, base-14), 12), w*.28, (.2, .2), jit=0), BLACK if col == ASH else DEEP)
    disc(x, top-66, 74, DEEP)
    c.add(S([(x, top-132), (x+27, top-68), (x+20, top-32), (x, top-20), (x-20, top-32), (x-26, top-66)]), WHITE)
    c.add(S([(x, top-78), (x+10, top-46), (x, top-30), (x-10, top-46)]), GREY)
candle(-150, 945, 36, GREY); candle(150, 945, 36, GREY); candle(0, 895, 46, ASH)

# a few evenly spaced stars and a plain border with small moons
for x, y, q in ((-880, -40, 30), (-960, 170, 18), (-790, -190, 16), (-900, 300, 14), (-330, -1010, 14)):
    for s in (-1, 1): c.add(star(s*x, y, q, 4, .2), WHITE)
c.add(frame(46, 100), BLACK); c.add(frame(34, 34), WHITE); c.add(frame(84, 8), GREY)
c.add([dot(*edge(k, u, 110)[0], 7) for k in range(4) for u in np.arange(-840, 841, 120)], GREY)
c.save(0, 0)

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

# far layer: a wide halo and bare trees
disc(0, -40, 800, DEEP)
for s in (-1, 1):
    X = lambda pts: [(s*x, y) for x, y in pts]
    branch(X([(1300, 420), (900, 300), (720, 40), (690, -330), (560, -560), (430, -640)]), 120, 8, GREY)
    branch(X([(800, 160), (640, -40), (500, -80), (420, -200)]), 46, 6, GREY)
    branch(X([(700, -260), (820, -420), (800, -600), (880, -700)]), 40, 5, GREY)
    branch(X([(930, 320), (900, 120), (1000, -60), (980, -250)]), 50, 5, GREY)
    branch(X([(620, -500), (600, -640), (520, -720)]), 24, 4, GREY)
# the moon the cards sit on, with a soft second ring
disc(0, 40, 560, ASH); disc(0, 40, 505, WHITE)

# third eye above, its rays cut as flat blades
ey = -880
for i in range(28):
    a = i*2*math.pi/28 - math.pi/2; L = 400 if i % 2 == 0 else 315
    c.add(poly([(170*math.cos(a-.085), ey+170*math.sin(a-.085)), (L*math.cos(a), ey+L*math.sin(a)), (170*math.cos(a+.085), ey+170*math.sin(a+.085))]), GREY if i % 2 else ASH)
disc(0, ey, 236, BLACK)
def lens(w, h, col):
    t = np.linspace(-1, 1, 70); c.add(poly(np.vstack([np.c_[w*t, ey-h*(1-t*t)], np.c_[w*t[::-1], ey+h*(1-t[::-1]**2)]])), col)
lens(215, 140, WHITE); disc(0, ey, 96, BLACK); disc(0, ey, 62, GREY); disc(0, ey, 36, BLACK); disc(-30, ey-32, 20, WHITE)

# the two great crows: tail, far wing, body, near wing, head, each a flat shape laid over the last
def crow(s):
    M = lambda pts: np.array([(s*x, y) for x, y in pts], float)
    ang = lambda a: a if s > 0 else math.pi-a
    fan = lambda x, y, a, l, w, col: c.add(feather(s*x, y, ang(a), l, w), col)
    # raised wing: a row of long flight feathers, then shorter ones laid over them
    for k in range(9):
        fan(640, -40, -2.02+k*.19, 560+110*math.sin((k+1)/10*math.pi), 56, GREY if k % 2 else BLACK)
    for k in range(7):
        fan(660, 10, -1.92+k*.22, 350, 60, BLACK if k % 2 else DEEP)
    c.add(S(M([(560, 60), (610, -200), (720, -370), (800, -290), (790, -40), (710, 170)])), BLACK)
    body = [(425, -250), (500, -285), (580, -250), (625, -150), (720, -30), (790, 130), (800, 300), (720, 420), (610, 430), (500, 330), (430, 180), (420, 30), (450, -80), (415, -160)]
    halo = [(x+(x-610)*.07, y+(y-70)*.05) for x, y in body]
    c.add(S(M(halo)), WHITE)
    c.add(S(M(body)), BLACK)
    c.add(S(M([(500, -70), (640, -40), (770, 130), (830, 330), (760, 350), (640, 300), (540, 180), (480, 40)])), DEEP)
    for k, (x, y, a, l) in enumerate(((610, 130, 1.05, 420), (660, 110, .92, 450), (700, 90, .80, 430))):
        fan(x, y, a, l, 44, DEEP if k != 1 else GREY)
    c.add(S(M([(520, -20), (660, 20), (750, 150), (760, 260), (660, 220), (560, 110)])), BLACK)
    # head, heavy bill, throat hackles
    c.add(S(M([(410, -232), (452, -288), (530, -298), (592, -250), (590, -180), (520, -150), (440, -158)])), BLACK)
    c.add(S(M([(430, -262), (352, -252), (272, -214), (232, -168), (262, -176), (330, -196), (430, -190)]), 8), BLACK)
    c.add(poly(M([(424, -196), (300, -176), (338, -160), (430, -160)])), BLACK)
    c.add(ribbon(smooth(M([(432, -210), (340, -204), (252, -172)]), 10), 5, (.1, .7)), GREY)
    for a, l in ((2.05, 130), (1.80, 165), (1.55, 140)):
        fan(455, -165, a, l, 24, BLACK)
    disc(s*478, -232, 25, WHITE); disc(s*474, -232, 13, BLACK); disc(s*469, -238, 5, WHITE)
    for k, (a_, l) in enumerate(((1.20, 520), (1.40, 560), (1.60, 500))):
        fan(640+k*20, 340, a_, l, 58, GREY if k == 1 else BLACK)
    # perch and feet
    branch(M([(40, 640), (300, 520), (520, 500), (760, 450), (1000, 470), (1250, 380)]), 24, 110, BLACK)
    branch(M([(300, 525), (240, 430), (150, 410)]), 26, 5, BLACK)
    branch(M([(760, 455), (880, 560), (1010, 600)]), 40, 6, BLACK)
    for x in (540, 660):
        branch(M([(x, 390), (x-6, 450), (x, 500)]), 30, 24, BLACK)
        for dx, dy in ((-70, 40), (-20, 64), (52, 44)):
            branch(M([(x, 488), (x+dx*.7, 500+dy*.3), (x+dx, 505+dy)]), 22, 3, BLACK)
for s in (-1, 1): crow(s)

# below: phases, candles and mushrooms in front of one another
for i, k in enumerate((-2, -1, 0, 1, 2)):
    x, y, r = k*165, 660-k*k*26, 66 if k == 0 else 50
    disc(x, y, r+16, BLACK); disc(x, y, r, WHITE)
    if k: disc(x-math.copysign(r*(.55 if abs(k) == 1 else .95), k), y, r*.96, BLACK if abs(k) == 2 else DEEP)
def candle(x, top, w, col):
    base = 1100
    c.add(S([(x-w, top), (x-w*.3, top+16), (x+w*.4, top+4), (x+w, top+10), (x+w*.95, base), (x, base+14), (x-w*.95, base), (x-w, top+90), (x-w*1.2, top+60)], 6), col)
    c.add(S([(x, top-150), (x+34, top-72), (x+26, top-30), (x, top-16), (x-26, top-30), (x-32, top-70)]), WHITE)
    c.add(S([(x, top-90), (x+13, top-50), (x, top-30), (x-13, top-50)]), GREY)
candle(-140, 915, 42, GREY); candle(140, 940, 38, GREY); candle(0, 885, 56, ASH)
c.add(S([(-260, 1075), (0, 1045), (260, 1075), (180, 1135), (0, 1155), (-180, 1135)]), DEEP)
for x, y, q, col in ((-290, 970, .9, ASH), (-225, 1030, .6, GREY), (290, 970, .9, ASH), (228, 1035, .56, GREY)):
    c.add(S([(x-22*q, y), (x+22*q, y), (x+34*q, y+105*q), (x-34*q, y+105*q)], 4), col)
    c.add(S([(x-95*q, y+8), (x-60*q, y-52*q), (x, y-76*q), (x+60*q, y-52*q), (x+95*q, y+8), (x, y-10*q)]), WHITE)

# stars, and a plain two-tone border
r = np.random.RandomState(4); n = 0
while n < 34:
    x, y = r.uniform(-1200, 1200, 2)
    if abs(x)+abs(y) > 1270 or math.hypot(x, y-40) < 830 or math.hypot(x, y-ey) < 430 or (y > 760 and abs(x) < 480): continue
    c.add(star(x, y, r.uniform(14, 34), 4, .2), WHITE); n += 1
c.add(frame(46, 100), BLACK); c.add(frame(34, 34), WHITE); c.add(frame(78, 9), GREY)
c.save(0, 0)

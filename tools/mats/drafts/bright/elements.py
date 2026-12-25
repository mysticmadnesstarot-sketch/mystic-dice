# Four elements: a patchwork quilt. Each suit is appliqued over its own element, topstitched, on a quilted ground.
from paint import *
FOREST, PINE, MOSS, CREAM = rgb(44, 30, 74), rgb(20, 116, 104), rgb(52, 168, 96), rgb(252, 238, 204)
CLAY, RUST, OCHRE, TEAL, SLATE, MIST = rgb(240, 104, 56), rgb(196, 42, 62), rgb(250, 182, 52), rgb(24, 142, 184), rgb(108, 116, 210), rgb(206, 228, 250)
ground(FOREST)
def stitches(paths, col, w=6, dash=22, gap=15, a=1.0):
    """running stitch along each path, each with the small dimple it pulls into the cloth"""
    m = np.zeros((S, S), np.uint8)
    for P in paths:
        P = np.asarray(P, float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
        if d[-1] < 3*dash: continue
        n = int(round(d[-1]/(dash+gap))); step = d[-1]/max(n, 1)
        for i in range(n):
            t = np.linspace(i*step, i*step+step*dash/(dash+gap), 5)
            cv2.polylines(m, [px(np.c_[np.interp(t, d, P[:, 0]), np.interp(t, d, P[:, 1])])], False, 255, w, cv2.LINE_AA, 4)
    paint(cv2.warpAffine(m, np.float32([[1, 0, 1], [0, 1, 4]]), (S, S)), rgb(8, 14, 12), .5*a); paint(m, col, a)
# patchwork: squares set square to the mat's edges, two greens turn about, seamed and quilted
P0 = 1448/6
def uv(u, v): return ((u-v)*.7071, (u+v)*.7071)
step = P0/1.4142*1.4142
for i in range(-6, 6):
    for j in range(-6, 6):
        sq = [uv(i*step, j*step), uv((i+1)*step, j*step), uv((i+1)*step, (j+1)*step), uv(i*step, (j+1)*step)]
        mx, my = np.mean(sq, axis=0)
        if abs(my) >= abs(mx): pair = (rgb(150, 34, 58), rgb(184, 58, 52)) if my < 0 else (rgb(20, 74, 140), rgb(24, 108, 150))
        else: pair = (rgb(80, 60, 160), rgb(104, 92, 184)) if mx < 0 else (rgb(20, 106, 74), rgb(46, 132, 70))
        fill(sq, pair[(i+j) % 2])
seams = []
for k in range(-6, 7):
    for a, b in ((uv(k*step, -1500), uv(k*step, 1500)), (uv(-1500, k*step), uv(1500, k*step))):
        seams.append(np.linspace(a, b, 400))
        line(seams[-1], 3, rgb(20, 36, 30), .8)
for off in (-17, 17):
    stitches([P+np.array((off, 0)) for P in seams], rgb(255, 214, 150), 4, 18, 14, .6)
def cut(P, col, depth=18):
    """a piece of paper laid on the pile, with its shadow"""
    m = mask(P); M = np.float32([[1, 0, 0], [0, 1, depth]])
    sh = cv2.resize(cv2.GaussianBlur(cv2.resize(cv2.warpAffine(m, M, (S, S)), (S//4, S//4)), (0, 0), depth/5), (S, S))
    paint(sh, rgb(8, 14, 12), .42); paint(m, col)
    inner = cv2.erode(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25)))
    cs, _ = cv2.findContours((inner > 127).astype(np.uint8), cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)
    thread = RUST if col.sum() > 560 else CREAM
    stitches([np.vstack([c[:, 0], c[:1, 0]])-O for c in cs], thread, 5, 17, 12, .85)
def petal(x, y, a, l, w):
    u = np.array((math.cos(a), math.sin(a))); n = np.array((-u[1], u[0])); t = np.linspace(0, 1, 30); mid = np.array((x, y))+np.outer(t*l, u); wd = w*np.sin(math.pi*t**.8)
    return np.vstack([mid+np.outer(wd, n), (mid-np.outer(wd, n))[::-1]])
# quiet rings in the middle for the cards
cut(circle(0, 0, 640), PINE, 24); cut(circle(0, 0, 560), FOREST, 14)
# leaves in the four diagonals
for sx in (-1, 1):
    for sy in (-1, 1):
        c = np.array((sx*470, sy*470)); base = math.atan2(sy, sx)
        for off, l, col in ((-.95, 270, MOSS), (.95, 270, MOSS), (-.45, 320, PINE), (.45, 320, PINE), (0, 260, rgb(240, 92, 128))):
            cut(petal(*c, base+off, l, l*.17), col, 12)
        for k in range(6): cut(petal(*c, k*math.pi/3, 118, 42), (rgb(250, 182, 52), rgb(240, 92, 128))[(sx*sy > 0)*1], 8)
        cut(circle(*c, 44), CREAM, 8)
def flame(x, y, w, h): return S_([(x, y-h), (x+w*.45, y-h*.45), (x+w*.6, y+h*.1), (x+w*.2, y+h*.42), (x-w*.3, y+h*.42), (x-w*.6, y+h*.08), (x-w*.3, y-h*.25), (x-w*.34, y-h*.62)])
# FIRE above: wand
y = -880; cut(circle(0, y, 262), RUST)
cut(flame(0, y+20, 330, 250), CLAY, 14); cut(flame(0, y+60, 230, 185), OCHRE, 12)
cut(S_([(-18, y-175), (20, y-175), (30, y+190), (-28, y+190)], 6), CREAM, 14)
for dx, yy, a in ((24, y-60, -.55), (-24, y+40, math.pi+.55), (4, y-170, -1.57)): cut(petal(dx*.6, yy, a, 110, 30), CREAM, 8)
# WATER below: cup
y = 880; cut(circle(0, y, 262), TEAL)
def wave(y0, amp, col, ph):
    x = np.linspace(-260, 260, 80); top = y0+amp*np.sin(x/52+ph)
    P = np.vstack([np.c_[x, top], np.c_[x[::-1], np.full(80, y+270)]]); m = np.minimum(mask(P), mask(circle(0, y, 262))); paint(m, col)
wave(y+60, 20, SLATE, 0); wave(y+125, 20, PINE, 2)
cut(S_([(-130, y-110), (130, y-110), (104, y-6), (46, y+48), (-46, y+48), (-104, y-6)], 8), CREAM, 16)
cut(S_([(-22, y+36), (22, y+36), (16, y+120), (92, y+160), (-92, y+160), (-16, y+120)], 5), CREAM, 12)
cut(circle(0, y-108, 130, 120)*[1, .24]+[0, (y-108)*.76], OCHRE, 6)
cut(petal(0, y-126, -math.pi/2, 110, 34), MIST, 10)
# AIR left: sword
x = -790; cut(circle(x, 0, 205), SLATE)
def cloud(cx, cy, col):
    for dx, dy, r in ((-90, 14, 52), (-34, -12, 72), (42, -2, 62), (96, 20, 44)): paint(mask(circle(cx+dx, cy+dy, r)), col)
cloud(x-20, -80, MIST); cloud(x+30, 95, MIST)
cut([(x, -240), (x+30, -185), (x+24, 75), (x-24, 75), (x-30, -185)], CREAM, 14)
cut(S_([(x-105, 70), (x+105, 70), (x+92, 108), (x-92, 108)], 5), OCHRE, 10)
cut([(x-20, 108), (x+20, 108), (x+18, 185), (x-18, 185)], RUST, 6); cut(circle(x, 205, 32), OCHRE, 8)
# EARTH right: pentacle
x = 790; cut(circle(x, 0, 205), MOSS)
for a in np.arange(8)*math.pi/4+math.pi/8: cut(petal(x+120*math.cos(a), 120*math.sin(a), a, 115, 36), PINE, 8)
cut(circle(x, 0, 148), OCHRE, 16); cut(circle(x, 0, 122), CREAM, 8)
a = -math.pi/2+np.arange(5)*4*math.pi/5; pts = np.c_[x+106*np.cos(a), 106*np.sin(a)]
line(pts, 17, RUST, closed=True); stitches([np.vstack([pts, pts[:1]])], CREAM, 4, 14, 11)
for d, w, col in ((20, 44, CLAY), (66, 12, CREAM)): line(dia(d), w, col, closed=True)
ring = lambda d: np.vstack([dia(d), dia(d)[:1]])
stitches([ring(12), ring(30)], CREAM, 6, 26, 18); stitches([ring(88)], CREAM, 5, 22, 16, .9)
stitches([circle(0, 0, r, 500) for r in (600, 500, 390, 270, 150)], rgb(150, 170, 140), 4, 18, 14, .6)
finish('elements', (197, 104, 70), 5, 4)

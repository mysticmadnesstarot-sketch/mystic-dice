# Four elements: layered cut paper. Each suit sits in front of its own element; soft shadows, no linework.
from paint import *
FOREST, PINE, MOSS, CREAM = rgb(33, 56, 47), rgb(47, 78, 64), rgb(112, 139, 104), rgb(238, 228, 202)
CLAY, RUST, OCHRE, TEAL, SLATE, MIST = rgb(197, 104, 70), rgb(154, 68, 48), rgb(222, 165, 85), rgb(72, 128, 130), rgb(120, 140, 158), rgb(196, 205, 204)
ground(FOREST)
def cut(P, col, depth=18):
    """a piece of paper laid on the pile, with its shadow"""
    m = mask(P); M = np.float32([[1, 0, 0], [0, 1, depth]])
    sh = cv2.resize(cv2.GaussianBlur(cv2.resize(cv2.warpAffine(m, M, (S, S)), (S//4, S//4)), (0, 0), depth/5), (S, S))
    paint(sh, rgb(8, 14, 12), .42); paint(m, col)
def petal(x, y, a, l, w):
    u = np.array((math.cos(a), math.sin(a))); n = np.array((-u[1], u[0])); t = np.linspace(0, 1, 30); mid = np.array((x, y))+np.outer(t*l, u); wd = w*np.sin(math.pi*t**.8)
    return np.vstack([mid+np.outer(wd, n), (mid-np.outer(wd, n))[::-1]])
# quiet rings in the middle for the cards
cut(circle(0, 0, 640), PINE, 24); cut(circle(0, 0, 560), FOREST, 14)
# leaves in the four diagonals
for sx in (-1, 1):
    for sy in (-1, 1):
        c = np.array((sx*470, sy*470)); base = math.atan2(sy, sx)
        for off, l, col in ((-.95, 270, MOSS), (.95, 270, MOSS), (-.45, 320, PINE), (.45, 320, PINE), (0, 250, CREAM)):
            cut(petal(*c, base+off, l, l*.17), col, 12)
        cut(circle(*c, 44), CLAY, 8)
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
line(pts, 17, RUST, closed=True)
for d, w, col in ((20, 44, CLAY), (66, 12, CREAM)): line(dia(d), w, col, closed=True)
finish('elements', (197, 104, 70), 5, 4)

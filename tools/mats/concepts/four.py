# Four cool-toned mats, one each for courage, cunning, wisdom and loyalty. Original motifs; the middle is left calm for cards.
from lib import *
import os
os.makedirs('/tmp/br/mats2/w', exist_ok=True)
from four_common import *

def flame(x, y, a, L, W, sway=1):
    t = np.linspace(0, 1, 60); w = W*np.sin(np.pi*t**.55)*(1-t)**.35; off = sway*W*.9*np.sin(t*np.pi*1.5)*t
    u, n = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)])
    P = np.array([x, y]) + np.outer(t*L, u)
    return poly(np.vstack([P+np.outer(off+w, n), (P+np.outer(off-w, n))[::-1]]))

def violet_flame():
    BG, PALE, VIO, ROSE = '#2a1638', '#efe3f5', '#8a5fc0', '#c65f96'
    c = Cloth('flame', BG)
    tone = np.where(dia(90) & (RR > 1010), .1+.42*ss(1010, 1350, RR), 0)
    c.add(engrave(spokes(0, 0, 960, 1500, 420), tone, 9, lo=.03), '#5c3b80')
    c.add(engrave(rings(0, 0, 40, 500, 15), np.where(RR < 500, .28*ss(120, 480, RR), 0), 15, lo=.03), '#4a2a66')
    for i in range(32):
        a = i*math.pi/16 - math.pi/2; big = i % 2 == 0; L = 440 if big else 270; W = 72 if big else 50; s = 1 if i % 4 < 2 else -1
        x, y = pol(a, 560)
        c.add(flame(x, y, a, L*1.08, W*1.2, s), BG); c.add(flame(x, y, a, L, W, s), VIO if big else ROSE)
        c.add(flame(x, y, a, L*.68, W*.6, s), BG); c.add(flame(x, y, a, L*.52, W*.38, s), PALE)
    c.add(circle(0, 0, 505, 3)+circle(0, 0, 526, 9)+circle(0, 0, 558, 3), PALE)
    c.add([dot(*pol(i*math.pi/48, 542), 4.5) for i in range(96)], ROSE)
    for x, y in ((0, -1240), (1240, 0), (0, 1240), (-1240, 0)):
        c.add(dot(x, y, 92), BG); c.add(circle(x, y, 90, 4), PALE); c.add(star(x, y, 74, 8, .3), PALE)
    border(c, PALE, ROSE, lambda k, s: flame(*edge(k, s, 92)[0], math.atan2(*(edge(k, s, 140)[0]-edge(k, s, 92)[0])[::-1]), -40, 12))
    c.save(300)

def still_water():
    BG, PALE, TEAL, MID = '#0e3038', '#dff0ea', '#4f9c97', '#2c6a6e'
    c = Cloth('water', BG)
    inside = dia(90)
    d1 = np.hypot(GX+40, GY+900); d2 = np.hypot(GX-760, GY-520); d3 = np.hypot(GX+820, GY-420)
    far = ss(360, 640, RR)
    for cx, cy, r1 in ((0, -860, 1500), (700, 560, 520), (-760, 460, 460)):
        d = np.hypot(GX-cx, GY-cy)
        tone = np.where(inside, (.06+.36*np.exp(-d/620))*ss(0, 120, r1-d)*(.25+.75*far), 0)
        c.add(engrave(rings(cx, cy, 150, r1, 34), tone, 34, lo=.03), MID if r1 > 1000 else TEAL)
    moon_y = -930
    c.add(dot(0, moon_y, 215), BG)
    c.add(circle(0, moon_y, 196, 5)+circle(0, moon_y, 214, 2), PALE)
    q = np.hypot(GX, GY-moon_y); q2 = np.hypot(GX-78, GY-moon_y+30)
    c.add(engrave(lines(0, 8), np.where((q < 168) & (q2 > 150), .8, 0), 8, lo=.1), PALE)
    def reed(x0, y0, x1, y1, bend, w, head):
        t = np.linspace(0, 1, 50); P = np.c_[x0+(x1-x0)*t+bend*np.sin(t*np.pi*.5)*t, y0+(y1-y0)*t]
        out = ribbon(P, w, (0, .7))
        if head: out += ribbon(P[30:42], w*2.3, (.25, .25))
        return out
    r = np.random.RandomState(12)
    for side in (-1, 1):
        for i in range(17):
            x0 = side*(1180-i*32+r.uniform(-25, 25)); y0 = 40+i*44+r.uniform(-20, 20)
            L = r.uniform(300, 640)*(1-i/40)
            d = reed(x0, y0, x0+side*r.uniform(-60, 90), y0-L, side*r.uniform(-30, 150), r.uniform(12, 21), i % 4 == 1)
            c.add(d, PALE if i % 3 == 0 else TEAL)
    def pad(x, y, rx, turn):
        a = np.linspace(turn+.28, turn+2*math.pi-.28, 60); P = np.c_[x+rx*np.cos(a), y+rx*.52*np.sin(a)]
        c.add(poly(np.vstack([[x, y], P])), MID)
        c.add(ribbon(np.vstack([[x, y], P, [x, y]]), 6), PALE)
        for k in range(5, 60, 9): c.add(ribbon(np.linspace([x, y], (P[k]-[x, y])*.82+[x, y], 12), 3.5, (0, .8)), PALE)
    pad(-230, 900, 170, -.6); pad(150, 1060, 120, 2.4); pad(250, 830, 80, .9)
    border(c, PALE, TEAL, lambda k, s: ribbon(np.c_[edge(k, np.linspace(s-34, s+34, 14), 94+15*np.sin(np.linspace(0, 2*np.pi, 14)))], 6))
    c.save(300)

def high_wind():
    BG, PALE, BLUE, LIL = '#17214c', '#e6edfb', '#6d8ed6', '#b3a0ea'
    c = Cloth('wind', BG)
    tone = np.where(dia(90), .03+.2*ss(380, 1200, RR)*(.5+.5*np.sin(RR/70+4*noise(420, 6, 2))), 0)
    c.add(engrave(lines(.0, 17, noise(520, 9, 2), 120), tone, 17, lo=.03), '#3d55a0')
    def curl(cx, cy, R, a0, turns, hand):
        t = np.linspace(0, 1, 220); a = a0+hand*turns*2*math.pi*t; rr = R*(1-t)**.9+10
        return np.c_[cx+rr*np.cos(a), cy+rr*np.sin(a)]
    for k in range(4):
        turn = k*math.pi/2
        for off, w, col in ((0, 22, PALE), (34, 9, BLUE), (60, 6, LIL), (-30, 5, BLUE)):
            head = curl(560, -640, 250+off, math.pi*.95, 1.55, 1)
            start = head[0]
            t = np.linspace(0, 1, 90)[:, None]
            p0 = np.array([-420.-off*.3, -720.-off]); p1 = np.array([-60., -960.-off*1.6]); p2 = start+np.array([0., 260.])
            stem = (1-t)**2*p0+2*(1-t)*t*p1*np.array([1, 1])+t**2*start
            P = np.vstack([stem, head[1:]])
            c.add(ribbon(rot(P, turn, .84), w, (.35, .25)), col)
    r = np.random.RandomState(3); put = []
    while len(put) < 70:
        x, y = r.uniform(-1300, 1300, 2)
        if abs(x)+abs(y) > 1300 or math.hypot(x, y) < 470: continue
        if any(math.hypot(x-a, y-b) < 120 for a, b in put): continue
        put.append((x, y))
    for i, (x, y) in enumerate(put):
        s = r.uniform(10, 30)
        c.add(dot(x, y, s*1.25), BG); c.add(star(x, y, s, 4 if i % 3 else 8, .28), PALE if i % 4 else LIL)
    c.add(circle(0, 0, 430, 2.5)+circle(0, 0, 452, 6), BLUE)
    c.add([star(*pol(i*math.pi/6, 441), 24, 4, .3) for i in range(12)], PALE)
    border(c, PALE, LIL, lambda k, s: ribbon(edge(k, np.linspace(s-24, s+24, 8), 96-18*np.sin(np.linspace(0, np.pi, 8))), 8, (.4, .4)))
    c.save(300)

def deep_root():
    BG, PALE, MOSS, TEAL = '#10281f', '#e4ecd4', '#7ba673', '#3f8577'
    c = Cloth('root', BG)
    tone = np.where(dia(90), .05+.26*ss(560, 1250, RR), 0)*(1+.5*noise(300, 14, 3))
    c.add(engrave(rings(0, 0, 90, 1500, 16, 34*noise(260, 4, 3)*ss(100, 600, RR)), tone, 16, lo=.03), '#2c5744')
    r = np.random.RandomState(21); roots = []
    def grow(x, y, a, L, w, depth):
        P = [(x, y)]
        for i in range(8):
            a += r.uniform(-.28, .28); x += L/8*math.cos(a); y += L/8*math.sin(a); P.append((x, y))
        S = smooth(P, 5); roots.append(ribbon(S, np.linspace(w, w*.45, len(S))))
        if depth:
            grow(x, y, a+r.uniform(.3, .7), L*.72, w*.5, depth-1); grow(x, y, a-r.uniform(.3, .7), L*.72, w*.5, depth-1)
            if depth > 1: grow(*S[len(S)//2], a+r.choice([-1, 1])*.9, L*.45, w*.35, depth-2)
    for k in range(4):
        a = k*math.pi/2 + math.pi/2
        grow(*pol(a, 700), a, 250, 34, 3)
    c.add(roots, PALE)
    def frond(a0, a1, R, col):
        a = np.linspace(a0, a1, 40); P = np.c_[R*np.cos(a), R*np.sin(a)]
        c.add(ribbon(P, 11, (0, .5)), col)
        for i in range(2, 38, 3):
            tang = a[i]+math.copysign(math.pi/2, a1-a0); size = 118*(1-i/46)
            for s in (-1, 1):
                d = tang+s*1.05; t = np.linspace(0, 1, 20)
                mid = P[i]+np.outer(t*size, [math.cos(d), math.sin(d)])
                n = np.array([-math.sin(d), math.cos(d)]); wd = size*.2*np.sin(np.pi*t**.7)
                c.add(poly(np.vstack([mid+np.outer(wd, n), (mid-np.outer(wd, n))[::-1]])), col)
                c.add(ribbon(mid[2:16], 3, (0, .8)), BG)
    for k in range(4):
        m = k*math.pi/2
        frond(m+.06, m+.78, 610, MOSS); frond(m-.06, m-.78, 610, TEAL if k % 2 else MOSS)
    for k in range(4):
        x, y = pol(k*math.pi/2, 610)
        c.add(dot(x, y, 50), BG); c.add(circle(x, y, 42, 6), PALE); c.add(dot(x, y, 17), PALE)
    c.add(circle(0, 0, 466, 2.5)+circle(0, 0, 486, 6), MOSS)
    def shroom(x, y, s):
        a = np.linspace(math.pi, 2*math.pi, 30); cap = np.c_[x+s*np.cos(a), y+s*.75*np.sin(a)]
        c.add(poly([(x-s*.2, y), (x+s*.2, y), (x+s*.28, y+s*1.1), (x-s*.28, y+s*1.1)]), PALE)
        c.add(poly(cap), TEAL); c.add(ribbon(np.vstack([cap, cap[:1]]), 6), PALE)
        for dx, dy, q in ((-.45, -.25, .11), (.05, -.48, .13), (.45, -.2, .09)): c.add(dot(x+dx*s, y+dy*s, q*s), PALE)
    for x, y, s in ((-560, 640, 76), (-470, 720, 48), (560, 640, 62), (640, 570, 40), (-610, -630, 46), (600, -640, 56)):
        c.add(dot(x, y+s*.25, s*1.45), BG); shroom(x, y, s)
    border(c, PALE, MOSS, lambda k, s: poly(edge(k, np.r_[np.linspace(s-26, s+26, 9), np.linspace(s+26, s-26, 9)], np.r_[94-14*np.sin(np.linspace(0, np.pi, 9)), 94+14*np.sin(np.linspace(0, np.pi, 9))])))
    c.save(300)

violet_flame(); still_water(); high_wind(); deep_root()

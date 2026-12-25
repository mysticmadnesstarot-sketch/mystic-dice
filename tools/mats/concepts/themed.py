# Astrology, green witch, the four suits, and the crow with a third eye. Cool colours, middle left calm for cards.
from lib import *
from four_common import *
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import RecordingPen
FONT = TTFont('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'); GS = FONT.getGlyphSet(); CMAP = FONT.getBestCmap()

def glyph(ch, x, y, size, turn=0):
    pen = RecordingPen(); GS[CMAP[ord(ch)]].draw(pen)
    cons, cur = [], []
    for op, a in pen.value:
        if op == 'moveTo': cur = [a[0]]
        elif op == 'lineTo': cur.append(a[0])
        elif op in ('qCurveTo', 'curveTo'):
            p0 = np.array(cur[-1], float); pts = [np.array(p, float) for p in a]
            if op == 'qCurveTo':
                for i in range(len(pts)-1):
                    c_ = pts[i]; e = pts[i+1] if i == len(pts)-2 else (pts[i]+pts[i+1])/2
                    cur += [tuple((1-t)**2*p0+2*(1-t)*t*c_+t*t*e) for t in np.linspace(0, 1, 7)[1:]]; p0 = e
            else:
                c1, c2, e = pts
                cur += [tuple((1-t)**3*p0+3*(1-t)**2*t*c1+3*(1-t)*t*t*c2+t**3*e) for t in np.linspace(0, 1, 9)[1:]]
        elif op in ('closePath', 'endPath') and cur: cons.append(np.array(cur, float)); cur = []
    allp = np.vstack(cons); mid = (allp.min(0)+allp.max(0))/2; k = size/max(np.ptp(allp, axis=0))
    return ''.join(poly(rot((P-mid)*[1, -1]*k, turn, 1, x, y)) for P in cons)

def astrology():
    BG, PALE, VIO, BLUE = '#1b1640', '#ebe8fb', '#a796e8', '#5a62b8'
    c = Cloth('astrology', BG)
    c.add(engrave(rings(0, 0, 1010, 1500, 13), np.where(dia(90) & (RR > 1015), .1+.34*(.5+.5*np.sin(TH*24)), 0), 13, lo=.03), '#3f3f8c')
    c.add(engrave(spokes(0, 0, 60, 470, 260), np.where(RR < 470, .26*ss(160, 450, RR), 0), 8, lo=.03), '#3b3478')
    for r, w in ((1000, 9), (972, 3), (760, 4), (736, 2), (520, 3), (496, 8)): c.add(circle(0, 0, r, w), PALE)
    for i in range(360):
        a = math.radians(i); c.add(ribbon(np.linspace(pol(a, 972), pol(a, 946 if i % 10 == 0 else 958), 4), 2.6, jit=0), VIO)
    for i in range(12):
        a = math.pi - i*math.pi/6   # signs run anticlockwise from Aries at the left, as on a chart
        c.add(ribbon(np.linspace(pol(a, 736), pol(a, 972), 12), 3.5), PALE)
        m = a - math.pi/12
        c.add(glyph(chr(0x2648+i), *pol(m, 850), 128, m+math.pi/2), PALE)
        c.add(ribbon(np.linspace(pol(a, 520), pol(a, 736), 10), 2), BLUE)
    for i, ch in enumerate('☉☽☿♀♂♃♄'):
        a = -math.pi/2 + i*2*math.pi/7; x, y = pol(a, 628)
        c.add(dot(x, y, 66), BG); c.add(circle(x, y, 62, 4), VIO); c.add(glyph(ch, x, y, 72), PALE)
    for i, j in ((0, 4), (4, 8), (8, 0), (1, 7), (3, 9), (2, 6), (5, 11)):
        c.add(ribbon(np.linspace(pol(i*math.pi/6-math.pi/2, 494), pol(j*math.pi/6-math.pi/2, 494), 40), 2.2), BLUE)
    for x, y in ((0, -1230), (1230, 0), (0, 1230), (-1230, 0)):
        c.add(dot(x, y, 110), BG); c.add(circle(x, y, 104, 4)+circle(x, y, 86, 2), VIO); c.add(star(x, y, 80, 8, .3), PALE)
    border(c, PALE, VIO, lambda k, s: star(*edge(k, s, 94)[0], 17, 4, .3))
    c.save(300)

def leaf_at(c, x, y, a, l, w, col, rib):
    t = np.linspace(0, 1, 24); u = np.array([math.cos(a), math.sin(a)]); n = np.array([-u[1], u[0]])
    mid = np.array([x, y])+np.outer(t*l, u); wd = w*np.sin(np.pi*t**.75)
    c.add(poly(np.vstack([mid+np.outer(wd, n), (mid-np.outer(wd, n))[::-1]])), col); c.add(ribbon(mid[1:19], 3.5, (0, .8)), rib)

def green_witch():
    BG, PALE, LEAF, TEAL, LIL = '#0f2b24', '#e3eed8', '#79ab72', '#3f8a78', '#a795cf'
    c = Cloth('greenwitch', BG)
    c.add(engrave(rings(0, -900, 250, 2500, 19), np.where(dia(90), .05+.2*ss(500, 1100, RR), 0), 19, lo=.03), '#2d5b49')
    r = np.random.RandomState(9)
    def vine(a0, a1, R, col):
        a = np.linspace(a0, a1, 70); rr = R+26*np.sin(a*9); P = np.c_[rr*np.cos(a), rr*np.sin(a)]
        c.add(ribbon(P, 10, (.2, .2)), col)
        for i in range(3, 68, 4):
            tang = math.atan2(*(P[i+1]-P[i-1])[::-1]); s = 1 if (i//4) % 2 else -1
            leaf_at(c, *P[i], tang+s*.9, r.uniform(80, 125), r.uniform(22, 32), col, BG)
    for k in range(4):
        m = math.pi/4 + k*math.pi/2; vine(m-.55, m+.55, 640, LEAF if k % 2 else TEAL)
    c.add(circle(0, 0, 470, 2.5)+circle(0, 0, 492, 6), LEAF)
    # crescent over a five-point star at the top
    c.add(dot(0, -930, 205), BG); c.add(circle(0, -930, 196, 6)+circle(0, -930, 172, 2), PALE)
    p5 = [pol(-math.pi/2+i*4*math.pi/5, 170) for i in range(6)]
    c.add([ribbon(np.linspace((p5[i][0], p5[i][1]-930), (p5[i+1][0], p5[i+1][1]-930), 20), 9) for i in range(5)], PALE)
    for side in (-1, 1):
        x0 = side*930
        c.add(dot(x0, -10, 190), BG)
        for j, dx in enumerate((-150, -95, -40, 15, 70, 130)):
            t = np.linspace(0, 1, 30); P = np.c_[x0+dx*t**1.3, -200+(390+40*(j % 2))*t]
            c.add(ribbon(P, 8, (0, .3)), LEAF)
            if j % 2:  # lavender
                for i in range(15, 30, 2):
                    for s in (-1, 1): leaf_at(c, *P[i], math.pi/2+s*.8, 46, 15, LIL, BG)
            else:
                for i in range(9, 30, 5):
                    for s in (-1, 1): leaf_at(c, *P[i], math.pi/2+s*1.0, 82, 23, TEAL if j % 4 else LEAF, BG)
        c.add([ribbon(np.c_[np.linspace(x0-55, x0+55, 12), np.full(12, y)+8*np.sin(np.linspace(0, 3.1, 12))], 14) for y in (-170, -148, -126)], PALE)
        c.add(circle(x0, -236, 34, 7), PALE)
    def shroom(x, y, s):
        a = np.linspace(math.pi, 2*math.pi, 30); cap = np.c_[x+s*np.cos(a), y+s*.75*np.sin(a)]
        c.add(poly([(x-s*.2, y), (x+s*.2, y), (x+s*.28, y+s*1.1), (x-s*.28, y+s*1.1)]), PALE)
        c.add(poly(cap), TEAL); c.add(ribbon(np.vstack([cap, cap[:1]]), 6), PALE)
        for dx, dy, q in ((-.45, -.25, .11), (.05, -.48, .13), (.45, -.2, .09)): c.add(dot(x+dx*s, y+dy*s, q*s), PALE)
    # cauldron with steam, mushrooms beside it
    a = np.linspace(-.12, math.pi+.12, 50); pot = np.c_[165*np.cos(a), 950+140*np.sin(a)]
    c.add(dot(0, 950, 215), BG); c.add(poly(pot), TEAL); c.add(ribbon(np.vstack([pot, pot[:1]]), 8), PALE)
    c.add(ribbon(np.c_[np.linspace(-190, 190, 30), np.full(30, 928)], 22), PALE)
    c.add([ribbon(np.linspace((x, 1080), (x*1.35, 1140), 8), 24) for x in (-90, 90)], PALE)
    for x, h, ph in ((-80, 190, 0), (0, 250, 2), (85, 170, 4)):
        t = np.linspace(0, 1, 40); c.add(ribbon(np.c_[x+36*np.sin(t*7+ph)*t, 895-h*t], 10, (.1, .7)), LIL)
    for x, y, s in ((-330, 990, 78), (-240, 1070, 46), (320, 1000, 66), (420, 930, 40)): shroom(x, y, s)
    border(c, PALE, LEAF, lambda k, s: poly(edge(k, np.r_[np.linspace(s-26, s+26, 9), np.linspace(s+26, s-26, 9)], np.r_[94-14*np.sin(np.linspace(0, np.pi, 9)), 94+14*np.sin(np.linspace(0, np.pi, 9))])))
    c.save(300)

def four_suits():
    BG, PALE, WAT, FIRE, AIR, EARTH = '#152534', '#e8f0f2', '#4fa3b8', '#9a78c8', '#8fb4e8', '#63a887'
    c = Cloth('elements', BG)
    q = np.where(dia(90) & (RR > 520), 1., 0)
    top, bottom = (GY < -np.abs(GX)), (GY > np.abs(GX)); right, left = (GX > np.abs(GY)), (GX < -np.abs(GY))
    c.add(engrave(spokes(0, 0, 520, 1500, 300), np.where(top, .26*q, 0)*ss(520, 1000, RR), 11, lo=.03), '#6f579c')            # fire: rays
    c.add(engrave(lines(0, 30, H=np.sin(GX/62)*24, k=1), np.where(bottom, .26*q, 0), 30, lo=.03), '#2f6f7e')   # water: waves
    c.add(engrave(lines(.0, 26, noise(330, 5, 2), 90), np.where(right, .2*q, 0), 26, lo=.03), '#4c6792')        # air
    c.add(engrave(rings(-760, 0, 40, 900, 27, 30*noise(200, 8, 3)), np.where(left, .24*q, 0), 27, lo=.03), '#3c6b56')  # earth: grain
    c.add([ribbon(np.linspace((sx*330, sy*330), (sx*690, sy*690), 30), 5) for sx in (-1, 1) for sy in (-1, 1)], PALE)
    c.add(circle(0, 0, 468, 3)+circle(0, 0, 492, 8), PALE)
    Y0 = 880
    # wands (top): a budding staff
    c.add(dot(0, -Y0, 250), BG); c.add(circle(0, -Y0, 250, 4), FIRE)
    for i in range(9):
        a = math.pi*1.5 + (i-4)*.34
        c.add(ribbon(np.linspace((200*math.cos(a), -Y0+200*math.sin(a)), (236*math.cos(a), -Y0+236*math.sin(a)), 8), 14, (0, .9)), FIRE)
    c.add(ribbon(smooth([(-6, -Y0+215), (8, -Y0+80), (-8, -Y0-60), (6, -Y0-200)], 16), np.linspace(52, 30, 49)), PALE)
    for y, s in ((-70, -1), (20, 1), (-150, 1), (110, -1)):
        leaf_at(c, 0, -Y0+y, math.pi/2 - s*2.1, 110, 28, FIRE, BG)
    # cups (bottom): a chalice
    c.add(dot(0, Y0, 250), BG); c.add(circle(0, Y0, 250, 4), WAT)
    a = np.linspace(0, math.pi, 40); bowl = np.c_[140*np.cos(a), Y0-90+125*np.sin(a)]
    c.add(poly(bowl), PALE); c.add(ribbon(np.c_[np.linspace(-156, 156, 20), np.full(20, Y0-92)], 20), PALE)
    c.add(poly([(-20, Y0+30), (20, Y0+30), (16, Y0+125), (80, Y0+160), (-80, Y0+160), (-16, Y0+125)]), PALE)
    c.add(dot(0, Y0+70, 30), PALE); c.add(star(0, Y0-30, 54, 8, .3), BG)
    for x, h in ((-70, 70), (0, 100), (70, 70)): c.add(poly(smooth([(x, Y0-90-h-30), (x+22, Y0-90-h+14), (x, Y0-90-h+36), (x-22, Y0-90-h+14)], 8, True)), WAT)
    # swords (right)
    X = 880
    c.add(dot(X, 0, 250), BG); c.add(circle(X, 0, 250, 4), AIR)
    c.add(poly([(X, -225), (X+34, -180), (X+24, 90), (X-24, 90), (X-34, -180)]), PALE); c.add(ribbon(np.linspace((X, -180), (X, 80), 20), 7), BG)
    c.add(ribbon(smooth([(X-108, 72), (X-50, 104), (X, 106), (X+50, 104), (X+108, 72)], 10), 26), PALE)
    c.add(ribbon(np.linspace((X, 112), (X, 190), 10), 34), PALE); c.add(dot(X, 208, 30), PALE)
    for s in (-1, 1):
        for i, y in enumerate((-110, -55, 0)):
            t = np.linspace(0, 1, 30); c.add(ribbon(np.c_[X+s*(60+140*t-i*12), y+22*np.sin(t*5)-40*t**2], 9, (.1, .8)), AIR)
    # pentacles (left): a coin with a five-point star
    c.add(dot(-X, 0, 250), BG); c.add(circle(-X, 0, 250, 4), EARTH)
    c.add(circle(-X, 0, 176, 20)+circle(-X, 0, 143, 5), PALE)
    p5 = [(-X+136*math.cos(-math.pi/2+i*4*math.pi/5), 136*math.sin(-math.pi/2+i*4*math.pi/5)) for i in range(6)]
    c.add([ribbon(np.linspace(p5[i], p5[i+1], 20), 13) for i in range(5)], PALE)
    c.add([dot(-X+214*math.cos(i*math.pi/8), 214*math.sin(i*math.pi/8), 13) for i in range(16)], EARTH)
    # the four alchemical triangles on the diagonals
    for sx, sy, up, bar, col in ((1, -1, True, False, FIRE), (1, 1, False, False, WAT), (-1, -1, True, True, AIR), (-1, 1, False, True, EARTH)):
        x, y = sx*520, sy*520; d = -1 if up else 1
        c.add(dot(x, y, 104), BG); c.add(circle(x, y, 100, 4), col)
        T = [(x, y+d*68), (x+62, y-d*40), (x-62, y-d*40), (x, y+d*68)]
        c.add([ribbon(np.linspace(T[i], T[i+1], 14), 11) for i in range(3)], PALE)
        if bar: c.add(ribbon(np.linspace((x-70, y+d*8), (x+70, y+d*8), 14), 10), PALE)
    border(c, PALE, AIR, lambda k, s: dot(*edge(k, s, 94)[0], 9))
    c.save(300)

def crow():
    BG, PALE, TEAL, LIL, INK, SHEEN = '#232742', '#e9ecf7', '#55a0a8', '#a99bd6', '#090a12', '#7f88c4'
    c = Cloth('crow', BG)
    c.add(engrave(spokes(0, -900, 250, 2500, 340), np.where(dia(90), .07+.2*ss(200, 1500, np.hypot(GX, GY+900)), 0)*ss(440, 700, RR), 10, lo=.03), '#4a4f84')
    c.add(circle(0, 0, 470, 2.5)+circle(0, 0, 492, 6), LIL)
    # third eye in a triangle, at the top
    ey = -910
    c.add(dot(0, ey, 235), BG)
    T = [(0, ey-250), (265, ey+165), (-265, ey+165), (0, ey-250)]
    c.add([ribbon(np.linspace(T[i], T[i+1], 30), 9) for i in range(3)], PALE)
    for i in range(36):
        a = i*math.pi/18; c.add(ribbon(np.linspace((270*math.cos(a), ey+270*math.sin(a)), ((330 if i % 2 else 305)*math.cos(a), ey+(330 if i % 2 else 305)*math.sin(a)), 8), 7, (0, .9)), LIL)
    t = np.linspace(-1, 1, 50); up = np.c_[150*t, ey+22-86*(1-t*t)]; lo = np.c_[150*t, ey+22+86*(1-t*t)]
    c.add(poly(np.vstack([up, lo[::-1]])), PALE); c.add(dot(0, ey+22, 68), TEAL); c.add(circle(0, ey+22, 54, 6), INK); c.add(dot(0, ey+22, 30), INK); c.add(dot(-20, ey+2, 12), PALE)
    c.add(ribbon(up, 14, (.2, .2)), INK); c.add(ribbon(lo, 8, (.2, .2)), INK)
    # crows, one each side, facing the middle
    body = [(178, -118), (120, -150), (78, -178), (30, -172), (-6, -138), (-40, -84), (-110, -30), (-190, 34), (-300, 146), (-372, 236), (-300, 226), (-262, 262), (-206, 200), (-112, 150), (-20, 140), (52, 96), (100, 22), (108, -58), (116, -92)]
    wing = [(34, -64), (-66, -28), (-160, 44), (-262, 150), (-318, 212), (-196, 148), (-84, 118), (8, 80), (60, 20)]
    for side in (-1, 1):
        ox, oy = side*760, 30
        def P(pts): return np.array([(ox - side*x*.86, oy + y*.86) for x, y in pts])
        c.add(dot(ox, oy, 170), BG); c.add(circle(ox, oy-8, 204, 3), LIL)
        outline = smooth(P(body), 8, True)
        c.add(poly(outline), INK); c.add(ribbon(np.vstack([outline, outline[:2]]), 7), SHEEN)
        W = smooth(P(wing), 8, True); c.add(ribbon(np.vstack([W, W[:2]]), 5), SHEEN)
        for i in range(6):
            c.add(ribbon(smooth(P([(20-i*8, -38+i*22), (-70-i*12, 8+i*20), (-190-i*14, 102+i*14)]), 14), 5, (.1, .6)), SHEEN)
        c.add(poly(P([(120, -148), (218, -100), (176, -108), (118, -96)])), INK); c.add(ribbon(P([(120, -148), (218, -100), (118, -96)]), 6), SHEEN)
        ex, ey2 = P([(70, -128)])[0]; c.add(dot(ex, ey2, 17), PALE); c.add(dot(ex, ey2, 8), INK)
        for fx in (-30, 34):
            c.add(ribbon(P([(fx, 134), (fx+4, 214)]), 13), SHEEN)
            c.add([ribbon(P([(fx+4, 208), (fx+dx, 232)]), 9, (0, .7)) for dx in (-30, 8, 46)], SHEEN)
        c.add(ribbon(P([(-190, 236), (190, 236)]), 16, (.3, .3)), PALE)
    # moon phases and a key below
    for i, ph in enumerate((-2, -1, 0, 1, 2)):
        a = math.pi/2 + (i-2)*.23; x, y = 930*math.cos(a), 930*math.sin(a); R = 70 if ph == 0 else 56
        c.add(dot(x, y, R+14), BG); c.add(circle(x, y, R, 4), PALE)
        if ph == 0: c.add(dot(x, y, R-10), PALE)
        else:
            c.add(dot(x, y, R-9), PALE); c.add(dot(x + (1 if ph < 0 else -1)*R*(.42 if abs(ph) == 1 else .9), y, R-8), BG); c.add(circle(x, y, R, 4), PALE)
    c.add(circle(0, 1190, 50, 14), TEAL); c.add(ribbon(np.linspace((0, 1140), (0, 1045), 8), 16), TEAL); c.add([ribbon(np.linspace((0, y), (44, y), 6), 14) for y in (1052, 1084)], TEAL)
    r = np.random.RandomState(2); n = 0
    while n < 46:
        x, y = r.uniform(-1300, 1300, 2)
        if abs(x)+abs(y) > 1300 or math.hypot(x, y) < 540 or math.hypot(x, y+910) < 380 or math.hypot(abs(x)-760, y-20) < 250 or (y > 740 and abs(x) < 520): continue
        c.add(star(x, y, r.uniform(9, 24), 4, .25), PALE); n += 1
    border(c, PALE, TEAL, lambda k, s: star(*edge(k, s, 94)[0], 15, 4, .28))
    c.save(300)

astrology(); green_witch(); four_suits(); crow()

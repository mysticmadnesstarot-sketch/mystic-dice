"""The quilted altar mats (all but Four Elements, which elements.py draws): cut pieces, running stitch, patchwork.
Coords: centre 0,0, square is +-1024, as the file lies; the table turns it 45 degrees, so small pictures use up()/down().
Run: python3 tools/mats/concepts/quilts.py [name ...]  ->  tools/mats/art/<name>.svg, then tools/mats/make_mats.py <name>"""
import math, sys, io, base64, pathlib
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

S, H, PI = 2048, 1024, math.pi
def C(*c): return np.array(c, np.float32)
rng = np.random.RandomState(5)
img = None
def px(P): return np.round((np.asarray(P, float)+H)*16).astype(np.int32)
UP = None
def up(x, y):
    global UP; UP = (x, y)
def down():
    global UP; UP = None
def rot(P): return np.asarray(P, float) if UP is None else turn(np.asarray(P, float)-UP, -PI/4, UP)
def mask(*polys):
    m = np.zeros((S, S), np.uint8)
    for P in polys: cv2.fillPoly(m, [px(rot(P))], 255, cv2.LINE_AA, 4)
    return m
def box(m, pad):
    x, y, w, h = cv2.boundingRect(m)
    return slice(max(y-pad, 0), min(y+h+pad, S)), slice(max(x-pad, 0), min(x+w+pad, S))
def paint(m, col, a=1.0):
    if not m.any(): return
    r = box(m, 2); k = m[r][..., None].astype(np.float32)/255*a
    img[r] = img[r]*(1-k)+col*k
def stitches(paths, col, w=6, dash=22, gap=15, a=1.0, within=None):
    m = np.zeros((S, S), np.uint8)
    for P in paths:
        P = np.asarray(P, float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
        if d[-1] < dash*1.5: continue
        n = max(int(round(d[-1]/(dash+gap))), 1); step = d[-1]/n
        for i in range(n):
            t = np.linspace(i*step, i*step+step*dash/(dash+gap), 5)
            cv2.polylines(m, [px(np.c_[np.interp(t, d, P[:, 0]), np.interp(t, d, P[:, 1])])], False, 255, w, cv2.LINE_AA, 4)
    if within is not None: m = cv2.min(m, within)
    paint(np.roll(m, (4, 1), (0, 1)), C(8, 10, 10), .45*a); paint(m, col, a)
def cut(P, col, depth=16, stitch=True, thread=None, inset=12, w=5):
    """one piece of cloth: shadow, padded edge, running stitch"""
    m = P if isinstance(P, np.ndarray) and P.dtype == np.uint8 else mask(P)
    if not m.any(): return m
    r = box(m, depth*3+4); s = m[r]
    sh = cv2.warpAffine(s, np.float32([[1, 0, depth*.35], [0, 1, depth*.8]]), (s.shape[1], s.shape[0]))
    sh = cv2.GaussianBlur(sh, (0, 0), max(depth/3.5, 2))
    img[r] *= 1-(sh[..., None]/255*.42)*(1-s[..., None]/255)
    paint(m, col)
    dist = cv2.distanceTransform((s > 127).astype(np.uint8), cv2.DIST_L2, 5)
    h = cv2.GaussianBlur(np.sqrt(np.clip(dist/22, 0, 1)).astype(np.float32), (0, 0), 3)
    gy, gx = np.gradient(h); light = np.clip(1+(gx+gy)*3.2, .74, 1.22)
    img[r] *= np.where(s > 60, light, 1)[..., None]
    if stitch:
        er = cv2.erode(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (inset*2+1, inset*2+1)))
        cs, _ = cv2.findContours((er > 127).astype(np.uint8), cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)
        th = thread if thread is not None else (col*.5 if col.sum() > 470 else col+(240-col)*.6)
        stitches([np.vstack([c[:, 0], c[:1, 0]])-H for c in cs], th, w, 17, 12, .9)
    return m
def circle(x, y, r, n=160, a0=0, a1=2*PI, ry=None):
    a = np.linspace(a0, a1, n); return np.c_[x+r*np.cos(a), y+(ry or r)*np.sin(a)]
def smooth(pts, n=14, closed=True):
    P = np.asarray(pts, float); k = len(P); out = []
    for i in range(k if closed else k-1):
        p0, p1, p2, p3 = [P[j % k] if closed else P[min(max(j, 0), k-1)] for j in (i-1, i, i+1, i+2)]
        t = np.linspace(0, 1, n, endpoint=False)[:, None]
        out.append(.5*(2*p1+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t**3))
    return np.vstack(out+([] if closed else [P[-1:]]))
def turn(P, a, c=(0, 0)):
    ca, sa = math.cos(a), math.sin(a)
    return np.asarray(P, float)@np.array([[ca, sa], [-sa, ca]])+c
def petal(x, y, a, l, w):
    u = np.array((math.cos(a), math.sin(a))); n = np.array((-u[1], u[0])); t = np.linspace(0, 1, 30)
    mid = np.array((x, y))+np.outer(t*l, u); wd = w*np.sin(PI*t**.8)
    return np.vstack([mid+np.outer(wd, n), (mid-np.outer(wd, n))[::-1]])
def star(x, y, r, n=8, k=.42, a=-PI/2):
    t = a+np.arange(n*2)*PI/n; rr = np.where(np.arange(n*2) % 2, r*k, r)
    return np.c_[x+rr*np.cos(t), y+rr*np.sin(t)]
def taper(path, w0, w1):
    P = np.asarray(path, float); T = np.gradient(P, axis=0); N = np.c_[-T[:, 1], T[:, 0]]/(np.hypot(*T.T)+1e-9)[:, None]
    W = np.linspace(w0, w1, len(P))[:, None]/2
    return np.vstack([P+N*W, (P-N*W)[::-1]])
def sq(h): return np.array([(-h, -h), (h, -h), (h, h), (-h, h), (-h, -h)], float)
def thread(path, col, w=8, dash=30, gap=8): stitches([rot(path)], col, w, dash, gap)

def patchwork(a, b, step=250, diag=True):
    global img
    img = np.empty((S, S, 3), np.float32); img[:] = a
    ang = PI/4 if diag else 0; seams = []
    for i in range(-8, 8):
        for j in range(-8, 8):
            if (i+j) % 2:
                paint(mask(turn([(i*step, j*step), ((i+1)*step, j*step), ((i+1)*step, (j+1)*step), (i*step, (j+1)*step)], ang)), b)
    for k in range(-8, 9):
        for p, q in (((k*step, -2000), (k*step, 2000)), ((-2000, k*step), (2000, k*step))):
            seams.append(turn(np.linspace(p, q, 500), ang))
    for P in seams: cv2.polylines(img, [px(P)], False, tuple(float(v) for v in a*.6), 4, cv2.LINE_AA, 4)
    lt = a+(230-a)*.32
    for off in (-17, 17): stitches([P+(off, 0) for P in seams], lt, 4, 18, 14, .6)
def centre(outer, inner, r=600):
    cut(circle(0, 0, r), outer, 22); cut(circle(0, 0, r-78), inner, 14)
    stitches([circle(0, 0, q, 500) for q in (r-190, r-290, r-390)], inner+(230-inner)*.32, 4, 18, 14, .6)
def binding(dark, light):
    m = mask(sq(1030)); cv2.fillPoly(m, [px(sq(962))], 0, cv2.LINE_AA, 4)
    cut(m, dark, 14, False)
    stitches([sq(992), sq(948), sq(928)], light, 6, 22, 15, .9)
def finish(name):
    g = cv2.GaussianBlur(rng.normal(0, 1, (S, S)).astype(np.float32), (0, 0), 1.1)
    mo = cv2.resize(rng.normal(0, 1, (40, 40)).astype(np.float32), (S, S), interpolation=cv2.INTER_CUBIC)
    a = cv2.GaussianBlur(rng.normal(0, 1, (S, S)).astype(np.float32), (0, 0), sigmaX=7, sigmaY=.7)
    b = cv2.GaussianBlur(rng.normal(0, 1, (S, S)).astype(np.float32), (0, 0), sigmaX=.7, sigmaY=7)
    out = np.clip(img*(1+(a/a.std()+b/b.std())[..., None]*.028)+(g*9+mo*5)[..., None], 0, 255).astype(np.uint8)
    b = io.BytesIO(); Image.fromarray(out).save(b, 'JPEG', quality=90)
    (pathlib.Path(__file__).resolve().parents[1]/'art'/('%s.svg' % name)).write_text('<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 2048 2048"><image width="2048" height="2048" href="data:image/jpeg;base64,%s"/></svg>' % base64.b64encode(b.getvalue()).decode())

CREAM, GOLD = C(230, 220, 192), C(232, 164, 60)

def astrology():
    deep, mid, pale, ink = C(16, 56, 76), C(30, 90, 112), C(184, 220, 222), C(10, 36, 52)
    patchwork(C(24, 76, 100), C(36, 100, 122))
    for k in range(12):
        a0, a1 = k*PI/6, (k+1)*PI/6
        cut(np.vstack([circle(0, 0, 700, 30, a0, a1), circle(0, 0, 540, 30, a1, a0)]), pale if k % 2 else mid, 16, inset=10, w=4)
    cut(circle(0, 0, 540), ink, 18)
    stitches([circle(0, 0, q, 500) for q in (500, 390, 270, 150)], C(130, 170, 180), 4, 18, 14, .6)
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 96)
    for k in range(12):
        a = -3*PI/4+k*PI/6; x, y = 620*math.cos(a)+H, 620*math.sin(a)+H
        im = Image.new('L', (S, S), 0); ImageDraw.Draw(im).text((x, y), chr(0x2648+k)+'\ufe0e', font=f, fill=255, anchor='mm', stroke_width=2, stroke_fill=255)
        paint(np.asarray(im.rotate(45, Image.BICUBIC, center=(x, y))), ink if int((a % (2*PI))/(PI/6)) % 2 else CREAM)
    for (x, y, moon) in ((-700, -700, False), (700, 700, True)):
        up(x, y)
        for i in range(16): cut(petal(x, y, i*PI/8, 265 if i % 2 == 0 else 205, 34), CREAM if i % 2 == 0 else GOLD, 9, inset=8, w=4)
        cut(circle(x, y, 150), mid, 12)
        if moon:
            m = mask(circle(x, y, 108)); cv2.fillPoly(m, [px(rot(circle(x+48, y-38, 98)))], 0, cv2.LINE_AA, 4); cut(m, CREAM, 10); cut(star(x+52, y-30, 42, 4, .3), GOLD, 5, False)
        else: cut(circle(x, y, 96), GOLD, 10); cut(circle(x, y, 44), CREAM, 6)
        down()
    for x, y in ((700, -700), (-700, 700)):
        up(x, y); cut(circle(x, y, 92), pale, 12); cut(petal(x-150, y+55, -.35, 320, 30), GOLD, 8, inset=7, w=4)
        cut(circle(x, y, 92, 60, PI-.35, 2*PI-.35), pale, 4); down()
    for pts in ([(-430, -760), (-250, -860), (-60, -790), (130, -880), (330, -800)], [(-340, 800), (-150, 870), (40, 790), (260, 880), (440, 770)],
                [(-800, -430), (-870, -220), (-780, -40), (-860, 170), (-790, 360)], [(820, -380), (870, -170), (780, 30), (880, 220), (800, 420)]):
        stitches([np.array(pts, float)], pale, 5, 20, 13)
        for i, (x, y) in enumerate(pts): cut(star(x, y, 46 if i % 2 == 0 else 32, 8 if i % 2 == 0 else 4), CREAM if i % 3 else GOLD, 6, False)
    binding(ink, pale)

# fingers from the little-finger side to the thumb: base, angle, length, width
FINGERS = [((188, -80), -.21, 128, 43), ((212, -34), -.08, 170, 48), ((222, 17), .02, 188, 50), ((210, 68), .14, 170, 51), ((92, 84), .72, 140, 62)]
def finger(base, ang, ln, w):
    u = np.array((math.cos(ang), math.sin(ang))); n = np.array((-u[1], u[0]))
    side = ((0, .52), (.3, .53), (.45, .45), (.62, .48), (.78, .39), (.92, .37))
    P = [(f, -k) for f, k in side]+[(1.0, -.27), (1.035, 0), (1.0, .27)]+[(f, k) for f, k in side[::-1]]
    return [np.array(base)+u*f*ln+n*k*w for f, k in P]
def hand(x, y, a, s=1.0, mirror=1):
    """one outline: wrist at x,y, fingers along angle a, knuckles, webs and the pad of the thumb"""
    def T(P): return turn(np.asarray(P, float)*(s, s*mirror), a, (x, y))
    webs = [(208, -57), (232, -9), (232, 43), (178, 92)]
    P = [(-20, -66), (30, -74), (95, -95), (150, -106)]
    for i, f in enumerate(FINGERS):
        P += finger(*f)
        if i < 4: P.append(np.array(webs[i]))
    P += [(92, 128), (48, 108), (12, 78), (-20, 68)]
    return mask(T(smooth(P, 10))), T
def glove(x, y, a, col, cuff, s=1.0, mirror=1):
    m, T = hand(x, y, a, s, mirror)
    cut(m, col, 18, inset=9, w=4)
    for by, ex, ey in ((-32, 205, -38), (0, 214, 8), (30, 200, 58)): stitches([T(np.linspace((55, by*.6), (ex, ey), 20))], col*.55 if col.sum() > 470 else CREAM, 4, 14, 10)
    cut(T([(-108, -92), (-8, -72), (-8, 74), (-108, 96)]), cuff, 14)
    for yy in np.linspace(-62, 66, 5): cut(T(circle(-52, yy, 11, 20)), GOLD, 4, False)

def circle_mat():
    night, plum, gold = C(48, 26, 30), C(72, 40, 42), C(188, 142, 52)
    patchwork(C(78, 52, 30), C(104, 74, 34))
    centre(plum, night, 560)
    for k in range(8):
        a = -PI/2+PI/8+k*PI/4
        glove(830*math.cos(a), 830*math.sin(a), a+PI, gold if k in (0, 7) else CREAM, plum if k % 2 else C(120, 52, 46), 1.08, 1 if k % 2 else -1)
    for sx, sy, kind in ((-1, -1, 'moth'), (1, -1, 'key'), (-1, 1, 'key'), (1, 1, 'candle')):
        x, y = sx*750, sy*750; cut(circle(x, y, 170), night, 16); up(x, y)
        if kind == 'moth':
            for m in (-1, 1):
                cut(turn(smooth([(x, y-30), (x+m*80, y-125), (x+m*150, y-95), (x+m*125, y-5), (x, y+10)]), 0), CREAM, 10, inset=9, w=4)
                cut(smooth([(x, y), (x+m*105, y+20), (x+m*95, y+105), (x+m*40, y+115)]), GOLD, 8, inset=8, w=4)
                cut(circle(x+m*92, y-65, 24, 24), C(120, 52, 46), 3, False)
                thread(smooth([(x, y-65), (x+m*20, y-115), (x+m*55, y-145)], 20, False), CREAM, 7)
            cut(petal(x, y-75, PI/2, 175, 26), plum, 7, inset=6, w=3)
        elif kind == 'key':
            cut(smooth([(x-90, y-60), (x, y-120), (x+90, y-60), (x+70, y+10), (x+95, y+95), (x, y+125), (x-95, y+95), (x-70, y+10)]), CREAM, 12)
            cut(circle(x, y-30, 36), night, 4, False); cut([(x-17, y-15), (x+17, y-15), (x+34, y+68), (x-34, y+68)], night, 4, False)
        else:
            cut([(x-32, y-20), (x+32, y-20), (x+32, y+90), (x-32, y+90)], CREAM, 10); cut(circle(x, y+98, 100, 60, ry=28), gold, 8)
            cut(petal(x, y-30, -PI/2, 105, 34), GOLD, 8)
        down()
    binding(night, gold)

def leaves(pts, col, col2, l=72):
    P = smooth(pts, 30, False); stitches([P], col, 8, 26, 8)
    for i, k in enumerate(range(12, len(P)-2, 14)):
        d = P[k+2]-P[k-2]; a = math.atan2(d[1], d[0])+(1 if i % 2 else -1)*.85
        cut(petal(*P[k], a, l, l*.3), col if i % 3 else col2, 7, inset=6, w=3)
def crow(flip):
    def T(P): return turn(np.asarray(P, float)*flip, 0)
    body, wing, dark = C(40, 18, 30), C(70, 34, 52), C(24, 10, 18)
    for k in range(4): cut(T(petal(600, -330, .42+(k-1.5)*.17, 370, 42)), body if k % 2 else wing, 12)
    cut(T(smooth([(150, -600), (300, -690), (450, -630), (600, -510), (720, -350), (650, -240), (500, -280), (350, -360), (230, -470), (130, -530)])), body, 20, thread=C(214, 150, 160))
    cut(T(smooth([(340, -590), (500, -570), (680, -430), (800, -260), (660, -300), (490, -380), (370, -470)])), wing, 14)
    for k in range(5): cut(T(petal(430+k*55, -520+k*38, .66, 230, 34)), C(96, 46, 66) if k % 2 else wing, 9, inset=8, w=4)
    cut(T(circle(215, -585, 105)), body, 12, thread=C(214, 150, 160))
    cut(T(smooth([(140, -640), (40, -590), (-20, -500), (60, -530), (150, -540)])), C(226, 190, 180), 10)
    cut(T(circle(195, -610, 34, 40)), CREAM, 5, False); cut(T(circle(195, -610, 20, 30)), GOLD, 2, False); cut(T(circle(195, -610, 9, 20)), dark, 1, False)
    for a in (-.98, -.74):
        u = np.array((math.cos(a), math.sin(a))); n = np.array((-u[1], u[0])); foot = u*548
        cut(T(taper(np.linspace(u*628+n*14, foot, 12), 30, 24)), GOLD, 6, False)
        for tip in (foot-u*62-n*30, foot-u*70+n*8, foot-u*52+n*46, foot+u*16-n*48):
            cut(T(taper(smooth([foot, (foot+tip)/2+u*12, tip], 14, False), 22, 7)), GOLD, 4, False)

def crow_mat():
    wine, pink = C(108, 32, 52), C(232, 200, 196)
    patchwork(C(96, 26, 46), C(122, 36, 58))
    centre(C(214, 172, 172), wine, 560)
    leaves([(-960, -200), (-760, -330), (-640, -520), (-430, -600), (-330, -820)], pink, C(186, 120, 130))
    leaves([(960, 200), (760, 330), (640, 520), (430, 600), (330, 820)], pink, C(186, 120, 130))
    leaves([(-80, -950), (140, -820), (420, -870), (650, -760), (950, -790)], pink, C(186, 120, 130))
    leaves([(80, 950), (-140, 820), (-420, 870), (-650, 760), (-950, 790)], pink, C(186, 120, 130))
    crow(1); crow(-1)
    for x, y, eye in ((-690, -690, True), (690, 690, False)):
        for i in range(24): cut(petal(x, y, i*PI/12, 265 if i % 2 == 0 else 225, 17), pink, 4, False)
        cut(circle(x, y, 190), C(56, 16, 30), 14); up(x, y)
        if eye:
            cut(np.vstack([petal(x-150, y, 0, 300, 95)]), CREAM, 10); cut(circle(x, y, 66), C(108, 32, 52), 6); cut(circle(x, y, 40), GOLD, 4); cut(circle(x, y, 16), C(36, 10, 20), 2, False)
        else:
            for dx, t in ((-80, -30), (0, -80), (80, -5)):
                cut([(x+dx-26, y+t), (x+dx+26, y+t), (x+dx+26, y+105), (x+dx-26, y+105)], CREAM, 8, inset=8, w=4); cut(petal(x+dx, y+t-4, -PI/2, 82, 25), GOLD, 6, False)
        down()
    binding(C(52, 14, 28), pink)

def spiral(start, ctrl, curl_r, sign, turns=1.25):
    P = smooth([start]+ctrl, 30, False)
    d = P[-1]-P[-6]; a = math.atan2(d[1], d[0]); c = P[-1]+curl_r*np.array((math.cos(a+sign*PI/2), math.sin(a+sign*PI/2)))
    t = np.linspace(0, turns*2*PI, 90); r = curl_r*(1-.62*t/t[-1]); a0 = a-sign*PI/2
    return np.vstack([P, c+np.c_[r*np.cos(a0+sign*t), r*np.sin(a0+sign*t)]])
def deep():
    sea, sea2, ink, foam, rust = C(104, 150, 146), C(128, 170, 162), C(20, 48, 56), C(222, 232, 214), C(178, 66, 42)
    patchwork(C(60, 108, 112), C(78, 126, 126))
    for y0, col in ((520, C(52, 96, 102)), (680, C(40, 80, 90)), (830, C(28, 62, 74))):
        x = np.linspace(-1040, 1040, 300)
        cut(np.vstack([np.c_[x, y0+45*np.sin(x/105+y0)], [(1040, 1040), (-1040, 1040)]]), col, 14)
    centre(sea2, sea, 540)
    def coral(x, y, a, l, col, depth=3):
        e = (x+l*math.cos(a), y+l*math.sin(a))
        cut(mask(taper(np.linspace((x, y), e, 16), 16+depth*11, 8+depth*11), circle(*e, 4+depth*5.5)), col, 6, False)
        if depth: coral(*e, a-.6, l*.75, col, depth-1); coral(*e, a+.5, l*.72, col, depth-1)
    for x, y, a, col in ((820, 940, -1.75, foam), (560, 960, -1.3, ink), (260, 970, -1.8, foam), (-200, 980, -1.4, ink), (-860, 920, -1.1, foam), (960, 420, -2.6, ink), (970, 120, -2.9, foam)):
        coral(x, y, a, 120, col)
    head = (-540, -590)
    arms = [spiral((-440, -600), [(-100, -760), (300, -800), (600, -700)], 130, 1),
            spiral((-440, -540), [(-60, -620), (400, -550), (720, -380)], 125, 1),
            spiral((-450, -500), [(0, -440), (420, -240), (620, 60)], 135, 1),
            spiral((-500, -500), [(-300, -200), (60, 60), (350, 300)], 110, 1),
            spiral((-550, -500), [(-640, -100), (-580, 300), (-400, 600)], 125, -1),
            spiral((-610, -520), [(-800, -200), (-840, 160), (-740, 420)], 110, -1),
            spiral((-520, -500), [(-430, -100), (-270, 320), (-20, 660)], 115, -1)]
    for P in arms:
        cut(taper(P, 140, 22), rust, 18, thread=C(236, 190, 160), inset=9, w=4)
        T = np.gradient(P, axis=0); N = np.c_[-T[:, 1], T[:, 0]]/(np.hypot(*T.T)+1e-9)[:, None]
        d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; s = 120.0
        while s < d[-1]-30:
            i = np.searchsorted(d, s); r = 17*(1-s/d[-1])+7
            q = P[i]+N[i]*(140-(140-22)*i/len(P))*.19
            cut(circle(*q, r, 30), foam, 4, False); cut(circle(*q, r*.34, 16), rust*.8, 1, False); s += r*3.6
    cut(turn(smooth([(-190, -20), (-130, -170), (60, -190), (200, -60), (170, 110), (10, 150), (-140, 110)]), -.2, head), rust, 22, thread=C(236, 190, 160))
    for dx, dy, r in ((-70, -90, 26), (20, -110, 19), (80, -50, 30), (-10, -30, 17), (-100, 0, 20), (55, 30, 14)): cut(circle(head[0]+dx, head[1]+dy, r, 30), C(232, 180, 150), 4, False)
    for ex, ey in ((-505, -490), (-390, -530)):
        cut(circle(ex, ey, 46), foam, 8); cut(circle(ex, ey, 24), GOLD, 3, False); cut(circle(ex, ey, 11, 20, ry=6), ink, 1, False)
    t = np.linspace(0, 4*PI, 200); r = 9*np.exp(t*.205)
    cut(circle(790, 700, 120), foam, 12); stitches([np.c_[800+r*np.cos(t), 690+r*np.sin(t)]], rust, 9, 30, 6)
    binding(ink, foam)

def palm():
    rust, dark, skin = C(150, 58, 30), C(64, 28, 18), C(232, 214, 180)
    patchwork(C(136, 52, 28), C(164, 74, 32))
    a = math.atan2(-.62, -.78)
    for k in range(24):
        cut(np.vstack([(0, 0), circle(0, 0, 690, 12, k*PI/12, (k+1)*PI/12)]), C(186, 100, 34) if k % 2 else C(160, 66, 30), 8, inset=10, w=4)
    cut(circle(0, 0, 520), rust, 18)
    m, T = hand(330, 250, a, 2.35, -1)
    cut(T([(-700, -215), (-150, -125), (-150, 115), (-700, 205)]), C(34, 58, 70), 24, thread=C(210, 190, 140))
    for yy in (-95, -32, 32, 95): stitches([T([(-620, yy*1.6), (-170, yy)])], C(120, 146, 150), 6, 26, 16)
    cut(T(smooth([(-175, -135), (-90, -128), (25, -100), (25, 95), (-90, 122), (-175, 130), (-160, 0)], 10)), dark, 18, thread=GOLD)
    for x0 in (-140, -5): cut(T(taper(np.linspace((x0, -112+(x0+140)*.09), (x0, 108-(x0+140)*.09), 12), 24, 24)), GOLD, 7, False)
    for yy in (-66, -22, 22, 66): cut(T(star(-72, yy, 25, 4, .38)), CREAM, 4, False)
    cut(m, skin, 26, inset=15)
    for pts in ([(60, -40), (120, 10), (190, -5)], [(40, 0), (105, 55), (185, 50)], [(20, 40), (70, -25), (150, -65)]):
        thread(T(smooth(pts, 30, False)), C(150, 50, 34), 9)
    for base, ang, ln, wd in FINGERS:
        for f in (.33, .66):
            c = np.array(base)+ln*f*np.array((math.cos(ang), math.sin(ang))); n = np.array((-math.sin(ang), math.cos(ang)))*wd*.34
            stitches([T(np.linspace(c-n, c+n, 20))], C(120, 80, 60), 5, 14, 9)
    c = T([(105, -8)])[0]
    cut(petal(c[0]-135, c[1], 0, 270, 80), CREAM, 10, thread=dark); cut(circle(*c, 60), C(150, 100, 30), 6); cut(circle(*c, 27), dark, 3, False); cut(circle(c[0]-14, c[1]-14, 10, 20), CREAM, 1, False)
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 74)
    for x, y, g in ((-715, -410, '\u2643'), (-600, -610, '\u2644'), (-370, -725, '\u2609'), (-80, -740, '\u263f'), (-705, 280, '\u2640'), (150, 730, '\u2642'), (715, -140, '\u263d')):
        cut(circle(x, y, 78), CREAM, 12)
        im = Image.new('L', (S, S), 0); ImageDraw.Draw(im).text((x+H, y+H), g, font=f, fill=255, anchor='mm', stroke_width=2, stroke_fill=255); paint(np.asarray(im.rotate(45, Image.BICUBIC, center=(x+H, y+H))), dark)
    binding(dark, GOLD)
    for k in np.linspace(-780, 780, 9):
        for x, y, rot in ((k, -865, 0), (k, 865, 0), (-865, k, PI/2), (865, k, PI/2)):
            if (x, y) not in ((-780, -865),):
                cut(turn(petal(-52, 0, 0, 104, 30), rot, (x, y)), CREAM, 5, False); cut(circle(x, y, 17, 20), dark, 1, False)

def sky():
    navy, blue, ink, pale, gold = C(30, 52, 96), C(42, 68, 116), C(16, 26, 52), C(196, 208, 226), C(196, 156, 70)
    patchwork(C(22, 36, 70), C(34, 54, 98))
    cut(circle(0, 0, 920), pale, 24)
    for k in range(16): cut(np.vstack([(0, 0), circle(0, 0, 880, 16, k*PI/8, (k+1)*PI/8)]), navy if k % 2 else blue, 6, inset=9, w=3)
    cut(circle(0, 0, 330), ink, 16)
    stitches([circle(0, 0, q, 600) for q in (250, 170, 460, 620, 780)], C(130, 150, 190), 4, 18, 14, .7)
    stitches([circle(90, -40, 640, 600)], gold, 14, 44, 24)
    x = np.linspace(-900, 900, 240); y = .34*x+260*np.sin(x/560)+90
    disc = mask(circle(0, 0, 868, 300))
    for off, wid, col in ((0, 190, C(84, 112, 164)), (-14, 96, C(118, 146, 192))):
        top = y+off-wid/2-26*np.sin(x/61)-14*np.sin(x/23); bot = y+off+wid/2+24*np.sin(x/77+2)+12*np.sin(x/29)
        cut(cv2.min(mask(np.vstack([np.c_[x, top], np.c_[x, bot][::-1]])), disc), col, 6, inset=10, w=3)
    for k in range(520):
        t = rng.uniform(-850, 850); yy = .34*t+260*math.sin(t/560)+90+rng.normal(0, 62)
        if math.hypot(t, yy) < 850: cut(circle(t, yy, rng.uniform(3, 8), 8), CREAM if k % 4 else GOLD, 2, False)
    for k in range(420):
        a, rr = rng.uniform(0, 2*PI), 850*math.sqrt(rng.uniform(.12, 1))
        cut(circle(rr*math.cos(a), rr*math.sin(a), rng.uniform(3, 6), 8), pale, 2, False)
    for k in range(96):
        a = k*PI/48; u = np.array((math.cos(a), math.sin(a)))
        stitches([np.linspace(u*884, u*(914 if k % 8 == 0 else 902), 8)], ink, 7, 40, 1)
    stitches([circle(0, 0, 846, 600)], gold, 8, 30, 20)
    cut(circle(0, 0, 360), pale, 16, inset=8, w=3); cut(circle(0, 0, 330), ink, 12)
    stitches([circle(0, 0, q, 500) for q in (260, 180, 100)], C(130, 150, 190), 4, 18, 14, .7)
    R = np.random.RandomState(3)
    placed = []
    while len(placed) < 30:
        a, r = R.uniform(0, 2*PI), R.uniform(390, 800); c = np.array((r*math.cos(a), r*math.sin(a)))
        if all(np.linalg.norm(c-q) > 185 for q in placed):
            placed.append(c); pts = c+R.uniform(-100, 100, (R.randint(4, 7), 2)); pts = pts[np.argsort(pts[:, 0])]
            stitches([pts], CREAM, 6, 18, 8)
            for i, p in enumerate(pts): cut(star(*p, 32 if i == 1 else 19, 4, .34), GOLD if i == 1 else CREAM, 4, False)
    for sx, sy in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        x, y = sx*790, sy*790; cut(circle(x, y, 135), ink, 14)
        if sx == 1 and sy == 1:
            for i in range(16): cut(petal(x, y, i*PI/8, 128, 18), gold, 4, False)
            cut(circle(x, y, 68), GOLD, 8)
        else:
            cut(circle(x, y, 108), pale, 10)
            for dx, dy, r in ((-35, -30, 30), (30, 20, 40), (-20, 50, 17)): cut(circle(x+dx, y+dy, r, 30), C(150, 166, 196), 3, True, inset=6, w=3)
    binding(ink, pale)

def face(x, y, r, col, lid):
    cut(circle(x, y, r), col, 16); d = C(80, 44, 30); up(x, y)
    for m in (-1, 1):
        if lid: thread(smooth([(x+m*r*.16, y-r*.14), (x+m*r*.36, y-r*.04), (x+m*r*.56, y-r*.14)], 20, False), d, 10)
        else:
            cut(petal(x+m*r*.36-r*.19, y-r*.14, 0, r*.38, r*.11), CREAM, 4, False); cut(circle(x+m*r*.36, y-r*.14, r*.085), d, 1, False)
        thread(smooth([(x+m*r*.12, y-r*.3), (x+m*r*.36, y-r*.42), (x+m*r*.62, y-r*.28)], 20, False), d, 9)
        cut(circle(x+m*r*.52, y+r*.2, r*.13, 30), C(188, 84, 56), 2, False)
    thread(smooth([(x, y-r*.26), (x+r*.03, y+r*.14), (x-r*.1, y+r*.22), (x, y+r*.25)], 20, False), d, 8)
    cut(smooth([(x-r*.26, y+r*.44), (x-r*.08, y+r*.38), (x, y+r*.42), (x+r*.08, y+r*.38), (x+r*.26, y+r*.44), (x, y+r*.6)], 8), C(158, 52, 40), 4, False); down()
def sunmoon():
    global img
    dark, dark2, light, gold, red = C(40, 30, 24), C(62, 46, 32), C(214, 196, 156), C(196, 148, 56), C(150, 56, 36)
    patchwork(dark, C(54, 40, 30))
    d = np.linspace(-1100, 1100, 200); edge = np.c_[d, -d+40*np.sin(d/90)]
    m = cut(np.vstack([edge, [(-1100, -1100)]]), light, 26, False)
    s = (-480, -480)
    for k in range(32):
        wedge = mask([s, (s[0]+2400*math.cos(k*PI/16), s[1]+2400*math.sin(k*PI/16)), (s[0]+2400*math.cos((k+1)*PI/16), s[1]+2400*math.sin((k+1)*PI/16))])
        if k % 2: cut(cv2.min(wedge, m), C(186, 164, 122), 5, inset=10, w=4)
    stitches([edge+(14, 14), edge-(26, 26)], light, 7)
    for i in range(16):
        a = i*PI/8
        if i % 2 == 0: cut(petal(s[0], s[1], a, 440, 56), gold, 12)
        else: cut(taper(smooth([(s[0]+170*math.cos(a), s[1]+170*math.sin(a)), (s[0]+250*math.cos(a+.11), s[1]+250*math.sin(a+.11)), (s[0]+320*math.cos(a-.07), s[1]+320*math.sin(a-.07)), (s[0]+400*math.cos(a+.03), s[1]+400*math.sin(a+.03))], 20, False), 56, 8), red, 10, inset=7, w=3)
    face(*s, 215, C(232, 214, 176), False)
    x, y = 460, 460
    for i in range(24): cut(petal(x, y, i*PI/12, 340, 28), gold if i % 2 == 0 else dark2, 7, inset=6, w=3)
    cut(circle(x, y, 250), dark2, 14); face(x, y, 200, C(198, 184, 158), True)
    R = np.random.RandomState(8); pts = []
    while len(pts) < 24:
        c = R.uniform(-850, 850, 2)
        if c.sum() > 220 and math.hypot(c[0]-x, c[1]-y) > 410 and all(np.linalg.norm(c-q) > 170 for q in pts):
            pts.append(c); cut(star(*c, R.uniform(30, 54), 8 if len(pts) % 3 == 0 else 4, .36), gold if len(pts) % 3 == 0 else light, 6, False)
    binding(C(28, 20, 16), light)

def pad(x, y, r, a, col):
    cut(np.vstack([(x, y), circle(x, y, r, 80, a+.28, a+2*PI-.28)]), col, 12, inset=9, w=4)
    for k in range(1, 7):
        t = a+k*2*PI/7; stitches([np.linspace((x, y), (x+r*.74*math.cos(t), y+r*.74*math.sin(t)), 20)], col+(230-col)*.45, 4, 14, 10)
def lotus(x, y, r):
    for k in range(9): cut(petal(x, y, k*2*PI/9, r, r*.26), CREAM, 8, inset=6, w=3)
    for k in range(6): cut(petal(x, y, k*PI/3+.4, r*.6, r*.18), C(196, 208, 236), 5, inset=5, w=3)
    cut(circle(x, y, r*.18), GOLD, 4, False)
def koi(path):
    P = smooth(path, 30, False); n = len(P); t = np.linspace(0, 1, n)
    W = 175*np.sin(PI*(.12+.83*t))**.8*(1-.55*t)
    T = np.gradient(P, axis=0); N = np.c_[-T[:, 1], T[:, 0]]/np.hypot(*T.T)[:, None]
    L, Rr = P+N*W[:, None]/2*1.35, P-N*W[:, None]/2*1.35
    d = P[-1]-P[-5]; a = math.atan2(d[1], d[0]); orange, white = C(230, 104, 48), C(236, 236, 240)
    for off in (-.45, .45): cut(petal(*P[-4], a+off, 200, 48), orange, 12)
    for m, side in ((1, L), (-1, Rr)):
        d0 = P[int(n*.3)]-P[int(n*.3)-5]; a0 = math.atan2(d0[1], d0[0])
        cut(petal(*side[int(n*.27)], a0+m*.85, 150, 42), C(176, 188, 226), 9)
    body = cut(mask(np.vstack([L, Rr[::-1]]), circle(*P[0], W[0]*.66)), white, 20, thread=C(96, 110, 170))
    for f, r, col in ((.14, 66, orange), (.45, 80, orange), (.73, 46, orange), (.6, 34, C(42, 44, 70))):
        i = int(n*f); cut(cv2.min(mask(circle(*P[i], r)), body), col, 4, inset=8, w=4)
    d0 = P[6]-P[0]; a0 = math.atan2(d0[1], d0[0])
    for m in (-1, 1):
        e = P[int(n*.06)]+np.array((-math.sin(a0), math.cos(a0)))*m*40
        cut(circle(*e, 19, 24), C(22, 24, 48), 3, False); cut(circle(e[0]-5, e[1]-5, 6, 12), CREAM, 1, False)
def water():
    deep, mid, pale = C(46, 62, 128), C(66, 86, 160), C(150, 170, 222)
    patchwork(C(32, 42, 96), C(44, 56, 116))
    R = np.random.RandomState(4)
    ring = [(c*150, -790) for c in range(-5, 6)]+[(790, c*150) for c in range(-5, 6)]+[(c*150, 790) for c in range(-5, 6)]+[(-790, c*150) for c in range(-5, 6)]
    for k, (x, y) in enumerate(ring):
        pad(x+R.uniform(-60, 60), y+R.uniform(-60, 60), R.uniform(95, 165), R.uniform(0, 6), [C(94, 116, 190), C(122, 144, 208), C(74, 96, 170)][k % 3])
    centre(pale, deep, 590)
    koi([(120, -610), (-160, -640), (-440, -490), (-600, -240), (-640, 30)])
    koi([(-120, 610), (160, 640), (440, 490), (600, 240), (640, -30)])
    lotus(-750, -720, 150); lotus(750, 730, 150); lotus(780, -640, 100); lotus(-690, 780, 100)
    binding(C(24, 30, 76), pale)

ALL = {'astrology': astrology, 'circle': circle_mat, 'crow': crow_mat, 'deep': deep, 'palm': palm, 'sky': sky, 'sunmoon': sunmoon, 'water': water}
names = sys.argv[1:] or list(ALL)
for n in names:
    ALL[n](); finish(n); print(n, flush=True)


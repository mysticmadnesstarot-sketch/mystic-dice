# Astrology: a night-sky atlas. Deep blue ground, cream linework, a little coral.
from paint import *
NAVY, DEEP, CREAM, CORAL, SKY = rgb(10, 40, 58), rgb(36, 96, 116), rgb(204, 228, 226), rgb(240, 164, 52), rgb(116, 170, 180)
ground(NAVY)
yy, xx = np.mgrid[0:S, 0:S]; rr = np.hypot(xx-O, yy-O).astype(np.float32)
glow = np.exp(-((rr-640)/330)**2)[..., None]          # the lighter step blooms out of the wheel
img += (DEEP-img)*glow*.85
img += (rgb(6, 26, 42)-img)*np.clip((rr-1000)/600, 0, 1)[..., None]; del yy, xx, rr, glow
# fine engraved rings and rays: the detail is all line
for k, r in enumerate(range(660, 1500, 34)): line(circle(0, 0, r, 500), 1.6, SKY, max(.06, .34-k*.014), closed=True)
for i in range(144):
    a = i*math.pi/72; r1 = 880 if i % 4 == 0 else 790 if i % 2 == 0 else 730
    line([(650*math.cos(a), 650*math.sin(a)), (r1*math.cos(a), r1*math.sin(a))], 2, SKY, .42)
for _ in range(1500):
    x, y = rng.uniform(-1448, 1448, 2)
    if abs(x)+abs(y) < 1400: dot(x, y, rng.choice([1.8, 2.6, 3.6], p=[.6, .3, .1]), CREAM, rng.uniform(.25, .8))
# the wheel
fill(circle(0, 0, 622), DEEP); fill(circle(0, 0, 488), NAVY)
for i in range(360):
    a = i*math.pi/180; line([(490*math.cos(a), 490*math.sin(a)), (506*math.cos(a), 506*math.sin(a))], 2, CREAM, .75)
    line([(150*math.cos(a), 150*math.sin(a)), ((182 if i % 3 == 0 else 168)*math.cos(a), (182 if i % 3 == 0 else 168)*math.sin(a))], 1.6, SKY, .5 if i % 2 == 0 else 0)
for r, w in ((622, 8), (602, 3), (508, 3), (488, 8), (420, 2)): line(circle(0, 0, r), w, CREAM, closed=True)
for i in range(72):
    a = i*math.pi/36; line([(602*math.cos(a), 602*math.sin(a)), (622*math.cos(a), 622*math.sin(a))], 3, CREAM)
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 76)
for i in range(12):
    a = i*math.pi/6-math.pi/2; e = a+math.pi/12
    line([(488*math.cos(e), 488*math.sin(e)), (622*math.cos(e), 622*math.sin(e))], 4, CREAM)
    g = Image.new('L', (130, 130), 0); ImageDraw.Draw(g).text((65, 65), chr(0x2648+i)+'\ufe0e', 255, font=font, anchor='mm')
    g = np.array(g); x, y = int(555*math.cos(a))+O-65, int(555*math.sin(a))+O-65
    m = np.zeros((S, S), np.uint8); m[y:y+130, x:x+130] = g; paint(m, CREAM)
for r in (160, 300): line(circle(0, 0, r), 2, SKY, .35, closed=True)
for i in range(12):
    a = i*math.pi/6-math.pi/2+math.pi/12; line([(0, 0), (420*math.cos(a), 420*math.sin(a))], 2, SKY, .28)
def rays(y, n, r0, r1, col):
    for i in range(n):
        a = i*2*math.pi/n-math.pi/2; L = r1 if i % 2 == 0 else r0+(r1-r0)*.55
        fill([(r0*math.cos(a-.055), y+r0*math.sin(a-.055)), (L*math.cos(a), y+L*math.sin(a)), (r0*math.cos(a+.055), y+r0*math.sin(a+.055))], col)
# sun above
y = -940; fill(circle(0, y, 232), NAVY); rays(y, 32, 167, 292, CREAM); fill(circle(0, y, 180), NAVY); fill(circle(0, y, 167), DEEP); fill(circle(0, y, 62), CORAL)
for i in range(96):
    a = i*math.pi/48; r1 = 164 if i % 2 == 0 else 134
    line([(74*math.cos(a), y+74*math.sin(a)), (r1*math.cos(a), y+r1*math.sin(a))], 2.4, CREAM, .85)
line(circle(0, y, 180), 7, CREAM, closed=True)
for r in (132, 98): line(circle(0, y, r), 4, CREAM, .85, closed=True)
dot(0, y, 26, CREAM)
# moon below, the same size
y = 940; fill(circle(0, y, 232), NAVY); rays(y, 32, 167, 292, CREAM); fill(circle(0, y, 180), NAVY); line(circle(0, y, 180), 7, CREAM, closed=True)
fill(circle(0, y, 151), CREAM); fill(circle(58, y-26, 132), NAVY)
for r in (112, 92, 72, 52, 32): line(circle(0, y, r), 2, SKY, .6, closed=True)
for x, yy, r in ((-108, y+30, 20), (-62, y+112, 12), (-120, y-48, 9)): dot(x, yy, r, SKY, .7)
def star4(x, y, r, col):
    a = np.arange(8)*math.pi/4-math.pi/2; rr = np.where(np.arange(8) % 2 == 0, r, r*.2); fill(np.c_[x+rr*np.cos(a), y+rr*np.sin(a)], col)
star4(55, 915, 44, CORAL)
# constellations either side, mirrored in weight
def constel(pts):
    for p, q in zip(pts, pts[1:]): line([p, q], 3, SKY, .9)
    for i, (x, y) in enumerate(pts):
        if i % 2 == 0: star4(x, y, 30, CREAM)
        else: dot(x, y, 10, CREAM)
for s in (-1, 1):
    constel([(s*x, y) for x, y in ((330, -740), (470, -690), (520, -590), (680, -560), (720, -440))])
    constel([(s*x, y) for x, y in ((330, 740), (500, 700), (560, 590), (660, 600), (760, 430))])
    x = s*860; dot(x, 0, 62, NAVY); line(circle(x, 0, 64), 7, CREAM, closed=True)
    for yy_ in range(-48, 56, 16): line([(x-math.sqrt(62**2-yy_**2), yy_), (x+math.sqrt(62**2-yy_**2), yy_)], 3, CREAM, .7)
    line(turn(circle(x, 0, 108)*[1, 1], 0), 3, CREAM, .5, closed=True)
    t = np.linspace(0, 2*math.pi, 120); line(turn(np.c_[x+104*np.cos(t), 30*np.sin(t)], -.4, (x, 0)), 7, CREAM)
for d, w in ((30, 9), (62, 3), (96, 3)): line(dia(d), w, CREAM, closed=True)
for k in range(4):
    a0, a1 = dia(79)[k], dia(79)[(k+1) % 4]
    for t in np.linspace(.04, .96, 24): star4(*(a0+(a1-a0)*t), 14, CORAL if int(t*100) % 2 else CREAM)
finish('astrology', (21, 30, 56), 5, 3)

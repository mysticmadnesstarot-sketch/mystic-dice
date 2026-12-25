# Astrology: a night-sky atlas. Deep blue ground, cream linework, a little coral.
from paint import *
NAVY, DEEP, CREAM, CORAL, SKY = rgb(38, 24, 92), rgb(24, 20, 66), rgb(255, 214, 120), rgb(244, 92, 112), rgb(92, 214, 224)
ground(NAVY)
def cloud(x, y, r, col, a):
    m = np.zeros((S//8, S//8), np.float32); cv2.circle(m, (int((x+O)/8), int((y+O)/8)), int(r/8), 1.0, -1)
    m = cv2.GaussianBlur(m, (0, 0), r/17)
    wob = cv2.resize(rng.rand(26, 26).astype(np.float32), (S//8, S//8), interpolation=cv2.INTER_CUBIC)
    al = np.clip(cv2.resize(m*(.35+1.3*wob), (S, S))*a, 0, 1)[..., None]; img[:] += (col-img)*al
for x, y, r, col, a in ((-700, -520, 640, rgb(190, 50, 160), .95), (760, 540, 660, rgb(20, 150, 170), .95), (720, -640, 520, rgb(36, 90, 200), .9),
                        (-760, 640, 520, rgb(214, 76, 110), .85), (0, 0, 900, rgb(92, 50, 160), .45)):
    cloud(x, y, r, col, a)
for _ in range(1500):
    x, y = rng.uniform(-1448, 1448, 2)
    if abs(x)+abs(y) < 1400: dot(x, y, rng.choice([1.8, 2.6, 3.6], p=[.6, .3, .1]), CREAM, rng.uniform(.25, .8))
# the wheel
fill(circle(0, 0, 622), DEEP); fill(circle(0, 0, 488), NAVY)
ELEM = (rgb(226, 74, 62), rgb(38, 150, 100), rgb(238, 166, 50), rgb(30, 128, 186))
for i in range(12):
    a0 = i*math.pi/6-math.pi/2-math.pi/12; t = np.linspace(a0, a0+math.pi/6, 40)
    fill(np.vstack([np.c_[622*np.cos(t), 622*np.sin(t)], np.c_[488*np.cos(t[::-1]), 488*np.sin(t[::-1])]]), ELEM[i % 4])
for r, w in ((622, 8), (602, 3), (508, 3), (488, 8), (420, 2)): line(circle(0, 0, r), w, CREAM, closed=True)
for i in range(72):
    a = i*math.pi/36; line([(602*math.cos(a), 602*math.sin(a)), (622*math.cos(a), 622*math.sin(a))], 3, CREAM)
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 76)
for i in range(12):
    a = i*math.pi/6-math.pi/2; e = a+math.pi/12
    line([(488*math.cos(e), 488*math.sin(e)), (622*math.cos(e), 622*math.sin(e))], 4, CREAM)
    g = Image.new('L', (130, 130), 0); ImageDraw.Draw(g).text((65, 65), chr(0x2648+i)+'\ufe0e', 255, font=font, anchor='mm')
    g = np.array(g); x, y = int(555*math.cos(a))+O-65, int(555*math.sin(a))+O-65
    m = np.zeros((S, S), np.uint8); m[y:y+130, x:x+130] = g; paint(m, rgb(255, 244, 214))
for r in (160, 300): line(circle(0, 0, r), 2, SKY, .35, closed=True)
for i in range(12):
    a = i*math.pi/6-math.pi/2+math.pi/12; line([(0, 0), (420*math.cos(a), 420*math.sin(a))], 2, SKY, .28)
def rays(y, n, r0, r1, col):
    for i in range(n):
        a = i*2*math.pi/n-math.pi/2; L = r1 if i % 2 == 0 else r0+(r1-r0)*.55
        fill([(r0*math.cos(a-.055), y+r0*math.sin(a-.055)), (L*math.cos(a), y+L*math.sin(a)), (r0*math.cos(a+.055), y+r0*math.sin(a+.055))], col)
# sun above
y = -940; fill(circle(0, y, 232), NAVY); rays(y, 32, 167, 292, CREAM); fill(circle(0, y, 180), NAVY); fill(circle(0, y, 167), CORAL)
line(circle(0, y, 180), 7, CREAM, closed=True)
for r in (132, 98): line(circle(0, y, r), 4, CREAM, .85, closed=True)
dot(0, y, 34, CREAM)
# moon below, the same size
y = 940; fill(circle(0, y, 232), NAVY); rays(y, 32, 167, 292, CREAM); fill(circle(0, y, 180), NAVY); line(circle(0, y, 180), 7, CREAM, closed=True)
fill(circle(0, y, 151), CREAM); fill(circle(58, y-26, 132), NAVY)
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
    x = s*860; dot(x, 0, 62, rgb(240, 110, 70) if s < 0 else rgb(64, 190, 200)); dot(x-18, -18, 26, rgb(255, 196, 120) if s < 0 else rgb(170, 240, 236), .8)
    line(turn(circle(x, 0, 108)*[1, 1], 0), 3, CREAM, .5, closed=True)
    t = np.linspace(0, 2*math.pi, 120); line(turn(np.c_[x+104*np.cos(t), 30*np.sin(t)], -.4, (x, 0)), 7, CREAM)
for d, w in ((30, 9), (62, 3), (96, 3)): line(dia(d), w, CREAM, closed=True)
for k in range(4):
    a0, a1 = dia(79)[k], dia(79)[(k+1) % 4]
    for t in np.linspace(.04, .96, 24): star4(*(a0+(a1-a0)*t), 14, CORAL if int(t*100) % 2 else CREAM)
finish('astrology', (21, 30, 56), 5, 3)

"""The journal's Moon, charms, ink bottle and the book itself, in 3D. python things.py <out dir> [moon charms ink book]"""
import sys, math, random
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
OUT = sys.argv[1]; ONLY = sys.argv[2:] or ['moon', 'charms', 'ink', 'book']; N = int(__import__('os').environ.get('SAMPLES', 96))

def moon():
    """24 pictures, 15 degrees of the month apart. 0 is new; it lights from the right as it grows."""
    s = fresh(240, 240, N); r = random.Random(11); pits = []
    for _ in range(46):
        a, z = r.uniform(0, math.tau), r.uniform(-1, 1); q = math.sqrt(1 - z * z); pits.append((Vector((q * math.cos(a), q * math.sin(a), z)), r.choice((.07, .1, .13, .19, .27))))
    pits += [(Vector(p).normalized(), k) for p, k in (((-.42, -.8, .4), .3), ((.35, -.88, -.28), .24), ((.1, -.8, .62), .17), ((-.3, -.86, -.4), .15), ((.6, -.75, .25), .13))]
    n, v, f = 220, [], []
    for k in range(n // 2 + 1):
        t = math.pi * k / (n // 2)
        for i in range(n):
            a = i * math.tau / n; p = Vector((math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), -math.cos(t))); up = .012 * noise.noise(p * 3)
            for c, w in pits:
                d = (p - c).length / w
                if d < 1.5: up += (-.05 * (1 - d * d) if d < .86 else .018 * math.exp(-((d - 1) / .17) ** 2)) * min(1, w / .16)
            v.append(p * (1 + up))
    for k in range(n // 2):
        for i in range(n): f.append((k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i))
    add(v, f, mat('#fff0c4', .8, grain=.12, scale=5, vary=.07), smooth=True).data.validate()
    sky('#6f7fe0', .32); key = sun((90, 0, 0), 4.6, '#fff4d6', 4); rim = area((0, 5, 3.5), (0, 0, 0), 3, 120, '#a9b4ff'); camera((0, -10, 0), (0, 0, 0), ortho=2.14)
    for i in range(24):
        a = math.radians(i * 15); d = Vector((math.sin(a), math.cos(a), .0)) # where the sunlight comes from: behind at new, the viewer's side at full
        key.rotation_euler = (-Vector((d.x, d.y, .16))).to_track_quat('-Z', 'Y').to_euler(); save(f'{OUT}/moon-{i:02d}.png')

def charms():
    def stage():
        fresh(192, 192, N); sky('#cfdcff', .75); area((-3, -5, 5), (0, 0, 0), 3, 420, '#fff3df'); area((4, -3, 1), (0, 0, 0), 3, 110, '#ffd0e0'); area((0, 4, 4), (0, 0, 0), 3, 240, '#bcd0ff'); camera((0, -9, 1.1), (0, 0, 0), ortho=2.24)
    curve = lambda fn, n: [fn(i / n * math.tau) for i in range(n)]
    stage(); puff([(p[0] / 16.5, p[1] / 16.5 + .06) for p in curve(lambda t: (-16 * math.sin(t) ** 3, 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)), 96)], mat('#f0445e', .2, coat=.9), .46, (0, 0, -12)); save(f'{OUT}/love.png')
    stage(); st = mat('#8d99b5', .3, metal=.55, coat=.4); rod((-.6, 0, -.8), (.3, 0, .36), .175, .15, mat('#d98a4c', .45, coat=.3), n=24); ball(mat('#d98a4c', .45, coat=.3), (-.62, 0, -.83), (.21, .21, .21)) # a hammer
    q = (0, 45, 0); c = Vector((.4, 0, .5)); a = math.radians(-37); u = Vector((math.cos(a), 0, math.sin(a)))
    rod(c - u * .62, c + u * .5, .35, .35, st, n=32); rod(c + u * .46, c + u * .68, .42, .42, mat('#6f7c9c', .3, metal=.55, coat=.4), n=32); rod(c - u * .8, c - u * .6, .26, .35, mat('#6f7c9c', .3, metal=.55, coat=.4), n=32); save(f'{OUT}/work.png')
    stage(); lathe([(.24, -.42), (.27, -.3), (.42, -.08), (.62, .2), (.68, .48), (.6, .76), (.38, .98), (.1, 1.06), (.01, 1.065)], mat('#ffd34f', .16, coat=.9, glow=.18), (0, 0, -.12), n=56, rot=(0, 10, 0)) # a bulb
    for i in range(3): lathe([(.25, 0), (.29, .04), (.29, .1), (.25, .14)], mat('#7d88a8', .3, metal=.6, coat=.3), (-.075 - i * .026, 0, -.68 - i * .145), n=40, rot=(0, 10, 0))
    ball(mat('#4b5474', .4), (-.165, 0, -1.03), (.15, .15, .1)); save(f'{OUT}/mind.png')
    stage(); slab([(.34, 1.0), (-.72, -.16), (-.1, -.16), (-.34, -1.02), (.72, .24), (.12, .24)], mat('#ffb21e', .2, coat=.9), size=(1.12, 1, 1), thick=.6, bevel=.17, seg=8, rot=(0, 0, -14)); save(f'{OUT}/energy.png')
    stage(); B = lambda c, r, y, d, **k: ball(mat(c, .12, coat=.9, **k), (0, y, 0), (r, d, r), n=56) # the blue glass eye
    B('#1f56c9', .98, 0, .34); B('#f7fbff', .62, -.17, .2); B('#6cc4f2', .4, -.29, .12); B('#14203f', .2, -.375, .06); save(f'{OUT}/intuition.png')

def ink():
    fresh(220, 220, N); sky('#ffe9d0', .5); area((-4, 4, 7), (0, 0, 0), 2.4, 700, '#fff3df'); area((4, -3, 5), (0, 0, 0), 2, 130, '#c9b6ff'); camera((0, 0, 10), (0, 0, 0), ortho=2.3)
    lathe([(.7, 0), (.98, .1), (1.02, .3), (.96, .52), (.76, .68), (.52, .74), (.48, .8), (.56, .86), (.56, .96), (.5, 1.0), (.4, .99), (.38, .9), (.38, .5)], mat('#2a3566', .12, coat=1), n=80); ball(mat('#0a0c1c', .04, coat=1), (0, 0, .78), (.4, .4, .03), n=40); save(f'{OUT}/ink.png')

def book():
    """The cover seen from above, for a nine-slice border: leather, a stitched edge, corner guards and the stacked pages."""
    fresh(1000, 720, N); sky('#ffe6cc', .5); sun((38, -30, 0), 3.3, '#fff0da', 7); area((6, -5, 6), (0, 0, 0), 5, 120, '#c4b4ff'); camera((0, 0, 20), (0, 0, 0), ortho=10)
    def round_box(w, h, z, t, r, m, bevel):
        o, n = [], 14
        for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
            for i in range(n + 1): a = math.radians(a0 + 90 * i / n); o.append((cx + r * math.cos(a), cy + r * math.sin(a)))
        k = len(o); v = [(x, y, z) for x, y in o] + [(x, y, z + t) for x, y in o]
        x = add(v, [tuple(range(k - 1, -1, -1)), tuple(range(k, 2 * k))] + [(i, (i + 1) % k, (i + 1) % k + k, i + k) for i in range(k)], m, smooth=True, bevel=bevel, seg=6); x.modifiers['b'].angle_limit = math.radians(50); return o
    W, H = 9.9, 7.1; leather = mat('#2f7f86', .52, coat=.18, grain=.5, scale=16, vary=.08); round_box(W, H, 0, .34, .62, leather, .15)
    thread = mat('#ffe3b0', .7); e = .2; rx, ry = W / 2 - e, H / 2 - e; r = .62 - e
    def run(a, b):
        a, b = Vector(a), Vector(b); n = round((b - a).length / .27)
        for i in range(n): p, q = a.lerp(b, (i + .2) / n), a.lerp(b, (i + .8) / n); rod((p.x, p.y, .35), (q.x, q.y, .35), .034, .034, thread, n=8); ball(thread, (p.x, p.y, .35), (.034,) * 3, n=8); ball(thread, (q.x, q.y, .35), (.034,) * 3, n=8)
    c = 1.02; run((-rx + c, ry, 0), (rx - c, ry, 0)); run((-rx + c, -ry, 0), (rx - c, -ry, 0)); run((-rx, -ry + c, 0), (-rx, ry - c, 0)); run((rx, -ry + c, 0), (rx, ry - c, 0))
    guard = mat('#c96f4a', .5, coat=.2, grain=.35, scale=14)
    for sx in (-1, 1):
        for sy in (-1, 1): # leather corner guards, each held with a stud
            o = []; R = .62
            for i in range(13): a = math.radians(90 * i / 12); o.append((W / 2 - R + (R + .03) * math.cos(a), H / 2 - R + (R + .03) * math.sin(a)))
            o += [(W / 2 - 1.12, H / 2 + .03), (W / 2 + .03, H / 2 - 1.12)][:1]; o.append((W / 2 + .03, H / 2 - 1.12))
            pts = [(x * sx, y * sy) for x, y in o]; pts = pts if sx * sy > 0 else pts[::-1]; k = len(pts)
            add([(x, y, .0) for x, y in pts] + [(x, y, .44) for x, y in pts], [tuple(range(k - 1, -1, -1)), tuple(range(k, 2 * k))] + [(i, (i + 1) % k, (i + 1) % k + k, i + k) for i in range(k)], guard, smooth=True, bevel=.07, seg=4)
            ball(mat('#ffd9a0', .3, metal=.5, coat=.4), ((W / 2 - .4) * sx, (H / 2 - .4) * sy, .45), (.1, .1, .07), n=24)
    for i in range(5): t = i * .045; round_box(W - .86 - t, H - .86 - t, .3 + i * .055, .05, .3, mat(('#f0dfbd', '#fff4dc')[i % 2], .85), .018) # the pages, stacked
    save(f'{OUT}/book.png')

for name in ONLY: globals()[name](); print('done', name, flush=True)

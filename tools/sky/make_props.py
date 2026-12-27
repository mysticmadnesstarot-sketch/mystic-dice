#!/usr/bin/env python3
"""Generate aged-brass drawer prop and shaped recess WebPs for Lunar Volvelle and Brass Astrolabe.
Uses pure Python stdlib + /opt/homebrew/bin/cwebp (no Pillow dependency)."""
import math
import os
import struct
import subprocess
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'public', 'sky')
CWEBP = '/opt/homebrew/bin/cwebp'


def clamp(v, lo=0.0, hi=1.0):
    return lo if v < lo else hi if v > hi else v


def smoothstep(e0, e1, x):
    t = clamp((x - e0) / (e1 - e0))
    return t * t * (3.0 - 2.0 * t)


def lerp(a, b, t):
    return a + (b - a) * t


def h2(x, y, seed=1):
    n = math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123
    return n - math.floor(n)


def brass_color(nx, ny, dark=False):
    # Diagonal metallic sheen + subtle brushed & pitted patina matching orrery-prop.webp
    d = clamp((nx * 0.68 + ny * 0.52 + 1.0) * 0.5)
    # Classic 5-stop brass gradient
    if dark:
        stops = [(0.0, (56, 39, 19)), (0.28, (132, 100, 52)), (0.52, (74, 53, 25)),
                 (0.76, (112, 84, 42)), (1.0, (40, 28, 13))]
    else:
        stops = [(0.0, (108, 80, 40)), (0.24, (242, 214, 152)), (0.50, (168, 130, 72)),
                 (0.76, (226, 192, 124)), (1.0, (88, 62, 30))]
    c = stops[-1][1]
    for i in range(len(stops) - 1):
        t0, c0 = stops[i]
        t1, c1 = stops[i + 1]
        if t0 <= d <= t1:
            t = (d - t0) / (t1 - t0)
            c = (lerp(c0[0], c1[0], t), lerp(c0[1], c1[1], t), lerp(c0[2], c1[2], t))
            break
    # Subtle brushed streak + smooth round pitted patina
    streak = (h2(nx * 24.0, ny * 2.2, 3) - 0.5) * 16.0
    gx, gy = nx * 24.0, ny * 24.0
    fx, fy = gx - math.floor(gx) - 0.5, gy - math.floor(gy) - 0.5
    speck = h2(math.floor(gx), math.floor(gy), 9)
    pit = 0.0
    if speck > 0.9:
        pd = math.hypot(fx, fy)
        pit = -36.0 * (1.0 - smoothstep(0.08, 0.28, pd))
    elif speck < 0.08:
        pd = math.hypot(fx, fy)
        pit = 14.0 * (1.0 - smoothstep(0.08, 0.24, pd))
    return (clamp(c[0] + streak + pit, 0, 255),
            clamp(c[1] + streak * 0.92 + pit * 0.88, 0, 255),
            clamp(c[2] + streak * 0.72 + pit * 0.7, 0, 255))


def blend(dst, src):
    sr, sg, sb, sa = src
    if sa <= 0.0:
        return dst
    dr, dg, db, da = dst
    oa = sa + da * (1.0 - sa)
    if oa <= 0.0:
        return (0.0, 0.0, 0.0, 0.0)
    return ((sr * sa + dr * da * (1.0 - sa)) / oa,
            (sg * sa + dg * da * (1.0 - sa)) / oa,
            (sb * sa + db * da * (1.0 - sa)) / oa,
            oa)


def seg_dist(px, py, x1, y1, x2, y2):
    dx, dy = x2 - x1, y2 - y1
    l2 = dx * dx + dy * dy
    if l2 <= 1e-9:
        return math.hypot(px - x1, py - y1)
    t = clamp(((px - x1) * dx + (py - y1) * dy) / l2)
    return math.hypot(px - (x1 + t * dx), py - (y1 + t * dy))


def save_webp(w, h, pixels, out_path, q=90):
    raw = bytearray()
    for y in range(h):
        raw.append(0)
        row = pixels[y]
        for r, g, b, a in row:
            raw.append(int(clamp(r, 0, 255)))
            raw.append(int(clamp(g, 0, 255)))
            raw.append(int(clamp(b, 0, 255)))
            raw.append(int(clamp(a * 255.0, 0, 255)))

    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)

    png_path = out_path.replace('.webp', '.tmp.png')
    ihdr = struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)
    with open(png_path, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n')
        f.write(chunk(b'IHDR', ihdr))
        f.write(chunk(b'IDAT', zlib.compress(bytes(raw), 6)))
        f.write(chunk(b'IEND', b''))
    subprocess.check_call([CWEBP, '-quiet', '-q', str(q), '-alpha_q', '92', png_path, '-o', out_path])
    os.remove(png_path)
    print(f'Wrote {out_path} ({w}x{h})')


def make_volvelle(size=360):
    px = [[(0.0, 0.0, 0.0, 0.0)] * size for _ in range(size)]
    cx = size * 0.5
    cy = size * 0.5
    R = size * 0.445
    rivets = [(cx + math.cos(i * math.pi / 6) * R * 0.945,
               cy + math.sin(i * math.pi / 6) * R * 0.945) for i in range(12)]
    ap_rivets = [(cx + math.cos(i * math.pi / 4) * R * 0.365,
                  cy + math.sin(i * math.pi / 4) * R * 0.365) for i in range(8)]
    # Dragon hand axis (~-20 deg to 160 deg)
    na = math.radians(-28)
    nx_e, ny_e = cx + math.cos(na) * R * 0.65, cy + math.sin(na) * R * 0.65
    sx_e, sy_e = cx - math.cos(na) * R * 0.62, cy - math.sin(na) * R * 0.62
    # Sun & Moon pointer angles (waxing gibbous look for iconic silhouette)
    sun_a = math.radians(155)
    moon_a = math.radians(-48)

    for y in range(size):
        row = px[y]
        for x in range(size):
            dx, dy = x - cx, y - cy
            dist = math.hypot(dx, dy)
            ang = math.atan2(dy, dx)
            nx, ny = dx / R, dy / R
            col = (0.0, 0.0, 0.0, 0.0)

            # Soft drop shadow
            sd = math.hypot(dx - R * 0.035, dy - R * 0.055)
            sa = (1.0 - smoothstep(R * 0.94, R * 1.11, sd)) * 0.42
            col = blend(col, (10, 6, 4, sa))

            # Outer brass disc
            if dist <= R + 1.5:
                outer_a = 1.0 - smoothstep(R - 1.2, R + 1.0, dist)
                bc = brass_color(nx, ny, False)
                # Edge bevel highlight & inner dark groove
                bevel = smoothstep(R * 0.96, R * 0.992, dist) * 28.0
                groove = smoothstep(0.008, 0.0, abs(dist / R - 0.96)) * -58.0
                col = blend(col, (bc[0] + bevel + groove, bc[1] + bevel + groove, bc[2] + bevel + groove, outer_a))

                # Dark plate inside bezel
                if dist < R * 0.862:
                    pa = 1.0 - smoothstep(R * 0.854, R * 0.862, dist)
                    t = clamp(dist / (R * 0.86))
                    pcol = (lerp(42, 16, t), lerp(32, 12, t), lerp(22, 10, t), pa)
                    col = blend(col, pcol)

                    # Concentric rings inside plate
                    for rf in (0.61, 0.50, 0.42):
                        if abs(dist / R - rf) < 0.005:
                            col = blend(col, (218, 186, 120, 0.28))

                    # Eclipse arcs around Dragon Hand nodes
                    for node_a in (na, na + math.pi):
                        da = abs((ang - node_a + math.pi) % (2 * math.pi) - math.pi)
                        if da < math.radians(17) and abs(dist / R - 0.62) < 0.018:
                            col = blend(col, (224, 139, 111, 0.44))

                # Sign cusp radial lines on bezel
                if R * 0.86 <= dist <= R * 0.96:
                    a_mod = ((ang + math.pi) % (math.pi / 6))
                    d_line = min(a_mod, math.pi / 6 - a_mod) * dist
                    if d_line < 1.25:
                        col = blend(col, (38, 22, 8, 0.78 * (1.0 - d_line / 1.25)))
                    # Degree ticks along inner edge
                    a_tick = ((ang + math.pi) % (math.pi / 36))
                    d_tick = min(a_tick, math.pi / 36 - a_tick) * dist
                    if dist < R * 0.895 and d_tick < 0.95:
                        col = blend(col, (38, 22, 8, 0.68))

                # Rotating dark brass lunar age ring
                if R * 0.705 <= dist <= R * 0.835:
                    aa = min(smoothstep(R * 0.705, R * 0.713, dist), 1.0 - smoothstep(R * 0.827, R * 0.835, dist))
                    db = brass_color(nx * 1.15, ny * 1.15, True)
                    col = blend(col, (db[0], db[1], db[2], aa))
                    # Ring borders
                    if abs(dist / R - 0.708) < 0.006 or abs(dist / R - 0.832) < 0.006:
                        col = blend(col, (244, 218, 154, 0.55))
                    # Day ticks
                    a_day = ((ang - sun_a) % (2 * math.pi / 29.5306))
                    d_day = min(a_day, (2 * math.pi / 29.5306) - a_day) * dist
                    if d_day < 1.05 and dist > R * 0.75:
                        col = blend(col, (246, 226, 178, 0.65))

                # Dragon Hand bar
                dd = seg_dist(x, y, sx_e, sy_e, nx_e, ny_e)
                if dd < R * 0.016 and dist > R * 0.36:
                    bc2 = brass_color(nx, ny, False)
                    col = blend(col, (bc2[0], bc2[1], bc2[2], 1.0 - smoothstep(R * 0.009, R * 0.016, dd)))

                # Dragon spearhead at North Node
                nd = math.hypot(x - nx_e, y - ny_e)
                if nd < R * 0.042:
                    col = blend(col, (238, 206, 134, 1.0 - smoothstep(R * 0.025, R * 0.042, nd)))

                # Sun & Moon pointer arms + badges
                for pa_ang, pcol, badge_r in ((sun_a, (246, 202, 98), R * 0.056), (moon_a, (226, 232, 245), R * 0.056)):
                    px1, py1 = cx + math.cos(pa_ang) * R * 0.38, cy + math.sin(pa_ang) * R * 0.38
                    px2, py2 = cx + math.cos(pa_ang) * R * 0.86, cy + math.sin(pa_ang) * R * 0.86
                    d_arm = seg_dist(x, y, px1, py1, px2, py2)
                    if d_arm < R * 0.018:
                        col = blend(col, (pcol[0], pcol[1], pcol[2], 1.0 - smoothstep(R * 0.01, R * 0.018, d_arm)))
                    bx, by = cx + math.cos(pa_ang) * R * 0.80, cy + math.sin(pa_ang) * R * 0.80
                    bd = math.hypot(x - bx, y - by)
                    if bd < badge_r + 1.0:
                        lit = clamp(1.0 - math.hypot((x - bx + badge_r * 0.3) / badge_r, (y - by + badge_r * 0.3) / badge_r) * 0.55)
                        col = blend(col, (pcol[0] * lit + 24, pcol[1] * lit + 20, pcol[2] * lit + 12, 1.0 - smoothstep(badge_r - 1.0, badge_r + 1.0, bd)))

                # Central Moon aperture bezel
                if R * 0.342 <= dist <= R * 0.392:
                    bc3 = brass_color(nx * 1.4, ny * 1.4, False)
                    col = blend(col, (bc3[0], bc3[1], bc3[2], 1.0))
                elif dist < R * 0.342:
                    # Cratered waxing gibbous Moon disc inside aperture
                    mx = dx / (R * 0.335)
                    my = dy / (R * 0.335)
                    q = mx * mx + my * my
                    mz = math.sqrt(max(0.0, 1.0 - q))
                    # Waxing gibbous illumination vector
                    lx, lz = math.sin(math.radians(122)), -math.cos(math.radians(122))
                    sun = smoothstep(-0.18, 0.24, mx * lx + mz * lz) * (0.82 + 0.18 * mz)
                    mare = 0.0
                    for sx, sy, sr in ((-0.26, -0.22, 0.32), (0.28, -0.14, 0.25), (-0.42, 0.2, 0.28), (0.18, 0.28, 0.22)):
                        mare += math.exp(-((mx - sx) ** 2 + (my - sy) ** 2) / (sr * sr)) * 0.26
                    albedo = clamp(0.88 - mare + (h2(mx * 18, my * 18, 5) - 0.5) * 0.08, 0.35, 0.96)
                    night = 0.18 * (0.6 + 0.4 * mz)
                    light = min(1.0, sun + night)
                    mr = 236 * albedo * light
                    mg = 238 * albedo * light
                    mb = 248 * albedo * min(1.0, sun * 0.97 + night * 1.15)
                    # Subtle glass dome highlight
                    sheen = math.exp(-((mx + 0.36) ** 2 + (my + 0.38) ** 2) / 0.28) * 52.0
                    col = blend(col, (mr + sheen, mg + sheen, mb + sheen, 1.0 - smoothstep(R * 0.33, R * 0.342, dist)))

                # Rivets
                for rx, ry in rivets:
                    rd = math.hypot(x - rx, y - ry)
                    if rd < R * 0.018:
                        col = blend(col, (242, 214, 152, 1.0 - smoothstep(R * 0.01, R * 0.018, rd)))
                for rx, ry in ap_rivets:
                    rd = math.hypot(x - rx, y - ry)
                    if rd < R * 0.012:
                        col = blend(col, (245, 222, 166, 1.0 - smoothstep(R * 0.006, R * 0.012, rd)))

            row[x] = col
    save_webp(size, size, px, os.path.join(OUT, 'volvelle-prop.webp'))


def make_volvelle_slot(size=412):
    px = [[(0.0, 0.0, 0.0, 0.0)] * size for _ in range(size)]
    cx, cy = size * 0.5, size * 0.5
    R = size * 0.445
    for y in range(size):
        row = px[y]
        for x in range(size):
            dx, dy = x - cx, y - cy
            d = math.hypot(dx, dy)
            if d <= R + 3:
                a = 1.0 - smoothstep(R - 2.0, R + 2.0, d)
                # Deep warm walnut carved recess matching orrery-slot.webp
                top_sh = smoothstep(R * 0.62, R, d) * clamp((-dy / R + 0.4), 0.0, 1.0) * 18.0
                bot_hi = smoothstep(R * 0.90, R, d) * clamp((dy / R - 0.15), 0.0, 1.0) * 52.0
                row[x] = (34.0 - top_sh + bot_hi * 1.15, 22.0 - top_sh * 0.8 + bot_hi * 0.82, 15.0 - top_sh * 0.6 + bot_hi * 0.55, a)
    save_webp(size, size, px, os.path.join(OUT, 'volvelle-slot.webp'))


def make_astrolabe(size=420):
    px = [[(0.0, 0.0, 0.0, 0.0)] * size for _ in range(size)]
    cx, cy = size * 0.5, size * 0.545
    R = size * 0.395
    rivets = [(cx + math.cos(i * math.pi / 6) * R * 0.945,
               cy + math.sin(i * math.pi / 6) * R * 0.945) for i in range(12)]
    # Aspect chord points around inner web
    pts = [(cx + math.cos(math.radians(a)) * R * 0.56, cy + math.sin(math.radians(a)) * R * 0.56)
           for a in (15, 78, 138, 195, 255, 315, 42, 222)]
    chords = [
        (0, 3, (217, 127, 163)), (1, 4, (134, 178, 230)), (2, 5, (224, 139, 111)),
        (0, 2, (244, 208, 120)), (1, 3, (142, 201, 194)), (4, 6, (134, 178, 230)),
        (5, 7, (244, 208, 120)), (2, 6, (224, 139, 111)),
    ]
    al_a = math.radians(-32)
    al_x1, al_y1 = cx - math.cos(al_a) * R * 0.93, cy - math.sin(al_a) * R * 0.93
    al_x2, al_y2 = cx + math.cos(al_a) * R * 0.93, cy + math.sin(al_a) * R * 0.93
    ring_cx, ring_cy, ring_r = cx, cy - R * 1.11, R * 0.08

    for y in range(size):
        row = px[y]
        for x in range(size):
            dx, dy = x - cx, y - cy
            dist = math.hypot(dx, dy)
            ang = math.atan2(dy, dx)
            nx, ny = dx / R, dy / R
            col = (0.0, 0.0, 0.0, 0.0)

            # Contact shadow
            sd = math.hypot(dx - R * 0.035, dy - R * 0.05)
            sa = (1.0 - smoothstep(R * 0.95, R * 1.12, sd)) * 0.42
            col = blend(col, (10, 6, 4, sa))

            # Suspension ring loop above throne
            rd_ring = abs(math.hypot(x - ring_cx, y - ring_cy) - ring_r)
            if rd_ring < R * 0.025:
                ra = 1.0 - smoothstep(R * 0.015, R * 0.025, rd_ring)
                bc = brass_color((x - ring_cx) / (R * 0.15), (y - ring_cy) / (R * 0.15), False)
                col = blend(col, (bc[0], bc[1], bc[2], ra))

            # Decorative Persian throne (kursi)
            if -R * 1.05 <= dy <= -R * 0.88:
                t_y = (dy + R * 1.05) / (R * 0.17)
                half_w = R * (0.055 + 0.155 * (t_y ** 0.7))
                if abs(dx) <= half_w + 1.5:
                    ta = 1.0 - smoothstep(half_w - 1.0, half_w + 1.2, abs(dx))
                    bc = brass_color(nx, ny, False)
                    col = blend(col, (bc[0], bc[1], bc[2], ta))

            # Main brass mater plate
            if dist <= R + 1.5:
                outer_a = 1.0 - smoothstep(R - 1.2, R + 1.0, dist)
                bc = brass_color(nx, ny, False)
                bevel = smoothstep(R * 0.958, R * 0.99, dist) * 28.0
                groove = smoothstep(0.008, 0.0, abs(dist / R - 0.955)) * -58.0
                col = blend(col, (bc[0] + bevel + groove, bc[1] + bevel + groove, bc[2] + bevel + groove, outer_a))

                # Inner dark tympan
                if dist < R * 0.862:
                    pa = 1.0 - smoothstep(R * 0.854, R * 0.862, dist)
                    t = clamp(dist / (R * 0.86))
                    col = blend(col, (lerp(34, 15, t), lerp(28, 12, t), lerp(22, 11, t), pa))

                    # Outer dark brass ring (bi-wheel transit/synastry track feel)
                    if R * 0.67 <= dist <= R * 0.84:
                        aa = min(smoothstep(R * 0.67, R * 0.678, dist), 1.0 - smoothstep(R * 0.832, R * 0.84, dist))
                        db = brass_color(nx * 1.15, ny * 1.15, True)
                        col = blend(col, (db[0], db[1], db[2], aa * 0.92))

                    # House spoke lines
                    a_mod = ((ang + math.pi) % (math.pi / 6))
                    d_line = min(a_mod, math.pi / 6 - a_mod) * dist
                    if dist >= R * 0.56 and d_line < 0.95:
                        col = blend(col, (226, 194, 128, 0.34))

                    # Concentric chart rings
                    for rf in (0.84, 0.67, 0.585, 0.56):
                        if abs(dist / R - rf) < 0.006:
                            col = blend(col, (238, 210, 144, 0.52))

                    # Aspect web chords inside central well
                    if dist < R * 0.56:
                        for i0, i1, cc in chords:
                            dch = seg_dist(x, y, pts[i0][0], pts[i0][1], pts[i1][0], pts[i1][1])
                            if dch < 1.35:
                                col = blend(col, (cc[0], cc[1], cc[2], 0.72 * (1.0 - dch / 1.35)))

                # Outer zodiac ticks & cusp dividers
                if R * 0.86 <= dist <= R * 0.955:
                    a_mod = ((ang + math.pi) % (math.pi / 6))
                    d_line = min(a_mod, math.pi / 6 - a_mod) * dist
                    if d_line < 1.25:
                        col = blend(col, (38, 22, 8, 0.8))
                    a_tick = ((ang + math.pi) % (math.pi / 36))
                    d_tick = min(a_tick, math.pi / 36 - a_tick) * dist
                    if dist < R * 0.892 and d_tick < 0.9:
                        col = blend(col, (38, 22, 8, 0.65))

                # Planet token dots on inner & outer tracks
                for pr, pa_deg, pcol in (
                    (0.75, 24, (246, 206, 108)), (0.75, 118, (226, 232, 245)), (0.75, 205, (224, 121, 90)),
                    (0.75, 288, (156, 214, 222)), (0.625, 65, (246, 206, 108)), (0.625, 165, (217, 180, 140)),
                    (0.625, 240, (243, 214, 196)), (0.625, 335, (151, 174, 232)),
                ):
                    tx = cx + math.cos(math.radians(pa_deg)) * R * pr
                    ty = cy + math.sin(math.radians(pa_deg)) * R * pr
                    td = math.hypot(x - tx, y - ty)
                    if td < R * 0.036:
                        col = blend(col, (pcol[0], pcol[1], pcol[2], 1.0 - smoothstep(R * 0.025, R * 0.036, td)))
                    if td < R * 0.02:
                        col = blend(col, (24, 18, 14, 0.9))

                # Delicate rotatable brass alidade bar
                da_bar = seg_dist(x, y, al_x1, al_y1, al_x2, al_y2)
                if da_bar < R * 0.012:
                    col = blend(col, (242, 214, 148, 0.56 * (1.0 - da_bar / (R * 0.012))))
                for ex, ey in ((al_x1, al_y1), (al_x2, al_y2)):
                    ed = math.hypot(x - ex, y - ey)
                    if ed < R * 0.026:
                        col = blend(col, (242, 214, 152, 1.0 - smoothstep(R * 0.016, R * 0.026, ed)))

                # Rim rivets
                for rx, ry in rivets:
                    rd = math.hypot(x - rx, y - ry)
                    if rd < R * 0.016:
                        col = blend(col, (242, 214, 152, 1.0 - smoothstep(R * 0.008, R * 0.016, rd)))

                # Central brass pivot pin
                if dist < R * 0.044:
                    lit = clamp(1.0 - math.hypot((dx + R * 0.015) / (R * 0.044), (dy + R * 0.015) / (R * 0.044)) * 0.65)
                    col = blend(col, (248 * lit + 24, 218 * lit + 18, 148 * lit + 12, 1.0 - smoothstep(R * 0.034, R * 0.044, dist)))

            row[x] = col
    save_webp(size, size, px, os.path.join(OUT, 'astrolabe-prop.webp'))


def make_astrolabe_slot(size=468):
    px = [[(0.0, 0.0, 0.0, 0.0)] * size for _ in range(size)]
    cx, cy = size * 0.5, size * 0.545
    R = size * 0.405
    ring_cx, ring_cy, ring_r = cx, cy - R * 1.09, R * 0.098
    for y in range(size):
        row = px[y]
        for x in range(size):
            dx, dy = x - cx, y - cy
            d_main = math.hypot(dx, dy)
            d_ring = math.hypot(x - ring_cx, y - ring_cy)
            inside = d_main <= R + 3 or d_ring <= ring_r + 3
            if not inside and -R * 1.05 <= dy <= -R * 0.84:
                t_y = (dy + R * 1.05) / (R * 0.21)
                if abs(dx) <= R * (0.075 + 0.165 * (t_y ** 0.7)):
                    inside = True
            if inside:
                a_main = 1.0 - smoothstep(R - 2.0, R + 2.0, d_main)
                a_ring = 1.0 - smoothstep(ring_r - 2.0, ring_r + 2.0, d_ring)
                a_thr = 0.0
                if -R * 1.05 <= dy <= -R * 0.84:
                    t_y = (dy + R * 1.05) / (R * 0.21)
                    hw = R * (0.075 + 0.165 * (t_y ** 0.7))
                    a_thr = 1.0 - smoothstep(hw - 2.0, hw + 2.0, abs(dx))
                a = max(a_main, a_ring, a_thr)
                top_sh = smoothstep(R * 0.62, R, d_main) * clamp((-dy / R + 0.4), 0.0, 1.0) * 18.0
                bot_hi = smoothstep(R * 0.90, R, d_main) * clamp((dy / R - 0.15), 0.0, 1.0) * 52.0
                row[x] = (34.0 - top_sh + bot_hi * 1.15, 22.0 - top_sh * 0.8 + bot_hi * 0.82, 15.0 - top_sh * 0.6 + bot_hi * 0.55, a)
    save_webp(size, size, px, os.path.join(OUT, 'astrolabe-slot.webp'))


if __name__ == '__main__':
    make_volvelle()
    make_volvelle_slot()
    make_astrolabe()
    make_astrolabe_slot()

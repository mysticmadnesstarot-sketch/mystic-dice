"""Illustrated card backs, each drawn the way its own deck is drawn, with true 180° symmetry
(one half is drawn, the other is the same group turned). Writes an editable SVG beside each WebP.
    python3 tools/decks/make_silhouette_backs.py
Needs Playwright with Chromium (CHROMIUM=/path/to/chrome to override).
"""
import math, os, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks'


def bez(p0, p1, p2, p3, t):
    u = 1 - t
    return tuple(u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d for a, b, c, d in zip(p0, p1, p2, p3))


def ribbon(curves, w0, w1, fill, n=40):
    """A filled stroke along joined cubic curves that tapers from w0 to w1 (0 = sharp point)."""
    pts = [bez(*c, i / n) for c in curves for i in range(n + 1) if i or c is curves[0]]
    L, R = [], []
    for i, (x, y) in enumerate(pts):
        a, b = pts[max(i - 1, 0)], pts[min(i + 1, len(pts) - 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]; m = math.hypot(dx, dy) or 1
        w = (w0 + (w1 - w0) * i / (len(pts) - 1)) / 2
        L.append((x - dy / m * w, y + dx / m * w)); R.append((x + dy / m * w, y - dx / m * w))
    return f'<path fill="{fill}" d="M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in L + R[::-1]) + 'Z"/>'


def path(d, fill):
    return f'<path fill="{fill}" d="{d}"/>'


def card(w, h, ground, half, frame, over=''):
    cx, cy = w / 2, h / 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
            f'<rect width="{w}" height="{h}" fill="{ground}"/><clipPath id="in"><rect x="19" y="19" width="{w - 38}" height="{h - 38}" rx="{20 if h < 800 else 118}"/></clipPath>'
            f'<g clip-path="url(#in)"><g id="half">{half}</g>'
            f'<use href="#half" transform="rotate(180 {cx} {cy})"/></g>{over}'
            f'<rect x="15" y="15" width="{w - 30}" height="{h - 30}" rx="{22 if h < 800 else 120}" fill="none" stroke="{frame}" stroke-width="7"/></svg>')


def courts():
    """A hawk lifting off a gloved hand."""
    ground, cream, gold, shade = '#6b1f19', '#ecd9b2', '#c9973f', '#4a130f'
    s = ''
    # far wing: one long raised sweep, feather tips curling to sharp points past the middle of the card
    s += path('M250 500 C292 478 318 440 326 398 C332 352 352 300 410 262 C396 290 392 306 392 318 C410 290 432 276 462 268 C438 292 428 310 424 328 '
              'C440 312 456 306 476 304 C452 322 438 344 432 362 C446 354 458 352 472 354 C448 368 434 388 426 408 C438 404 448 406 458 410 '
              'C434 420 418 438 404 458 C380 502 340 528 290 538 Z', gold)
    # near wing, lower and in front
    s += path('M262 496 C226 462 178 440 112 438 C80 437 54 426 34 402 C38 436 56 458 82 470 C62 472 44 468 28 458 C40 488 66 504 96 508 '
              'C76 516 58 516 42 512 C62 538 92 548 124 544 C108 556 92 560 76 560 C114 582 168 578 208 562 C236 550 262 540 280 530 Z', cream)
    # fanned tail
    s += path('M262 532 C300 552 340 578 384 590 C366 592 354 596 346 602 C362 612 370 626 374 644 C354 628 336 622 322 620 C330 636 330 652 322 668 '
              'C312 638 292 608 244 558 Z', cream)
    # body
    s += path('M230 470 C250 450 276 452 290 470 C308 492 312 514 304 536 C292 560 262 566 244 548 C224 528 218 494 230 470 Z', cream)
    # raptor head in profile, lifted clear of the wings, with a deep hooked beak
    s += path('M236 484 C244 462 236 444 214 436 L208 404 C212 382 232 372 250 376 C274 382 286 402 284 424 C282 442 280 458 290 476 Z', cream)
    s += path('M214 392 C190 386 170 400 168 424 C167 436 172 446 182 454 C181 436 190 428 202 428 C206 434 214 437 222 434 L214 430 C208 418 208 404 214 392 Z', gold)
    # legs and jesses
    s += ribbon([((250, 545), (246, 562), (244, 568), (236, 584))], 14, 7, gold)
    s += ribbon([((284, 548), (284, 566), (278, 574), (274, 588))], 14, 7, gold)
    s += ribbon([((240, 578), (206, 590), (214, 628), (168, 640))], 8, 0, gold)
    s += ribbon([((276, 584), (290, 612), (262, 626), (280, 662))], 8, 0, gold)
    # the glove, coming in from the lower left
    start = len(s)
    s += path('M-10 640 L92 606 C112 598 134 590 160 588 C186 574 222 570 250 576 C278 568 306 578 302 592 C298 602 278 600 262 602 C292 604 298 624 276 628 C292 636 288 654 262 652 C234 668 190 660 162 650 L118 668 L-10 720 Z', shade)
    s += path('M70 602 L98 594 L134 678 L104 692 L112 668 L88 674 L94 650 L70 650 L80 628 L58 624 Z', gold)
    s = s[:start] + f'<g transform="translate(8 6)">{s[start:]}</g>'
    over = path('M250 322 L266 346 L250 370 L234 346 Z', cream)
    return card(500, 692, ground, s, cream, over)


INK = '#2b1b12'


def P(d, fill, sw=2.2, stroke=INK, extra=''):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round" {extra}/>'


def C(x, y, r, fill, sw=1.6, stroke=INK):
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'


def L(d, col=INK, sw=1.2, extra=''):
    return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{sw}" stroke-linecap="round" {extra}/>'


def feather(x, y, ang, length, width, fill, rib=True, sw=1.6):
    """A pointed feather from (x, y) heading at ang degrees."""
    d = f'M0 0 C{length*.25:.1f} {-width*.6:.1f} {length*.75:.1f} {-width*.55:.1f} {length:.1f} 0 C{length*.75:.1f} {width*.45:.1f} {length*.25:.1f} {width*.5:.1f} 0 0 Z'
    g = P(d, fill, sw)
    if rib:
        g += L(f'M{length*.08:.1f} 0 Q{length*.5:.1f} {-width*.08:.1f} {length*.86:.1f} 0', INK, .9)
        for k in (.34, .5, .66):
            g += L(f'M{length*k:.1f} 0 l{length*.1:.1f} {-width*.24:.1f} M{length*k:.1f} 0 l{length*.1:.1f} {width*.22:.1f}', INK, .6)
    return f'<g transform="translate({x:.1f} {y:.1f}) rotate({ang:.1f})">{g}</g>'


def courts():
    """A hawk on a gloved fist under a throne canopy, drawn like the deck's hand-coloured woodcuts."""
    paper, red, blue, gold, brown, tan, green, white = '#ead9b4', '#9c2f22', '#284f86', '#c9952f', '#6f4222', '#b07a3c', '#3f6b45', '#f4ead0'
    s = ''
    # Gothic canopy, as over the kings' and queens' thrones (drawn in the lower half, turned for the top)
    for x in (52, 448):
        s += P(f'M{x-9} 676 L{x-9} 470 L{x} 436 L{x+9} 470 L{x+9} 676 Z', white)
        for y in (470, 530, 590, 640):
            s += P(f'M{x-13} {y} L{x+13} {y} L{x+9} {y+9} L{x-9} {y+9} Z', tan, 1.4)
        s += C(x, 430, 5, gold)
        for k in range(3):
            s += L(f'M{x-9} {455+k*9} q-8 -2 -9 -11 M{x+9} {455+k*9} q8 -2 9 -11', INK, 1.3)
    # tiled floor at the foot
    for i in range(-1, 12):
        for j in range(2):
            x, y = 62 + i * 36 + j * 18, 652 + j * 14
            if 58 <= x <= 414:
                s += P(f'M{x} {y} l18 -7 l18 7 l-18 7 Z', tan if (i + j) % 2 else red, 1)
    # wings, spread: coverts, secondaries, then long primaries, mirrored about the body
    wing = ''
    for i in range(9):
        t = i / 8
        x, y = 236 - 132 * t, 512 - 66 * math.sin(t * 1.9)
        wing += feather(x, y, 196 + 46 * t if i > 4 else 138 + 14 * i, 66 + 34 * t, 21, brown if i % 2 else tan)
    for i in range(10):
        t = i / 9
        wing += feather(232 - 124 * t, 500 - 62 * math.sin(t * 1.9), 120 + 96 * t * t, 44, 18, tan if i % 2 else brown, sw=1.4)
    for i in range(9):
        t = i / 8
        x, y = 232 - 116 * t, 490 - 58 * math.sin(t * 1.9)
        wing += P(f'M{x-12} {y-6} Q{x-10} {y+20} {x+2} {y+24} Q{x+14} {y+18} {x+13} {y-6} Z', gold if i % 2 else brown, 1.3)
    wing += P('M244 494 C214 458 164 420 100 436 C136 444 160 460 180 476 C200 492 222 508 244 514 Z', brown)
    wing += L('M236 494 C206 462 166 436 120 438', gold, 2.4)
    s += wing + f'<g transform="translate(500 0) scale(-1 1)">{wing}</g>'
    # fanned, barred tail
    for k, ang in enumerate((60, 120, 75, 105, 90)):
        s += feather(250, 556, ang, 78, 24, brown if k % 2 else tan)
    # breast with rows of chevrons
    body = 'M250 470 C284 470 296 502 292 534 C288 566 270 588 250 590 C230 588 212 566 208 534 C204 502 216 470 250 470 Z'
    s += P(body, white)
    for row in range(6):
        y = 494 + row * 15
        span = 3 - (row > 3)
        for k in range(-span, span + 1):
            x = 250 + k * 12 + (row % 2) * 6 - 3
            s += L(f'M{x-4} {y} l4 5 l4 -5', brown, 2)
    # legs, bells and jesses
    for x, d in ((232, -1), (268, 1)):
        s += P(f'M{x-7} 578 L{x+7} 578 L{x+5} 604 L{x-5} 604 Z', gold)
        s += L(f'M{x-6} 586 h12 M{x-5} 594 h10', INK, 1)
        s += L(f'M{x} 600 C{x+d*30} 622 {x+d*8} 640 {x+d*42} 648', red, 4)
        s += C(x + d * 15, 603, 6.5, gold) + L(f'M{x+d*15-4} 605 h8', INK, 1)
    # head in profile with hooked beak, hood plume in red
    s += P('M224 484 C214 460 218 434 244 428 C272 424 286 448 278 484 C262 494 240 494 224 484 Z', tan)
    s += P('M224 444 C206 440 192 452 192 468 C192 474 196 480 202 484 C202 474 208 470 218 470 L228 462 Z', gold)
    s += L('M194 468 C204 462 214 460 226 460', INK, 1.3)
    s += C(240, 450, 7.5, white, 1.6) + C(239, 450, 3.4, INK, 0)
    s += L('M228 442 C238 434 252 436 260 444', INK, 2)
    for k in range(4):
        s += L(f'M{254+k*6} {462+k*4} q4 8 2 16', brown, 1.6)
    s += feather(262, 434, -62, 34, 11, red) + feather(266, 438, -30, 30, 10, blue)
    # the falconer's gauntlet with a slashed, trimmed cuff
    s += P('M62 622 L150 606 C178 596 196 594 214 598 C232 590 262 590 290 596 C316 598 318 616 294 618 C318 624 314 642 290 640 C300 652 286 664 266 658 C236 668 196 664 170 652 L66 668 Z', red)
    for y, x in ((618, 292), (640, 290)):
        s += L(f'M{x} {y} C262 {y-4} 236 {y-4} 214 {y}', INK, 1.5)
    s += P('M112 610 L150 603 L172 656 L132 662 Z', blue) + L('M122 612 L142 660 M140 608 L162 657', gold, 2.6)
    for k in range(5):
        s += C(120 + k * 9, 616 + k * 10, 2.6, gold, 1)
    over = ''
    over += P('M250 310 L280 346 L250 382 L220 346 Z', blue) + P('M250 322 L270 346 L250 370 L230 346 Z', gold) + C(250, 346, 7, red)
    for x in (150, 350):
        over += C(x, 346, 13, gold) + ''.join(C(x + 9 * math.cos(k * math.pi / 3), 346 + 9 * math.sin(k * math.pi / 3), 4, red if x < 250 else blue, 1) for k in range(6)) + C(x, 346, 4, white, 1)
    over += f'<rect x="30" y="30" width="440" height="632" rx="12" fill="none" stroke="{INK}" stroke-width="2.4"/>'
    return card(500, 692, paper, s, red, over)


def horn_art(red, gold, dark, light):
    """The Knave's hunting horn: red body, gold mouth, gold bands and a cord."""
    s = P('M102 250 C110 168 182 116 270 122 C352 130 410 180 434 252 L444 296 C412 248 366 208 298 202 C230 196 180 222 170 270 Z', red)
    s += L('M122 232 C140 172 200 138 272 142 C340 148 388 184 420 232', light, 3)
    for k in range(17):
        t = k / 16
        x = 176 + 232 * t; y = 196 - 58 * math.sin(math.pi * (.12 + .8 * t)) + 52 * t * t
        s += L(f'M{x:.0f} {y:.0f} l{10 - 4*t:.0f} {12:.0f}', dark, 1.1)
    for d in ('M196 140 L218 134 C222 160 230 188 238 206 L218 212 C206 190 198 166 196 140 Z', 'M318 134 L340 142 C330 166 322 190 320 208 L298 202 C300 180 308 156 318 134 Z'):
        s += P(d, gold)
    s += P('M84 244 L190 258 L184 292 L80 276 Z', gold) + P('M80 276 C96 298 168 306 184 292 C160 284 104 278 80 276 Z', dark)
    s += L('M96 256 L176 266 M94 266 L174 278', INK, 1)
    s += P('M430 248 L446 246 L450 308 L440 296 Z', gold)
    return s


def cloisters():
    """Horns, collars, nooses and tethers inside the cards' own red and blue rule."""
    paper, red, blue, gold, dark, light = '#e8d8b6', '#ab3b26', '#2a526b', '#c29235', '#6d2016', '#d9795c'

    def noose(x, y, k=1.0):
        g = ''
        for dx in (-1, 1):
            d = f'M{x} {y+8*k} C{x+dx*8*k} {y+34*k} {x+dx*22*k} {y+44*k} {x+dx*22*k} {y+68*k} C{x+dx*22*k} {y+92*k} {x+dx*4*k} {y+90*k} {x+dx*6*k} {y+68*k} C{x+dx*8*k} {y+54*k} {x+dx*14*k} {y+48*k} {x+dx*18*k} {y+44*k}'
            g += L(d, INK, 8 * k) + L(d, blue, 5.5 * k) + L(d, '#8fb0bd', 1, 'stroke-dasharray="3 6"')
        return g + C(x, y, 11 * k, gold, 2) + C(x, y, 4.5 * k, paper, 1.6) + P(f'M{x-8*k} {y+18*k} h{16*k} v{7*k} h{-16*k} Z', blue, 1.4)

    def tether(x, y, k=1.0):
        g = P(f'M{x-24*k} {y} C{x-10*k} {y-9*k} {x+10*k} {y-9*k} {x+24*k} {y-2*k} L{x+22*k} {y+8*k} C{x+6*k} {y+2*k} {x-10*k} {y+2*k} {x-22*k} {y+9*k} Z', '#b98d55', 1.6)
        for dx in (-20, -8, 4, 16):
            d = f'M{x} {y+10*k} C{x+dx*k*.3} {y+34*k} {x+dx*k*1.3} {y+52*k} {x+dx*k} {y+72*k} C{x+dx*k*.7} {y+86*k} {x+dx*k*.1} {y+70*k} {x+2*k} {y+30*k}'
            g += L(d, INK, 5.4 * k) + L(d, blue, 3.4 * k)
        return g + P(f'M{x-6*k} {y+10*k} h{12*k} v{12*k} h{-12*k} Z', blue, 1.6) + L(f'M{x-6*k} {y+14*k} h{12*k} M{x-6*k} {y+18*k} h{12*k}', gold, 1.4)

    def collar(x, y):
        g = P(f'M{x-58} {y+34} C{x-70} {y-22} {x-36} {y-52} {x} {y-52} C{x+36} {y-52} {x+70} {y-22} {x+58} {y+34} L{x+36} {y+38} C{x+44} {y-4} {x+26} {y-28} {x} {y-28} C{x-26} {y-28} {x-44} {y-4} {x-36} {y+38} Z', red)
        g += L(f'M{x-50} {y+28} C{x-58} {y-16} {x-30} {y-42} {x} {y-42} C{x+30} {y-42} {x+58} {y-16} {x+50} {y+28}', gold, 2.6, 'stroke-dasharray="1 9"')
        for a in (-62, -31, 0, 31, 62):
            r = math.radians(a - 90)
            g += C(x + 45 * math.cos(r), y - 2 + 42 * math.sin(r), 4.2, gold)
        for dx in (-47, 47):
            g += P(f'M{x+dx-14} {y+32} h28 v11 h-28 Z', gold)
        for k, dx in enumerate((-24, -8, 8, 24)):
            g += f'<ellipse cx="{x+dx}" cy="{y+44+ (6 if k in (1,2) else 0)}" rx="11" ry="7" fill="none" stroke="{INK}" stroke-width="5"/><ellipse cx="{x+dx}" cy="{y+44+(6 if k in (1,2) else 0)}" rx="11" ry="7" fill="none" stroke="{gold}" stroke-width="2.8"/>'
        return g + C(x, y + 72, 13, 'none', 6) + C(x, y + 72, 13, 'none', 3, gold)

    s = horn_art(red, gold, dark, light)
    cord = 'M128 292 C70 360 100 430 170 420 C230 410 210 340 262 330 C330 318 340 420 420 392 C470 374 468 326 446 300'
    s += L(cord, INK, 11) + L(cord, red, 7.6) + L(cord, gold, 1.6, 'stroke-dasharray="6 9"')
    for dx in (-1, 0, 1):
        s += L(f'M{128+dx*4} 372 q{dx*10-6} 30 {dx*14-12} 54', red, 3)
    s += noose(102, 112, .78) + noose(398, 330, .7) + tether(402, 104, .82) + tether(100, 444, .66)
    s += collar(250, 388)
    over = ''.join(C(x, 470, r, f, 2) for x, r, f in ((250, 17, gold), (250, 7, red))) + ''.join(P(f'M{x} 456 L{x+11} 470 L{x} 484 L{x-11} 470 Z', blue) for x in (204, 296))
    over += f'<rect x="31" y="31" width="438" height="878" rx="106" fill="none" stroke="{blue}" stroke-width="4"/><rect x="40" y="40" width="420" height="860" rx="98" fill="none" stroke="{red}" stroke-width="2"/>'
    return card(500, 940, paper, s, red, over)


def jelly():
    """A Haeckel plate: two medusae in fine pale linework on black, radially exact."""
    ground, cream, sage, rose, pale = '#0b1516', '#e9e2c8', '#8fb3a4', '#c9766a', '#cfe0d6'
    s = ''
    # beaded tentacles
    for i in range(-9, 10):
        x0 = 250 + i * 17
        sway = (16 + 3 * abs(i)) * (1 if i >= 0 else -1)
        length = 215 - abs(i) * 7 + (i % 2) * 46
        d = f'M{x0} 196 C{x0+sway*.2} {196+length*.3} {x0+sway*1.3} {196+length*.45} {x0+sway*.5} {196+length*.68} S{x0+sway*1.2} {196+length*.9} {x0+sway*.9} {196+length}'
        col = sage if i % 2 else cream
        s += L(d, col, 1.1) + L(d, col, 3.4, 'stroke-dasharray="0.1 11"')
    # four frilled oral arms
    for x0, dirn, length, col in ((228, -1, 236, rose), (272, 1, 236, rose), (242, -1, 176, cream), (258, 1, 176, cream)):
        def mid(t):
            return (x0 + dirn * (20 * t + 17 * math.sin(t * 8.5)), 188 + length * t)
        left, right = [], []
        for n in range(81):
            t = n / 80; x, y = mid(t)
            w = (17 * (1 - t) + 1.5) * (1 + .45 * math.sin(t * 58))
            left.append(f'{x-w:.1f} {y:.1f}'); right.append(f'{x+w*.8:.1f} {y:.1f}')
        s += P('M' + ' L'.join(left + right[::-1]) + 'Z', ground, 1.6, col)
        s += L('M' + ' L'.join('{:.1f} {:.1f}'.format(*mid(n / 40)) for n in range(41)), col, 1.4)
        for n in range(2, 34, 2):
            x, y = mid(n / 36); w = 17 * (1 - n / 36)
            s += L(f'M{x:.1f} {y:.1f} q{-w*.6:.1f} 1 {-w:.1f} {6:.1f} M{x:.1f} {y:.1f} q{w*.5:.1f} 1 {w*.8:.1f} 6', col, .8)
    # bell: dome, radial ribs, inner rings, scalloped lappets
    s += P('M74 198 C78 92 156 40 250 38 C344 40 422 92 426 198 C360 214 140 214 74 198 Z', ground, 2.6, cream)
    for i in range(-10, 11):
        a = i / 10
        s += L(f'M{250+a*16:.0f} 46 C{250+a*96:.0f} 58 {250+a*168:.0f} 112 {250+a*172:.0f} 196', cream, 1.3 if i % 2 == 0 else .7)
    for k, (w, y) in enumerate(((66, 74), (114, 108), (148, 148))):
        s += L(f'M{250-w} {y} Q250 {y+22} {250+w} {y}', sage, 1.4)
        for n in range(1, 16 + 4 * k):
            t = n / (16 + 4 * k)
            s += C(250 - w + 2 * w * t, y + 44 * t * (1 - t) + 6, 1.8, pale, 0)
    for i, sx in enumerate((-30, -10, 10, 30)):
        s += f'<ellipse cx="{250+sx*1.9}" cy="{92 + (i in (1,2))*-10}" rx="13" ry="19" fill="{rose}" fill-opacity=".35" stroke="{rose}" stroke-width="1.6" transform="rotate({sx*.8} {250+sx*1.9} 92)"/>'
    for n in range(11):
        x = 76 + n * 31.7; y = 198 + 13 * math.sin(math.pi * n / 10.9)
        s += P(f'M{x:.1f} {y-6:.1f} C{x-1:.1f} {y+16:.1f} {x+13:.1f} {y+24:.1f} {x+15:.1f} {y+9:.1f} C{x+18:.1f} {y+24:.1f} {x+33:.1f} {y+16:.1f} {x+31.7:.1f} {y-6:.1f} Z', ground, 1.5, cream)
        s += L(f'M{x+15:.1f} {y-8:.1f} v14 M{x+15:.1f} {y:.1f} l-7 10 M{x+15:.1f} {y:.1f} l7 10', sage, .9)
        s += C(x, y - 3, 3, rose, 0)
    # small radiolarian rosettes set about the specimen, as on the plates
    for cx, cy, r in ((66, 66, 24), (434, 66, 24), (52, 318, 17), (448, 318, 17)):
        for n in range(16):
            a = n * math.pi / 8
            s += L(f'M{cx+r*.45*math.cos(a):.1f} {cy+r*.45*math.sin(a):.1f} L{cx+(r+(7 if n%2==0 else 2))*math.cos(a):.1f} {cy+(r+(7 if n%2==0 else 2))*math.sin(a):.1f}', cream, .9)
        s += C(cx, cy, r * .72, 'none', 1.3, cream) + C(cx, cy, r * .45, 'none', 1, sage) + C(cx, cy, 3, rose, 0)
        for n in range(8):
            a = n * math.pi / 4
            s += C(cx + r * .58 * math.cos(a), cy + r * .58 * math.sin(a), 2.2, pale, 0)
    over = f'<rect x="26" y="26" width="448" height="658" rx="14" fill="none" stroke="{cream}" stroke-width="1.2"/>'
    return card(500, 710, ground, s, cream, over)


def main():
    from playwright.sync_api import sync_playwright
    jobs = [('hofamterspiel-1455', courts()), ('cloisters-1475', cloisters()), ('haeckel-forms', jelly())]
    with sync_playwright() as p:
        kw = {}
        exe = os.environ.get('CHROMIUM')
        if exe:
            kw['executable_path'] = exe
        browser = p.chromium.launch(**kw)
        for did, svg in jobs:
            d = ROOT / did; d.mkdir(parents=True, exist_ok=True)
            (d / 'back-art.svg').write_text(svg)
            w, h = (int(svg.split(f'{k}="')[1].split('"')[0]) for k in ('width', 'height'))
            page = browser.new_page(viewport={'width': w, 'height': h})
            page.set_content(f'<body style="margin:0">{svg}</body>')
            page.screenshot(path='/tmp/back.png')
            from PIL import Image
            Image.open('/tmp/back.png').convert('RGB').save(d / 'back-art.webp', 'WEBP', quality=92)
            page.close()
        browser.close()


if __name__ == '__main__':
    main()

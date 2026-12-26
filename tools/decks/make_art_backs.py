"""Illustrated card backs, each drawn the way its own deck is drawn, with true 180° symmetry
(one half is drawn, the other is the same group turned). Writes an editable SVG beside each WebP.
    python3 tools/decks/make_art_backs.py
Needs Playwright with Chromium (CHROMIUM=/path/to/chrome to override).
"""
import math, os, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks'

BACKS = {'sascha-schneider': 'back-v1', 'halloween-cards': 'back-v1', 'christmas-carol': 'back-v1', 'thought-forms': 'back-v1', 'spirit-photographs': 'back-v1', 'fearsome-creatures': 'back-v1', 'night-parade': 'back-v1', 'dance-of-death': 'back-v1', 'infernal-dictionary': 'back-v1', 'bamberg-apocalypse': 'back-v1', 'leiden-aratea': 'back-v1', 'dore-bible': 'back-v1', 'pairraud': 'back-v1', 'lenormand-daveluy': 'back-v1', 'prophets-sibyls': 'back-v1', 'aztec-daysigns': 'back-v1', 'tres-riches-heures': 'back-v1', 'book-of-wonders': 'back-v1', 'ravi-varma': 'back-v1', 'tsakli': 'back-v1', 'borbonicus': 'back-v1', 'jeu-de-la-main': 'back-v1', 'petit-etteilla': 'back-v1', 'petit-oracle': 'back-v1', 'oracle-des-dames': 'back-v1', 'lenormand-dondorf': 'back-v1', 'lenormand-reutlingen': 'back-v1', 'livre-du-destin': 'back-v1', 'petit-sorcier': 'back-v1', 'ladies-oracle': 'back-v1', 'minchiate': 'back-v1', 'etteilla': 'back-v1', 'grand-lenormand': 'back-v1', 'sibylle-salons': 'back-v1', 'french-bonne-aventure': 'back-v1', 'falconnier-1896': 'back-v1', 'atalanta-fugiens': 'back-v1', 'cellarius-harmonia': 'back-v1', 'rackham-tales': 'back-v1', 'dulac-tales': 'back-v1', 'grandville-flowers': 'back-v1', 'lambspring': 'back-v1', 'temple-flora': 'back-v1', 'beardsley-line': 'back-v1', 'mucha-panels': 'back-v1', 'hevelius-sky': 'back-v1', 'kuniyoshi-heroes': 'back-v1', 'hiroshige-provinces': 'back-v1', 'koson-animals': 'back-v1', 'hokusai-fuji': 'back-v1', 'hofamterspiel-1455': 'back-v8', 'cloisters-1475': 'back-v3', 'haeckel-forms': 'back-v3', 'splendor-solis': 'back-v1', 'blake-job': 'back-v1', 'yoshitoshi-ghosts': 'back-v1', 'redoute-roses': 'back-v1', 'audubon-birds': 'back-v1', 'dore-comedy': 'back-v1', 'visconti-sforza': 'back-v1', 'cary-yale': 'back-v1', 'seals-and-spirits': 'back-v1', 'wonder-clock': 'back-v1', 'redoute-lilies': 'back-v1', 'bloch-fishes': 'back-v1', 'lilac-fairy': 'back-v1', 'aldrovandi-monsters': 'back-v1', 'posada-street': 'back-v1', 'simeon-solomon': 'back-v1', 'harry-clarke': 'back-v1', 'svyatki-oracle': 'back-v1', 'hilma-af-klint': 'back-v1'}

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


def card(w, h, ground, half, frame, over='', under=''):
    cx, cy = w / 2, h / 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
            f'<rect width="{w}" height="{h}" fill="{ground}"/><clipPath id="in"><rect x="19" y="19" width="{w - 38}" height="{h - 38}" rx="{20 if h < 800 else 118}"/></clipPath>'
            f'<g clip-path="url(#in)">{under}<g id="half">{half}</g>'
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
    # feather swoops inside the far wing
    for x, y in ((318, 478), (340, 458), (336, 430), (358, 436), (356, 408), (376, 414), (300, 500)):
        s += L(f'M{x-10} {y-4} q4 18 24 8', shade, 2.2)
    for x, y in ((404, 290), (434, 306), (446, 350), (436, 396)):
        s += L(f'M356 412 Q{(x+356)/2} {(y+412)/2-22} {x} {y}', shade, 1.8)
    # near wing, lower and in front
    s += path('M262 496 C226 462 178 440 112 438 C80 437 54 426 34 402 C38 436 56 458 82 470 C62 472 44 468 28 458 C40 488 66 504 96 508 '
              'C76 516 58 516 42 512 C62 538 92 548 124 544 C108 556 92 560 76 560 C114 582 168 578 208 562 C236 550 262 540 280 530 Z', cream)
    # and inside the near wing
    for x, y in ((236, 506), (214, 494), (192, 486), (168, 482), (206, 520), (182, 512), (158, 506), (228, 532)):
        s += L(f'M{x+10} {y-10} q-4 18 -24 10', gold, 2.4)
    for x, y in ((52, 420), (50, 462), (62, 508), (98, 558)):
        s += L(f'M190 512 Q{(x+190)/2} {(y+512)/2-26} {x} {y}', shade, 1.8)
    # fanned tail
    s += path('M262 532 C300 552 340 578 384 590 C366 592 354 596 346 602 C362 612 370 626 374 644 C354 628 336 622 322 620 C330 636 330 652 322 668 '
              'C312 638 292 608 244 558 Z', cream)
    # body
    s += path('M230 470 C250 450 276 452 290 470 C308 492 312 514 304 536 C292 560 262 566 244 548 C224 528 218 494 230 470 Z', cream)
    # chevrons on the chest
    for y, xs in ((488, (250, 270)), (503, (240, 260, 280)), (518, (250, 270, 290)), (533, (260, 280))):
        for x in xs:
            s += L(f'M{x-5} {y} l5 6 l5 -6', '#9c2f22', 2.4)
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
    over = P('M250 320 L270 346 L250 372 L230 346 Z', gold, 2.6, cream) + C(250, 346, 6, '#9c2f22', 1.6, cream)
    d = 44
    lattice = ''
    for k in range(-16, 17):
        for m in (1, -1):
            lattice += f'<path d="M{250-400} {346+k*d-m*400} L{250+400} {346+k*d+m*400}" stroke="#7d2a21" stroke-width="1.6" fill="none"/>'
    for i in range(-12, 13):
        for j in range(-17, 18):
            if (i + j) % 2:
                x, y = 250 + i * d / 2, 346 + j * d / 2
                lattice += f'<path d="M{x} {y-4} L{x+4} {y} L{x} {y+4} L{x-4} {y} Z" fill="#84302a"/>'
    svg = card(500, 692, ground, s, cream, over, lattice)
    # triple rule: gold, a gap of red, the cream frame, a gap of red, gold
    def rule(i, rx, col, w):
        return f'<rect x="{i}" y="{i}" width="{500-2*i}" height="{692-2*i}" rx="{rx}" fill="none" stroke="{col}" stroke-width="{w}"/>'
    old_frame = f'<rect x="15" y="15" width="470" height="662" rx="22" fill="none" stroke="{cream}" stroke-width="7"/>'
    assert old_frame in svg
    # pull the birds in a little so their tips clear the inner rule
    use = '<use href="#half" transform="rotate(180 250.0 346.0)"/>'
    assert use in svg
    svg = svg.replace('<g id="half">', '<g transform="translate(250 346) scale(.93) translate(-250 -346)"><g id="half">').replace(use, use + '</g>')
    return svg.replace(old_frame, rule(29, 13, ground, 7) + rule(22, 19, cream, 7) + rule(10, 29, gold, 3.2) + rule(33.5, 10, gold, 2.6))


INK = '#2b1b12'


def P(d, fill, sw=2.2, stroke=INK, extra=''):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round" {extra}/>'


def C(x, y, r, fill, sw=1.6, stroke=INK):
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'


def L(d, col=INK, sw=1.2, extra=''):
    return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{sw}" stroke-linecap="round" {extra}/>'


def horn(fill, gap):
    """One curved hunting horn: wide bell at the left, point at the right, two bands cut through."""
    s = path('M96 268 C92 180 170 112 262 116 C344 120 408 170 432 252 L444 300 C408 244 356 204 288 200 C222 196 178 224 166 276 Z', fill)
    s += path('M74 262 L190 270 L178 304 L84 294 Z', fill)
    s += ribbon([((200, 118), (194, 150), (206, 184), (222, 212))], 10, 10, gap)
    s += ribbon([((336, 130), (322, 160), (314, 184), (312, 214))], 10, 10, gap)
    return s


def cloisters():
    """Two hunting horns and one tether, inside the cards' own red and blue rule."""
    ground, red, blue, gold, light = '#e7d6b3', '#a23b27', '#24495f', '#bd8d3c', '#d9795c'
    s = P('M96 268 C92 180 170 112 262 116 C344 120 408 170 432 252 L444 300 C408 244 356 204 288 200 C222 196 178 224 166 276 Z', red, 3)
    s += L('M112 236 C132 170 196 134 266 136 C334 140 388 178 418 236', light, 4)
    for d in ('M192 134 L216 127 C214 160 224 190 240 212 L218 218 C200 192 190 164 192 134 Z', 'M324 134 L348 144 C334 166 324 190 322 210 L298 204 C300 178 310 154 324 134 Z'):
        s += P(d, gold, 2.6)
    for k in range(9):
        s += L(f'M{246+k*7} {188+k*k*.45:.0f} l7 10', INK, 1.4)
    s += P('M74 262 L190 270 L178 304 L84 294 Z', gold, 3) + P('M84 294 C104 316 160 320 178 304 C150 298 108 296 84 294 Z', '#6d2016', 2.4)
    s += L('M90 276 L180 283', INK, 1.6)

    def cord(d, w):
        return L(d, INK, w + 4) + L(d, blue, w) + L(d, '#8fb0bd', 1.6, 'stroke-dasharray="4 9"')
    s += cord('M130 298 C96 380 150 430 250 470', 11) + cord('M438 298 C470 374 380 420 250 470', 9)
    s += cord('M250 470 C170 400 210 318 262 322 C314 326 320 396 250 470', 11)
    s += C(250, 320, 26, gold, 3) + C(250, 320, 13, ground, 2.4)
    for n in range(8):
        a = n * math.pi / 4
        s += C(250 + 19.5 * math.cos(a), 320 + 19.5 * math.sin(a), 2.4, INK, 0)
    s += L('M96 372 C70 402 78 432 46 458 M100 382 C96 418 112 434 96 470 M108 380 C118 404 134 414 134 446', red, 5)
    s += P('M84 366 L112 372 L108 388 L80 382 Z', gold, 2.4)
    # one noose and one tether pip from the deck's own suits
    for dx in (-1, 1):
        d = f'M110 118 C{110+dx*6} 138 {110+dx*20} 144 {110+dx*18} 164 C{110+dx*16} 184 {110+dx*2} 180 {110+dx*5} 164'
        s += L(d, INK, 8) + L(d, blue, 5)
    s += C(110, 112, 9, gold, 2.4) + C(110, 112, 3.5, ground, 1.4)
    s += P('M376 96 C390 86 412 86 428 96 L425 108 C410 100 392 100 380 108 Z', gold, 2.4)
    for dx in (-18, -6, 6, 18):
        d = f'M402 108 C{402+dx*.4} 132 {402+dx*1.3} 148 {402+dx} 166'
        s += L(d, INK, 7) + L(d, blue, 4.2)
    s += P('M395 108 h14 v13 h-14 Z', gold, 2)
    over = P('M250 436 L284 470 L250 504 L216 470 Z', gold, 3) + P('M250 452 L268 470 L250 488 L232 470 Z', red, 2)
    over += f'<rect x="30" y="30" width="440" height="880" rx="107" fill="none" stroke="{blue}" stroke-width="4"/><rect x="40" y="40" width="420" height="860" rx="98" fill="none" stroke="{red}" stroke-width="2"/>'
    return card(500, 940, ground, s, red, over)


def jelly():
    """Two medusae in bold flat colour, with the plate's radial ribs, lappets and beaded tentacles."""
    ground, cream, aqua, coral, deep = '#0f3035', '#eadfbe', '#6fa79c', '#c96a4b', '#0b2327'
    s = ''
    for i, (x0, sway, length, col, width) in enumerate([(128, -70, 250, aqua, 12), (168, 60, 330, cream, 9), (212, -46, 290, aqua, 8),
                                                          (288, 52, 360, cream, 9), (332, -64, 270, aqua, 8), (374, 72, 300, aqua, 12)]):
        y = 214
        s += ribbon([((x0, y), (x0 + sway, y + length * .3), (x0 - sway, y + length * .62), (x0 + sway * .5, y + length))], width, 0, col)
    for x0, sway, length in ((148, 34, 250), (250, -30, 200), (352, -34, 250)):
        s += L(f'M{x0} 214 C{x0+sway} {214+length*.3} {x0-sway} {214+length*.62} {x0+sway*.5} {214+length}', cream, 6, 'stroke-dasharray="0.1 15"')
    for x0, w, d in ((236, 40, ((180, 300), (300, 340), (232, 440))), (268, 32, ((330, 290), (214, 360), (286, 470)))):
        curve = [((x0, 210),) + d]
        s += ribbon(curve, w, 0, coral)
        for n in range(3, 34, 3):
            x, y = bez(*curve[0], n / 36); r = w * (1 - n / 36) / 2
            s += L(f'M{x-r:.0f} {y-3:.0f} Q{x:.0f} {y+7:.0f} {x+r:.0f} {y-3:.0f}', cream, 1.8)
    # bell with scalloped lappets
    edge = 'M78 208 C80 92 156 46 250 44 C344 46 420 92 422 208 '
    n, w = 8, 344 / 8
    for k in range(n):
        x = 422 - w * k
        edge += f'C{x-2:.0f} 238 {x-w*.5+8:.0f} 250 {x-w*.5:.0f} 226 C{x-w*.5-8:.0f} 250 {x-w+2:.0f} 238 {x-w:.0f} 208 '
    s += P(edge + 'Z', cream, 3, deep)
    for i in range(-5, 6):
        a = i / 5
        s += L(f'M{250+a*20:.0f} 52 C{250+a*100:.0f} 70 {250+a*156:.0f} 120 {250+a*160:.0f} 196', ground, 1.8)
    s += P('M150 168 C160 112 200 86 250 84 C300 86 340 112 350 168 C320 140 288 130 250 130 C212 130 180 140 150 168 Z', coral, 2.4, deep)
    s += L('M96 188 Q250 154 404 188', ground, 2.4)
    for k in range(13):
        t = k / 12
        s += C(96 + 308 * t, 188 - 68 * t * (1 - t) + 11, 3.6, coral, 0)
    for x in (148, 205, 250, 295, 352):
        s += C(x, 224, 3.4, coral, 0)
    for cx, cy in ((62, 64), (438, 64)):
        for k in range(12):
            a = k * math.pi / 6
            s += L(f'M{cx+9*math.cos(a):.1f} {cy+9*math.sin(a):.1f} L{cx+21*math.cos(a):.1f} {cy+21*math.sin(a):.1f}', cream, 2)
        s += C(cx, cy, 10, coral, 2.4, cream)
    over = f'<rect x="27" y="27" width="446" height="656" rx="13" fill="none" stroke="{aqua}" stroke-width="2"/>'
    return card(500, 710, ground, s, cream, over)


def solis():
    """The red sun over its crowned flask; turned, the same again."""
    ground, gold, pale, red = '#24365c', '#d9a93f', '#efe2bd', '#a92f24'
    s = ''
    # sun rays, alternately straight and flaming, fanning from the middle of the card
    for i in range(9):
        a = math.radians(196 + i * 18.5)
        x0, y0 = 250 + 78 * math.cos(a), 356 + 78 * math.sin(a)
        r = 236 if i % 2 == 0 else 196
        x1, y1 = 250 + r * math.cos(a), 356 + r * math.sin(a)
        if i % 2:
            mx, my = (x0 + x1) / 2, (y0 + y1) / 2
            nx, ny = -math.sin(a) * 22, math.cos(a) * 22
            s += ribbon([((x0, y0), (mx + nx, my + ny), (mx - nx, my - ny), (x1, y1))], 20, 0, gold)
        else:
            s += ribbon([((x0, y0), (x0, y0), (x1, y1), (x1, y1))], 26, 0, gold)
    # flask, mouth toward the end of the card
    s += path('M236 96 L264 96 L268 190 C300 214 314 246 314 270 C314 312 286 336 250 336 C214 336 186 312 186 270 C186 246 200 214 232 190 Z', pale)
    s += path('M222 100 L216 62 L234 78 L250 52 L266 78 L284 62 L278 100 Z', gold)
    s += C(250, 272, 34, red, 3, gold)
    for i in range(12):
        a = math.radians(i * 30)
        s += L(f'M{250+40*math.cos(a):.1f} {272+40*math.sin(a):.1f} L{250+52*math.cos(a):.1f} {272+52*math.sin(a):.1f}', gold, 4)
    # blossoms from the manuscript's painted borders
    for x, y in ((66, 92), (434, 92), (66, 250), (434, 250)):
        for k in range(5):
            a = math.radians(k * 72 - 90)
            s += C(round(x + 14 * math.cos(a), 1), round(y + 14 * math.sin(a), 1), 10, pale if y < 200 else red, 1, gold)
        s += C(x, y, 7, gold, 1, gold)
    over = C(250, 356, 62, red, 7, gold) + C(250, 356, 44, 'none', 2.5, gold)
    return card(500, 730, ground, s, gold, over=over)


def job():
    """Engraved flames and wings around the morning star."""
    ground, ink = '#efe8d8', '#2a2622'
    s = ''
    # a pair of long wings sweeping down from the top, feather by feather
    for side in (-1, 1):
        for k in range(7):
            tx, ty = 250 + side * (60 + k * 24), 46 + k * 30
            s += ribbon([((250 + side * 10, 250), (250 + side * (40 + k * 14), 170 + k * 8), (250 + side * (30 + k * 22), 90 + k * 20), (tx, ty))], 17 - k, 0, ink)
    # flames rising along each edge
    for x, d in ((48, 1), (452, -1)):
        for k, y in enumerate((318, 262, 206)):
            s += ribbon([((x, y), (x + d * 30, y - 24), (x - d * 8, y - 48), (x + d * 14, y - 82))], 16 - k * 2, 0, ink)
    for x, y, r in ((250, 66, 9), (214, 104, 5), (286, 104, 5), (96, 292, 6), (404, 292, 6)):
        s += path(f'M{x} {y-r*2} Q{x} {y} {x+r*2} {y} Q{x} {y} {x} {y+r*2} Q{x} {y} {x-r*2} {y} Q{x} {y} {x} {y-r*2} Z', ink)
    over = C(250, 320, 44, ground, 6, ink)
    for i in range(16):
        a = math.radians(i * 22.5)
        r = 38 if i % 2 == 0 else 24
        over += ribbon([((250, 320), (250, 320), (250 + r * math.cos(a), 320 + r * math.sin(a)), (250 + r * math.cos(a), 320 + r * math.sin(a)))], 8, 0, ink)
    return card(500, 640, ground, s, ink, over=over)


def ghosts():
    """Two foxfires trailing under a pale moon, on night indigo with the prints' ragged edge."""
    ground, paper, red, blue = '#1d2038', '#efe6d0', '#c4472f', '#8fb7c9'
    s = ''
    for x, y, f in ((250, 92, red), (112, 214, blue), (388, 214, blue)):
        k = 1 if f == red else .7
        s += path(f'M{x+14*k} {y-74*k} C{x-10*k} {y-48*k} {x+40*k} {y-28*k} {x+34*k} {y+22*k} C{x+30*k} {y+48*k} {x-30*k} {y+48*k} {x-34*k} {y+22*k} C{x-44*k} {y-14*k} {x-18*k} {y-28*k} {x-20*k} {y-48*k} C{x-4*k} {y-30*k} {x-6*k} {y-58*k} {x+14*k} {y-74*k} Z', f)
        s += path(f'M{x} {y-12*k} C{x+16*k} {y+4*k} {x+18*k} {y+30*k} {x} {y+30*k} C{x-18*k} {y+30*k} {x-14*k} {y+6*k} {x} {y-12*k} Z', paper)
    for k, y in enumerate((282, 306, 330)):
        s += ribbon([((40, y), (120, y - 34), (170, y + 30), (250, y)), ((250, y), (330, y - 30), (380, y + 34), (460, y))], 9 - k * 2, 9 - k * 2, paper)
    over = C(250, 370, 58, paper, 5, red) + C(250, 370, 40, 'none', 2, red)
    # torn-paper border, as on the prints
    pts = []
    for i in range(41):
        pts.append((20 + i * 11.5, 20 + (5 if i % 2 else 0) + (3 if i % 7 == 0 else 0)))
    edge = 'M0 0 H500 V' + '20 ' + ' '.join(f'L{x:.0f} {y:.0f}' for x, y in pts[::-1]) + ' L0 20 Z'
    s += path(edge, paper)
    return card(500, 740, ground, s, paper, over=over)


def lattice():
    """Night blue with a gilt-coloured lattice and two facing crescents."""
    ground, deep, gold, cream, coral = '#1f2a55', '#141c3d', '#d2b36a', '#efe6cc', '#c96f5a'
    s = ''
    for k in range(-14, 24):
        s += L(f'M{k*50} 0 L{k*50+340} 680', '#33406e', 2) + L(f'M{k*50+340} 0 L{k*50} 680', '#33406e', 2)
    for d in (1, -1):
        cy = 340 - d * 170
        s += C(250, cy, 46, cream, 3, gold) + C(250, cy + d * 18, 38, ground, 0, ground)
        for dx in (-120, 120):
            s += C(250 + dx, 340 - d * 250, 8, cream, 0, cream)
    over = C(250, 340, 90, deep, 5, gold)
    for i in range(10):
        a = i * math.pi / 5
        over += C(250 + 60 * math.sin(a), 340 - 60 * math.cos(a), 14, coral, 2, gold)
    over += C(250, 340, 28, cream, 4, gold)
    return card(500, 680, ground, s, gold, over=over)


def posy():
    """Two posies, stem to stem, on a soft rose ground."""
    ground, deep, gold, leaf, petal, cream = '#7a4a55', '#5c343e', '#d6b774', '#7f9a72', '#e3a6ad', '#f1e8d4'
    s = ''
    for k in range(1, 10):
        for j in range(1, 14):
            s += C(k * 50 + (25 if j % 2 else 0) - 12, j * 54, 3, '#94606b', 0, '#94606b')
    for d in (1, -1):
        def p(x, y):
            return f'{250 + d * x:.0f} {375 - d * y:.0f}'
        for dx, dy in ((-90, 220), (0, 265), (90, 220)):
            s += L(f'M{p(0, 40)} Q{p(dx * .3, 130)} {p(dx, dy)}', leaf, 7)
            cx, cy = 250 + d * dx, 375 - d * dy
            for i in range(6):
                a = i * math.pi / 3
                s += C(cx + 24 * math.sin(a), cy - 24 * math.cos(a), 20, petal, 2, gold)
            s += C(cx, cy, 16, cream, 3, gold)
        s += path(f'M{p(0, 90)} C{p(70, 90)} {p(120, 120)} {p(140, 150)} C{p(80, 165)} {p(30, 130)} {p(0, 90)} Z', leaf)
        s += path(f'M{p(0, 90)} C{p(-70, 90)} {p(-120, 120)} {p(-140, 150)} C{p(-80, 165)} {p(-30, 130)} {p(0, 90)} Z', leaf)
    over = C(250, 375, 48, deep, 5, gold) + C(250, 375, 22, petal, 3, cream)
    return card(500, 750, ground, s, gold, over=over)


def bramble():
    """Twisting boughs and a crescent, twice over, on inked green."""
    ground, deep, gold, leaf, cream, red = '#22301f', '#172117', '#c9a860', '#6f8a55', '#efe4c8', '#a8452f'
    s = ''
    for k in range(1, 10):
        for j in range(1, 14):
            s += C(k * 50 + (25 if j % 2 else 0) - 12, j * 52, 2.5, '#44583a', 0, '#44583a')
    for d in (1, -1):
        def p(x, y):
            return f'{250 + d * x:.0f} {350 - d * y:.0f}'
        for m in (1, -1):
            s += ribbon([[(250, 350 - d * 70), (250 + m * 30, 350 - d * 160), (250 + m * 150, 350 - d * 140), (250 + m * 170, 350 - d * 250)]], 16, 2, gold)
            s += ribbon([[(250 + m * 85, 350 - d * 150), (250 + m * 60, 350 - d * 220), (250 + m * 110, 350 - d * 280), (250 + m * 70, 350 - d * 310)]], 8, 0, gold)
            for x, y in ((150, 215), (120, 150), (78, 285), (176, 270)):
                s += C(250 + m * x, 350 - d * y, 13, leaf, 2, gold)
            s += C(250 + m * 172, 350 - d * 258, 11, red, 2, gold)
        s += C(250, 350 - d * 240, 36, cream, 3, gold) + C(250 + 16, 350 - d * 248, 31, ground, 0, ground)
    over = C(250, 350, 76, deep, 5, gold) + C(250, 350, 56, 'none', 2, gold)
    for i in range(8):
        a = i * math.pi / 4
        over += C(250 + 34 * math.sin(a), 350 - 34 * math.cos(a), 12, leaf, 2, gold)
    over += C(250, 350, 17, red, 4, cream)
    return card(500, 700, ground, s, gold, over=over)


def orrery_back():
    """Nested orbits on midnight blue, a sun at the middle, turned end for end."""
    ground, deep, gold, cream, rose = '#19233f', '#111a30', '#cfae66', '#efe5c9', '#b9606a'
    s = ''
    for i in range(70):
        s += C((i * 137) % 480 + 10, (i * 97) % 200 + 12, 2 + i % 3 * 0.6, cream, 0, cream)
    for r in (70, 115, 165):
        s += C(250, 210, r, 'none', 3, gold)
    for r, a, col in ((70, 0.7, rose), (115, -1.1, cream), (165, 2.4, rose)):
        s += C(250 + r * math.sin(a), 210 - r * math.cos(a), 14, col, 3, gold)
    over = C(250, 210, 44, deep, 5, gold)
    for i in range(16):
        a = i * math.pi / 8
        over += L(f'M{250+22*math.sin(a):.0f} {210-22*math.cos(a):.0f} L{250+40*math.sin(a):.0f} {210-40*math.cos(a):.0f}', gold, 3)
    over += C(250, 210, 20, gold, 3, cream)
    return card(500, 420, ground, s, gold, over=over)


def parlor():
    """Teal salon paper with the four suit marks, turned end for end."""
    ground, deep, cream, red, gold = '#1f5b55', '#143f3b', '#efe6cd', '#b8433a', '#d2b06a'
    def pip(x, y, k, col, size=34):
        return f'<text x="{x}" y="{y}" font-family="DejaVu Serif" font-size="{size}" text-anchor="middle" fill="{col}">{k}</text>'
    half = ''.join(pip(70 + i * 90 + (45 if j % 2 else 0), 90 + j * 75, '\u2666\u2660\u2665\u2663'[(i + j) % 4], deep, 30) for i in range(4) for j in range(5))
    half += f'<path d="M70 180 Q250 40 430 180" fill="none" stroke="{gold}" stroke-width="5"/>'
    half += pip(250, 250, '\u2660', cream, 92) + pip(150, 320, '\u2665', red, 58) + pip(350, 320, '\u2666', red, 58)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="500" height="850"><rect width="500" height="850" fill="{ground}"/>'
            f'<g>{half}</g><g transform="rotate(180 250 425)">{half}</g>'
            f'<circle cx="250" cy="425" r="46" fill="{deep}" stroke="{gold}" stroke-width="5"/>' + pip(250, 443, '\u2663', cream, 52) +
            f'<rect x="24" y="24" width="452" height="802" rx="14" fill="none" stroke="{gold}" stroke-width="4"/></svg>')


def nile():
    """A winged sun over reeds, turned end for end, ink on papyrus."""
    ground, ink, red, blue = '#e6d5ab', '#2a241c', '#9b3b2a', '#27506b'
    half = f'<circle cx="250" cy="250" r="42" fill="{red}" stroke="{ink}" stroke-width="4"/>'
    for side in (-1, 1):
        for i in range(7):
            half += f'<path d="M{250 + side * 46} {236 + i * 7} q{side * 90} {-44 + i * 6} {side * (190 - i * 20)} {-20 + i * 9}" fill="none" stroke="{blue if i % 2 else ink}" stroke-width="6" stroke-linecap="round"/>'
    for i in range(9):
        x = 90 + i * 40
        half += f'<path d="M{x} 160 L{x} 70 M{x} 92 q-18 -10 -16 -32 M{x} 92 q18 -10 16 -32" fill="none" stroke="{ink}" stroke-width="3"/>'
    half += f'<path d="M60 340 l38 -20 38 20 38 -20 38 20 38 -20 38 20 38 -20 38 20 38 -20 38 20" fill="none" stroke="{blue}" stroke-width="5"/>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="500" height="920"><rect width="500" height="920" fill="{ground}"/>'
            f'<g>{half}</g><g transform="rotate(180 250 460)">{half}</g>'
            f'<path d="M250 400 L310 460 L250 520 L190 460 Z" fill="{ink}"/><circle cx="250" cy="460" r="20" fill="{ground}"/>'
            f'<rect x="24" y="24" width="452" height="872" rx="18" fill="none" stroke="{ink}" stroke-width="5"/></svg>')


def salon_back():
    """Wine-red wallpaper with a lattice, an eye of the sibyl at the centre."""
    ground, deep, gold, cream = '#6b2f3a', '#4d1f29', '#cfa96a', '#f0e5cb'
    s = ''
    for k in range(-16, 24):
        s += L(f'M{k*42} 0 L{k*42+370} 740', deep, 3) + L(f'M{k*42+370} 0 L{k*42} 740', deep, 3)
    for i in range(12):
        for j in range(18):
            s += C(i * 42 + (j % 2) * 21 + 10, j * 42 + 12, 2.5, gold, 0, gold)
    s += f'<rect x="26" y="26" width="448" height="688" rx="16" fill="none" stroke="{gold}" stroke-width="6"/>'
    s += f'<ellipse cx="250" cy="370" rx="120" ry="170" fill="{deep}" stroke="{gold}" stroke-width="5"/>'
    s += f'<path d="M165 370 Q250 290 335 370 Q250 450 165 370 Z" fill="{cream}" stroke="{gold}" stroke-width="4"/>' + C(250, 370, 30, ground, 0, ground) + C(250, 370, 12, deep, 0, deep)
    for dy in (-1, 1):
        for dx in (-60, -30, 0, 30, 60):
            s += L(f'M{250 + dx * 0.8} {370 + dy * (75 - abs(dx) * 0.2)} L{250 + dx * 1.2} {370 + dy * (125 - abs(dx) * 0.5)}', gold, 5)
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="500" height="740"><rect width="500" height="740" fill="{ground}"/>{s}</svg>'


def starchart():
    """Deep blue sky with mirrored constellations round an eight-point star."""
    ground, gold, cream, faint = '#1f3a5f', '#cfa96a', '#f0e5cb', '#4a6a92'
    s = f'<rect x="24" y="24" width="452" height="660" rx="16" fill="none" stroke="{gold}" stroke-width="6"/>'
    stars = [(70, 80), (140, 130), (215, 95), (300, 150), (405, 90), (425, 210), (330, 240), (110, 250), (75, 190), (190, 205)]
    for a, b in ((0,1),(1,2),(2,3),(3,4),(4,5),(5,6),(6,9),(9,7),(7,8),(8,0),(1,9),(3,6)):
        for flip in (False, True):
            pa, pb = stars[a], stars[b]
            if flip:
                pa, pb = (500 - pa[0], 708 - pa[1]), (500 - pb[0], 708 - pb[1])
            s += L(f'M{pa[0]} {pa[1]} L{pb[0]} {pb[1]}', faint, 3)
    for x, y in stars:
        for px, py in ((x, y), (500 - x, 708 - y)):
            s += C(px, py, 8, cream, 0, cream) + C(px, py, 3, gold, 0, gold)
    pts = ' '.join(f'{250 + (95 if i % 2 == 0 else 34) * __import__("math").sin(i * 0.3927):.1f},{354 - (95 if i % 2 == 0 else 34) * __import__("math").cos(i * 0.3927):.1f}' for i in range(16))
    s += C(250, 354, 112, 'none', 4, gold) + f'<polygon points="{pts}" fill="{gold}"/>' + C(250, 354, 22, ground, 0, ground) + C(250, 354, 9, cream, 0, cream)
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="500" height="708"><rect width="500" height="708" fill="{ground}"/>{s}</svg>'


def thoth():
    """Green field, a serpent ring between two mirrored pyramids."""
    ground, deep, gold, cream = '#2f5d50', '#1f4339', '#cfa96a', '#f0e5cb'
    s = ''.join(L(f'M0 {y} L500 {y}', deep, 3) for y in range(20, 876, 26))
    s += f'<rect x="24" y="24" width="452" height="828" rx="16" fill="none" stroke="{gold}" stroke-width="6"/>'
    s += f'<path d="M250 90 L370 270 L130 270 Z M250 786 L370 606 L130 606 Z" fill="{deep}" stroke="{gold}" stroke-width="6"/>'
    s += C(250, 438, 128, gold, 22, deep) + C(250, 438, 128, ground, 3, 'none')
    s += C(250, 310, 17, gold, 0, gold) + C(250, 566, 17, gold, 0, gold)
    s += f'<path d="M160 438 Q250 362 340 438 Q250 514 160 438 Z" fill="{cream}"/>' + C(250, 438, 30, ground, 0, ground) + C(250, 438, 11, deep, 0, deep)
    for y in (200, 676):
        s += C(250, y, 20, cream, 0, cream)
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="500" height="876"><rect width="500" height="876" fill="{ground}"/>{s}</svg>'


def giglio():
    """Brick red trellis with a sun rosette, after Florentine paper."""
    ground, deep, gold, cream = '#8e2f22', '#6d2118', '#cfa96a', '#f0e5cb'
    s = ''
    for k in range(-20, 30):
        s += L(f'M{k*50} 0 L{k*50+414} 828', deep, 4) + L(f'M{k*50+414} 0 L{k*50} 828', deep, 4)
    s += f'<rect x="24" y="24" width="452" height="780" rx="14" fill="none" stroke="{cream}" stroke-width="10" stroke-dasharray="6 10"/>'
    import math
    s += C(250, 414, 150, deep, 6, gold)
    for i in range(16):
        a = i * math.pi / 8
        r = 132 if i % 2 == 0 else 100
        s += L(f'M{250 + 55*math.cos(a):.1f} {414 + 55*math.sin(a):.1f} L{250 + r*math.cos(a):.1f} {414 + r*math.sin(a):.1f}', gold, 10)
    s += C(250, 414, 48, gold, 0, gold) + C(250, 414, 26, ground, 0, ground) + C(250, 414, 10, cream, 0, cream)
    for y in (130, 698):
        s += C(250, y, 40, gold, 5, deep) + C(250, y, 14, cream, 0, cream)
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="500" height="828"><rect width="500" height="828" fill="{ground}"/>{s}</svg>'


def marbled():
    """Slate blue with mirrored ripples and a laurel oval."""
    import math
    ground, vein, gold, cream = '#4b5c7a', '#6a7d9d', '#cfa96a', '#f0e5cb'
    s = ''
    for y in range(20, 780, 30):
        s += L('M0 %d ' % y + ' '.join(f'Q{x+31} {y+(22 if (x//62)%2 else -22)} {x+62} {y}' for x in range(0, 500, 62)), vein, 5)
    s += f'<rect x="24" y="24" width="452" height="725" rx="16" fill="none" stroke="{gold}" stroke-width="6"/>'
    s += f'<ellipse cx="250" cy="386" rx="130" ry="180" fill="{ground}" stroke="{gold}" stroke-width="6"/>'
    for i in range(24):
        a = i * math.pi / 12
        x, y = 250 + 98 * math.sin(a), 386 - 142 * math.cos(a)
        s += f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="7" ry="18" transform="rotate({i*15+35} {x:.1f} {y:.1f})" fill="{cream}"/>'
    s += C(250, 386, 38, gold, 0, gold) + C(250, 386, 16, ground, 0, ground)
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="500" height="773"><rect width="500" height="773" fill="{ground}"/>{s}</svg>'


def star_pts(cx, cy, r, r2, n=8):
    return 'M' + ' L'.join(f'{cx + (r if i % 2 == 0 else r2) * math.sin(i * math.pi / n):.1f} {cy - (r if i % 2 == 0 else r2) * math.cos(i * math.pi / n):.1f}' for i in range(2 * n)) + 'Z'


def emblem(kind, ground, deep, gold, paper, h=766):
    """Back for the French and German fortune packs: a patterned ground and one emblem per pack."""
    s, cy = '', h / 2
    for y in range(40, int(cy) + 40, 44):
        for x in range(40, 500, 44):
            ox = x + (22 if (y // 44) % 2 else 0)
            if kind in ('wand', 'destin'):
                s += L(f'M{ox-10} {y} L{ox} {y-10} L{ox+10} {y} L{ox} {y+10} Z', deep, 3)
            elif kind in ('clover', 'fish'):
                s += C(ox, y, 8, 'none', 3, deep)
            elif kind in ('eye', 'hand'):
                s += path(star_pts(ox, y, 9, 3, 4), deep)
            else:
                s += L(f'M{ox-11} {y} q11 -14 22 0', deep, 3)
    for dx in (-150, 150):
        s += path(star_pts(250 + dx, 110, 30, 12), gold)
    if kind == 'wand':
        s += L(f'M140 {cy-70} L250 {cy-215} L360 {cy-70}', gold, 9) + path(star_pts(250, cy - 232, 36, 15, 5), paper)
    elif kind == 'destin':
        s += L(f'M130 {cy-40} C130 {cy-240} 370 {cy-240} 370 {cy-40}', gold, 9) + path(star_pts(250, cy - 185, 40, 14), paper)
    elif kind == 'clover':
        for dx, dy in ((0, -205), (-38, -160), (38, -160)):
            s += C(250 + dx, cy + dy, 34, paper, 5, gold)
        s += L(f'M250 {cy-150} q10 60 -6 100', gold, 9)
    elif kind == 'fish':
        s += path(f'M150 {cy-150} Q250 {cy-235} 340 {cy-150} Q250 {cy-65} 150 {cy-150} Z', paper) + path(f'M335 {cy-150} L390 {cy-190} L390 {cy-110} Z', gold) + C(190, cy - 158, 9, deep, 0, deep)
    elif kind == 'clock':
        s += C(250, cy - 140, 92, paper, 9, gold) + C(250, cy - 140, 74, 'none', 3, deep)
        for i in range(12):
            a = i * math.pi / 6
            s += L(f'M{250+58*math.sin(a):.0f} {cy-140-58*math.cos(a):.0f} L{250+72*math.sin(a):.0f} {cy-140-72*math.cos(a):.0f}', deep, 6)
        s += L(f'M250 {cy-190} L250 {cy-140} L286 {cy-118}', deep, 8) + C(250, cy - 140, 8, gold, 0, gold)
    elif kind == 'eye':
        for i in range(9):
            a = -1.25 + i * 2.5 / 8
            s += L(f'M{250+95*math.sin(a):.0f} {cy-140-95*math.cos(a):.0f} L{250+150*math.sin(a):.0f} {cy-140-150*math.cos(a):.0f}', gold, 7)
        s += path(f'M150 {cy-140} Q250 {cy-225} 350 {cy-140} Q250 {cy-55} 150 {cy-140} Z', paper) + C(250, cy - 140, 30, deep, 6, gold)
    elif kind == 'globe':
        s += C(250, cy - 155, 90, 'none', 8, gold) + L(f'M160 {cy-155} H340', gold, 5) + L(f'M250 {cy-245} C200 {cy-200} 200 {cy-110} 250 {cy-65}', paper, 5) + L(f'M250 {cy-245} C300 {cy-200} 300 {cy-110} 250 {cy-65}', paper, 5)
    elif kind == 'key':
        s += C(250, cy - 215, 42, 'none', 14, gold) + L(f'M250 {cy-173} V{cy-60} M250 {cy-95} H295 M250 {cy-65} H285', gold, 14) + C(250, cy - 215, 12, paper, 0, paper)
    elif kind == 'hand':
        for x, top in ((-62, 215), (-21, 245), (20, 235), (61, 200)):
            s += L(f'M{250+x} {cy-120} V{cy-top}', paper, 34)
        s += L(f'M195 {cy-110} L130 {cy-160}', paper, 34) + path(f'M170 {cy-135} H330 L315 {cy-55} H190 Z', paper) + C(250, cy - 95, 22, deep, 4, gold)
    over = C(250, cy, 46, deep, 6, gold) + path(star_pts(250, cy, 32, 12), paper)
    return card(500, h, ground, s, gold, over=over)


def sacred(kind, ground, deep, gold, paper, h=766):
    """Backs for the sacred and later French sets: a quiet patterned ground, one motif, turned to read both ways."""
    cy = h / 2; my = cy * 0.52; r = min(105, cy * 0.31)
    P2 = lambda a, d, x=250, y=None: (x + d * math.sin(a), (my if y is None else y) - d * math.cos(a))
    s = ''
    for j, y in enumerate(range(34, int(cy) - 14, 38)):
        for x in range(34 + (19 if j % 2 else 0), 480, 38):
            if kind in ('fret', 'sun'): s += path(f'M{x-9} {y+7} v-5 h4 v-5 h10 v5 h4 v5 Z', deep)
            elif kind in ('lotus', 'feather'): s += path(f'M{x} {y-10} Q{x+9} {y} {x} {y+10} Q{x-9} {y} {x} {y-10} Z', deep)
            elif kind in ('book', 'tower'): s += path(star_pts(x, y, 8, 3, 4), deep)
            elif kind == 'girih': s += L(f'M{x-10} {y} L{x} {y-10} L{x+10} {y} L{x} {y+10} Z', deep, 3)
            else: s += C(x, y, 5, 'none', 3, deep)
    s += C(250, my, r * 1.32, ground, 0, ground) + C(250, my, r * 1.32, 'none', 5, gold)
    if kind == 'fret':  # a stepped temple with the sun above its stair
        u = r / 5
        for lv, (w, col) in enumerate(((4.6, gold), (3.5, paper), (2.4, gold))):
            s += path(f'M{250-u*w:.1f} {my+u*(3.6-lv*1.7):.1f} h{u*w*2:.1f} v{-u*1.45:.1f} h{-u*w*2:.1f} Z', col)
        s += path(f'M{250-u*.9:.1f} {my+u*3.6:.1f} h{u*1.8:.1f} v{-u*4.85:.1f} h{-u*1.8:.1f} Z', deep)
        s += C(250, my - u * 3.1, u * 1.25, paper, 4, gold)
    elif kind == 'lotus':
        for n, d, w, col in ((8, 1.05, .3, gold), (8, .72, .24, paper)):
            for k in range(n):
                a = 2 * math.pi * (k + (.5 if d < 1 else 0)) / n; tip = P2(a, r * d); l = P2(a - w, r * d * .62); q = P2(a + w, r * d * .62)
                s += path(f'M250 {my:.1f} Q{l[0]:.1f} {l[1]:.1f} {tip[0]:.1f} {tip[1]:.1f} Q{q[0]:.1f} {q[1]:.1f} 250 {my:.1f} Z', col)
        s += C(250, my, r * .22, deep, 4, gold)
    elif kind == 'sun':
        for k in range(8):
            a = k * math.pi / 4; tip = P2(a, r * 1.12); l = P2(a - .24, r * .66); q = P2(a + .24, r * .66)
            s += path(f'M{l[0]:.1f} {l[1]:.1f} L{tip[0]:.1f} {tip[1]:.1f} L{q[0]:.1f} {q[1]:.1f} Z', gold if k % 2 == 0 else paper)
        s += C(250, my, r * .6, deep, 6, gold)
        for k in range(20): x, y = P2(k * math.pi / 10, r * .45); s += C(x, y, r * .05, paper, 0, paper)
        s += C(250, my, r * .2, gold, 0, gold)
    elif kind == 'feather':
        for d, col in ((1.08, gold), (.82, deep), (.58, paper), (.34, ground)):
            s += path(f'M250 {my-r*d:.1f} C{250+r*d:.1f} {my-r*d*.5:.1f} {250+r*d*.8:.1f} {my+r*d*.8:.1f} 250 {my+r*d*.8:.1f} C{250-r*d*.8:.1f} {my+r*d*.8:.1f} {250-r*d:.1f} {my-r*d*.5:.1f} 250 {my-r*d:.1f} Z', col)
    elif kind == 'book':
        s += path(f'M250 {my-r*.35:.1f} Q{250-r*.5:.1f} {my-r*.75:.1f} {250-r:.1f} {my-r*.4:.1f} V{my+r*.55:.1f} Q{250-r*.5:.1f} {my+r*.2:.1f} 250 {my+r*.6:.1f} Q{250+r*.5:.1f} {my+r*.2:.1f} {250+r:.1f} {my+r*.55:.1f} V{my-r*.4:.1f} Q{250+r*.5:.1f} {my-r*.75:.1f} 250 {my-r*.35:.1f} Z', paper)
        s += L(f'M250 {my-r*.35:.1f} V{my+r*.6:.1f}', gold, 5) + path(star_pts(250, my - r * .78, r * .24, r * .09), gold)
    elif kind == 'girih':
        for rot, col in ((0, gold), (45, paper)):
            s += f'<g transform="rotate({rot} 250 {my:.1f})">' + L(f'M{250-r*.72:.1f} {my-r*.72:.1f} H{250+r*.72:.1f} V{my+r*.72:.1f} H{250-r*.72:.1f} Z', col, 9) + '</g>'
        s += path(star_pts(250, my, r * .5, r * .24), gold) + C(250, my, r * .14, deep, 0, deep)
    elif kind == 'tower':
        s += path(f'M{250-r*.6:.1f} {my+r*.75:.1f} V{my-r*.1:.1f} H{250-r*.25:.1f} V{my-r*.5:.1f} L250 {my-r:.1f} L{250+r*.25:.1f} {my-r*.5:.1f} V{my-r*.1:.1f} H{250+r*.6:.1f} V{my+r*.75:.1f} Z', paper)
        s += path(f'M{250-r*.7:.1f} {my-r*.1:.1f} L{250-r*.42:.1f} {my-r*.5:.1f} L{250-r*.14:.1f} {my-r*.1:.1f} Z M{250+r*.7:.1f} {my-r*.1:.1f} L{250+r*.42:.1f} {my-r*.5:.1f} L{250+r*.14:.1f} {my-r*.1:.1f} Z', gold)
        s += path(f'M{250-r*.16:.1f} {my+r*.75:.1f} V{my+r*.4:.1f} Q250 {my+r*.12:.1f} {250+r*.16:.1f} {my+r*.4:.1f} V{my+r*.75:.1f} Z', ground)
    elif kind == 'anchor':
        s += C(250, my - r * .78, r * .16, 'none', 8, gold) + L(f'M250 {my-r*.6:.1f} V{my+r*.8:.1f} M{250-r*.4:.1f} {my-r*.35:.1f} H{250+r*.4:.1f}', gold, 11) + L(f'M{250-r*.75:.1f} {my+r*.2:.1f} Q{250-r*.6:.1f} {my+r*.8:.1f} 250 {my+r*.82:.1f} Q{250+r*.6:.1f} {my+r*.8:.1f} {250+r*.75:.1f} {my+r*.2:.1f}', paper, 11)
    elif kind == 'heart':
        s += path(f'M250 {my+r*.85:.1f} C{250-r*1.3:.1f} {my:.1f} {250-r*.7:.1f} {my-r*.95:.1f} 250 {my-r*.3:.1f} C{250+r*.7:.1f} {my-r*.95:.1f} {250+r*1.3:.1f} {my:.1f} 250 {my+r*.85:.1f} Z', paper) + path(star_pts(250, my + r * .08, r * .32, r * .12), gold)
    return card(500, h, ground, s, gold, over=C(250, cy, 20, deep, 5, gold))


def retort():
    """Sun and shadow facing across a flame-red ring, turned end for end."""
    ground, deep, gold, paper, red = '#4a2a1c', '#321b12', '#d4ab5c', '#ebddba', '#a3452c'
    s = ''
    for k in range(-10, 20):
        s += L(f'M{k*50} 0 L{k*50+250} 500', '#5e3826', 2) + L(f'M{k*50+250} 0 L{k*50} 500', '#5e3826', 2)
    for i in range(9):
        a = -math.pi / 2.2 + i * math.pi / 8.8
        s += L(f'M{250+64*math.sin(a):.0f} {120-64*math.cos(a):.0f} L{250+92*math.sin(a):.0f} {120-92*math.cos(a):.0f}', gold, 8)
    s += C(250, 120, 48, paper, 5, gold)
    for x in (70, 430):
        s += C(x, 70, 20, red, 4, gold)
    over = C(250, 250, 74, deep, 5, gold) + C(250, 250, 48, red, 3, gold) + C(250, 250, 20, paper, 4, gold)
    return card(500, 500, ground, s, gold, over=over)


def ouroboros():
    """Parchment ring of the serpent twice over: two heads, two tails, turned end for end."""
    ground, deep, gold, paper, red = '#3b2b18', '#291d0e', '#c9a355', '#e8d9b4', '#9c3b28'
    s = ''
    for k in range(-2, 14):
        s += L(f'M{k*50} 0 L{k*50+250} 690', '#4b3820', 2) + L(f'M{k*50+250} 0 L{k*50} 690', '#4b3820', 2)
    over = C(250, 345, 170, deep, 3, gold) + C(250, 345, 138, 'none', 34, gold) + C(250, 345, 138, 'none', 20, ground)
    for i in range(36):
        a = i * math.pi / 18
        over += C(250 + 138 * math.sin(a), 345 - 138 * math.cos(a), 5, paper, 0, paper)
    for d in (1, -1):
        over += P(f'M{250} {345-d*170} L{250+d*62} {345-d*142} L{250} {345-d*108} Z', gold, 3, deep)
        over += C(250 + d * 20, 345 - d * 142, 6, red, 0, red)
        over += C(250, 345 - d * 56, 30, red if d > 0 else paper, 4, gold)
    over += L('M170 345 L330 345', gold, 4)
    return card(500, 690, ground, s, gold, over=over)


def glasshouse():
    """A mirrored arch of glazing bars with leaves."""
    ground, deep, gold, leaf, rose = '#24342c', '#18241e', '#cdb576', '#6f8f6a', '#c77d86'
    s = ''
    for x in range(50, 500, 50):
        s += L(f'M{x} 0 L{x} 680', '#3a4f43', 2)
    for r in (200, 160):
        s += C(250, 340, r, 'none', 3, gold)
    for mx, my in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
        def p(x, y):
            return f'{250 + mx * x:.0f} {340 + my * y:.0f}'
        s += path(f'M{p(40, 160)} C{p(110, 190)} {p(170, 240)} {p(190, 300)} C{p(120, 290)} {p(60, 240)} {p(40, 160)} Z', leaf)
        s += C(250 + mx * 180, 340 + my * 170, 14, rose, 3, gold)
    over = C(250, 340, 92, deep, 5, gold)
    for i in range(8):
        a = i * math.pi / 4
        over += C(250 + 48 * math.sin(a), 340 - 48 * math.cos(a), 27, rose, 2, gold)
    over += C(250, 340, 28, gold, 3, deep)
    return card(500, 680, ground, s, gold, over=over)


def masks():
    """Black, ivory and one scarlet: two candles and two half masks, turned end for end."""
    ground, deep, ivory, red, gold = '#121013', '#000000', '#ece5d4', '#c33b25', '#cbb26f'
    s = ''
    for k in range(12):
        x = 40 + k * 38
        for y in (44, 706):
            s += C(x, y, 4, ivory, 0, ivory)
    for mx, my in ((1, 1), (-1, -1)):
        def p(x, y):
            return f'{250 + mx * x:.0f} {375 + my * y:.0f}'
        s += path(f'M{p(-150, -200)} C{p(-90, -260)} {p(30, -240)} {p(0, -200)} C{p(-30, -240)} {p(-90, -150)} {p(-150, -200)} Z', ivory)
        s += C(250 + mx * -100, 375 + my * -214, 13, ground, 0, ground) + C(250 + mx * -45, 375 + my * -214, 13, ground, 0, ground)
        s += L(f'M{p(110, -300)} L{p(110, -100)}', ivory, 7)
        s += path(f'M{p(110, -305)} C{p(84, -335)} {p(104, -350)} {p(110, -368)} C{p(122, -345)} {p(140, -330)} {p(110, -305)} Z', red)
        s += L(f'M{p(0, -130)} C{p(200, -100)} {p(150, 40)} {p(40, 60)}', gold, 3)
    over = C(250, 375, 92, red, 5, ivory) + C(250, 375, 66, 'none', 2, gold) + C(250, 375, 34, ground, 4, ivory)
    return card(500, 750, ground, s, ivory, over=over)


def whiplash():
    """Art nouveau halo with mirrored whiplash stems, the same top and bottom."""
    ground, deep, gold, sage, rose = '#2f3b33', '#222c26', '#cdb57a', '#8fa488', '#c98d78'
    s = ''
    for mx, my in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
        def p(x, y):
            return f'{250 + mx * x:.0f} {450 + my * y:.0f}'
        s += L(f'M{p(0, 150)} C{p(190, 170)} {p(40, 300)} {p(150, 330)} C{p(235, 355)} {p(210, 420)} {p(150, 400)}', sage, 9)
        s += L(f'M{p(30, 175)} C{p(230, 240)} {p(30, 390)} {p(0, 410)}', gold, 3)
        s += C(250 + mx * 150, 450 + my * 396, 16, rose, 3, gold)
    over = C(250, 450, 150, deep, 6, gold) + C(250, 450, 122, 'none', 2, gold)
    for i in range(12):
        a = i * math.pi / 6
        over += C(250 + 136 * math.sin(a), 450 - 136 * math.cos(a), 8, rose, 2, gold)
    for i in range(8):
        a = i * math.pi / 4
        over += C(250 + 58 * math.sin(a), 450 - 58 * math.cos(a), 34, 'none', 3, sage)
    over += C(250, 450, 30, rose, 4, gold)
    return card(500, 900, ground, s, gold, over=over)


def star_wheel():
    """A star wheel with matching halves: rings, spokes and scattered stars."""
    ground, deep, gold, paper = '#1c2448', '#10162f', '#d2b36a', '#efe6cc'
    s = ''
    for x, y, r in ((60, 60, 7), (130, 130, 4), (72, 190, 3), (190, 62, 4), (110, 300, 5)):
        for px, py in ((x, y), (500 - x, y), (x, 408 - y), (500 - x, 408 - y)):
            s += C(px, py, r, paper, 0, paper)
    for i in range(16):
        a = i * math.pi / 8
        s += L(f'M250 204 L{250 + 150 * math.sin(a):.1f} {204 - 150 * math.cos(a):.1f}', gold, 1.5)
    over = C(250, 204, 150, 'none', 4, gold) + C(250, 204, 112, 'none', 2, gold) + C(250, 204, 46, deep, 4, gold)
    star = ' '.join(f'{"M" if i == 0 else "L"}{250 + (40 if i % 2 == 0 else 14) * math.sin(i*math.pi/8):.1f} {204 - (40 if i % 2 == 0 else 14) * math.cos(i*math.pi/8):.1f}' for i in range(16)) + ' Z'
    over += P(star, paper, 2, gold)
    return card(500, 408, ground, s, gold, over=over)


def heroes():
    """Two crossed spears with red tassels around a star medallion, on wave scales."""
    ground, deep, gold, paper, red = '#5a1d18', '#3d120f', '#d2a857', '#efe2c4', '#b83a2a'
    s = ''
    for row in range(6):
        y = 40 + row * 56
        for k in range(-1, 9):
            x = k * 70 + (35 if row % 2 else 0)
            for r in (32, 21, 10):
                s += L(f'M{x-r} {y} A{r} {r} 0 0 1 {x+r} {y}', '#7a2b22', 3)
    s += L('M96 84 L404 653', gold, 9) + L('M404 84 L96 653', gold, 9)
    for x, side in ((96, 1), (404, -1)):
        s += path(f'M{x} 84 L{x-22*side} 40 L{x+6*side} 62 L{x+30*side} 34 L{x+20*side} 92 Z', paper)
        s += path(f'M{x+10*side} 108 C{x-30*side} 130 {x-36*side} 170 {x-18*side} 196 C{x-6*side} 168 {x+14*side} 150 {x+28*side} 140 Z', red)
    star = ' '.join(f'{"M" if i == 0 else "L"}{250 + (112 if i % 2 == 0 else 62) * math.sin(i*math.pi/8):.1f} {368.5 - (112 if i % 2 == 0 else 62) * math.cos(i*math.pi/8):.1f}' for i in range(16)) + ' Z'
    over = P(star, gold, 3, deep) + C(250, 368.5, 54, ground, 4, paper) + C(250, 368.5, 30, red, 3, gold)
    return card(500, 737, ground, s, gold, over=over)


def provinces():
    """A sailing boat on patterned waves, under a mist band, running to each end."""
    ground, deep, pale, paper, red = '#244a6b', '#17334d', '#8fb0c4', '#efe6d0', '#b4462f'
    s = ''
    for row in range(5):
        y = 205 + row * 34
        for k in range(-1, 10):
            x = k * 62 + (31 if row % 2 else 0)
            s += L(f'M{x-31} {y} Q{x} {y-28} {x+31} {y}', pale if row % 2 else paper, 2.4, 'opacity=".7"')
    s += path('M150 178 L350 178 C340 214 312 232 270 234 L214 234 C180 230 160 210 150 178 Z', deep)
    s += path('M242 48 L242 170 L168 164 C200 130 224 92 242 48 Z', paper)
    s += path('M258 62 C300 84 326 120 336 166 L258 170 Z', paper)
    for y in (100, 126, 150):
        s += L(f'M262 {y} l{30 + (y-100)//2} 6', red, 2.4)
    s += L('M250 40 L250 180', red, 5)
    over = P('M60 375 Q155 355 250 375 T440 375 Q345 395 250 375 T60 375 Z', paper, 2, deep) + C(250, 375, 30, red, 4, paper)
    return card(500, 750, ground, s, paper, over=over)


def creatures():
    """Two carp circling a pale moon, ripples running to each end."""
    ground, deep, moon, ink, red, pale = '#3d4650', '#2c333c', '#efe6cf', '#1d2228', '#b4462f', '#a9bcc0'
    s = ''
    for r in (150, 176, 204, 234):
        s += L(f'M{180-r} 345 A{r} {r} 0 0 1 {180+r} 345', pale, 1.6, 'opacity=".45"')
    s += P('M62 330 C64 232 140 164 232 184 C276 196 300 228 298 262 C290 252 276 246 262 248 C232 214 176 210 138 238 C108 260 96 296 100 340 Z', moon, 2.4)
    s += P('M62 330 C38 348 30 374 38 400 C54 386 66 382 78 388 C76 404 82 418 96 428 C108 402 108 370 100 340 Z', red, 2.2)
    s += P('M150 226 C160 196 188 186 210 194 C196 204 190 214 192 226 Z', red, 2)
    s += P('M112 262 C92 250 72 254 60 268 C76 272 88 282 98 294 Z', red, 2)
    s += C(274, 232, 6, ink, 1.4)
    s += L('M298 262 q14 6 16 22 M290 270 q6 14 0 24', moon, 2.4)
    for x, y in ((150, 250), (180, 238), (212, 236), (132, 278), (162, 266), (196, 256), (120, 310), (144, 298)):
        s += L(f'M{x-9} {y} q9 11 18 0', red, 2)
    for x, y in ((64, 110), (300, 96), (96, 62), (262, 140)):
        s += C(x, y, 7, 'none', 2, pale) + C(x, y, 2.5, pale, 0, pale)
    over = C(180, 345, 40, moon, 3, ink) + C(180, 345, 27, 'none', 1.6, red)
    return card(360, 690, ground, s, moon, over=over)


def fuji():
    """Rows of blue wave scales, the mountain above and, turned, below, with a pale sun between."""
    ground, deep, mid, paper, red = '#1f3a5f', '#152a47', '#4f7ba6', '#efe6d0', '#b4462f'
    s = ''
    for row in range(5):
        y = 34 + row * 34
        for k in range(-1, 14):
            x = k * 60 + (30 if row % 2 else 0)
            for r, c in ((30, mid), (20, deep), (10, paper)):
                s += f'<path fill="none" stroke="{c}" stroke-width="3" d="M{x-r} {y} A{r} {r} 0 0 1 {x+r} {y}"/>'
    s += path('M178 232 C236 206 318 148 352 112 Q370 104 388 112 C422 148 504 206 562 232 Z', mid)
    s += path('M326 138 C340 124 346 118 352 112 Q370 104 388 112 C396 120 404 128 414 138 L398 134 L388 148 L372 134 L358 150 L346 134 Z', paper)
    over = C(370, 250, 46, red, 5, paper) + C(370, 250, 30, 'none', 2, paper)
    return card(740, 500, ground, s, paper, over=over)


def roses():
    """One open rose seen from above, with a bud and leaves running to each end."""
    ground, cream, deep, mid, pink, leaf, vein = '#efe4cf', '#efe4cf', '#8c2636', '#b8404f', '#d9828a', '#47684c', '#9fb58f'
    s = ''
    s += ribbon([((250, 260), (250, 210), (232, 160), (250, 118))], 10, 6, leaf)
    for side in (-1, 1):
        for bx, by, tx, ty in ((250, 226, 108, 168), (248, 168, 150, 70)):
            tx2 = 250 + side * (250 - tx)
            mx, my = (250 + tx2) / 2, (by + ty) / 2
            s += path(f'M250 {by} Q{mx} {ty-30} {tx2} {ty} Q{mx+side*10} {by+22} 250 {by} Z', leaf)
            s += L(f'M250 {by} Q{mx} {my-14} {tx2} {ty}', vein, 2)
    s += path('M250 56 C276 78 282 108 250 128 C218 108 224 78 250 56 Z', mid)
    s += path('M226 92 C232 116 240 124 250 130 C260 124 268 116 274 92 C268 112 258 108 250 96 C242 108 232 112 226 92 Z', leaf)
    over = ''
    for n, r, col, off in ((5, 108, deep, -90), (5, 84, mid, -54), (5, 60, pink, -90)):
        for k in range(n):
            a = math.radians(k * 360 / n + off)
            x, y = 250 + r * .52 * math.cos(a), 350 + r * .52 * math.sin(a)
            over += C(round(x, 1), round(y, 1), round(r * .55), col, 2.5, cream)
    over += C(250, 350, 26, deep, 2.5, cream)
    over += L('M240 350 q10 -16 20 0 q-4 14 -16 8', cream, 3)
    return card(500, 700, ground, s, deep, over=over)


def birds():
    """Two swallows wheeling head to tail around a ringed egg."""
    ground, cream, blue, rust, leaf = '#2f4438', '#efe6cc', '#24395c', '#b8603a', '#8fa878'
    bird = (path('M250 150 C262 156 270 170 270 184 C318 168 376 176 438 232 C380 214 328 220 276 246 C284 270 292 300 320 340 C286 318 268 300 254 278 L250 300 L246 278 C232 300 214 318 180 340 C208 300 216 270 224 246 C172 220 120 214 62 232 C124 176 182 168 230 184 C230 170 238 156 250 150 Z', cream)
            + path('M250 156 C260 162 266 172 266 184 L250 196 L234 184 C234 172 240 162 250 156 Z', rust)
            + L('M250 196 L250 270', blue, 6) + L('M222 210 C180 198 140 200 108 208', blue, 4) + L('M278 210 C320 198 360 200 392 208', blue, 4))
    s = f'<g transform="translate(0 -64)">{bird}</g>'
    for x in (66, 434):
        for y in (110, 190, 270):
            s += path(f'M{x} {y-28} Q{x+20} {y} {x} {y+28} Q{x-20} {y} {x} {y-28} Z', leaf)
    over = C(250, 370, 46, blue, 6, cream) + C(250, 370, 20, rust, 3, cream)
    return card(500, 740, ground, s, cream, over=over)


def moths():
    """A broad blue morpho above its mirror, with the caterpillar's beads between."""
    ground, ink, blue, sky, cream, red = '#efe3c2', '#2a2118', '#2f6f9f', '#7db4cc', '#efe3c2', '#a8432c'
    s = ''
    for m in (1, -1):
        X = lambda v: 250 + m * v
        s += path(f'M250 176 C{X(60)} 80 {X(170)} 62 {X(200)} 104 C{X(214)} 160 {X(150)} 214 {X(60)} 218 C{X(140)} 232 {X(164)} 286 {X(128)} 312 C{X(80)} 330 {X(30)} 280 250 226 Z', ink)
        s += path(f'M250 184 C{X(58)} 106 {X(150)} 84 {X(178)} 112 C{X(188)} 154 {X(134)} 194 250 208 Z', blue)
        s += path(f'M250 220 C{X(70)} 228 {X(132)} 268 {X(118)} 296 C{X(82)} 312 {X(34)} 270 250 220 Z', blue)
        s += path(f'M250 190 C{X(46)} 136 {X(104)} 120 {X(132)} 132 C{X(120)} 164 {X(76)} 190 250 202 Z', sky)
        s += C(X(160), 116, 7, cream) + C(X(140), 102, 5, cream) + C(X(104), 290, 6, cream)
        s += L(f'M250 140 Q{X(20)} 90 {X(46)} 70', ink, 4) + C(X(46), 70, 6, ink)
    s += path('M250 134 C262 146 262 250 250 268 C238 250 238 146 250 134 Z', red)
    over = ''.join(C(250 + d, 345, 17 - abs(d) // 12, red if (d // 34) % 2 else blue, 3, ink) for d in (-102, -68, -34, 0, 34, 68, 102))
    return card(500, 690, ground, s, ink, over=over)


def comedy():
    """Flames below turning into the same flames above, around rings of stars."""
    ground, cream, gold, grey = '#141312', '#e8e0cc', '#b9ad90', '#6d665a'
    s = ''
    for x, h, w in ((250, 190, 54), (178, 148, 40), (322, 148, 40), (114, 104, 30), (386, 104, 30), (64, 70, 20), (436, 70, 20)):
        s += path(f'M{x} {66} C{x+w*.2} {66+h*.45} {x+w} {66+h*.55} {x+w*.55} {66+h*.85} C{x+w*.3} {66+h} {x-w*.3} {66+h} {x-w*.55} {66+h*.85} C{x-w} {66+h*.55} {x-w*.2} {66+h*.45} {x} 66 Z', cream)
        s += path(f'M{x} {66+h*.42} C{x+w*.45} {66+h*.66} {x+w*.3} {66+h*.82} {x} {66+h*.84} C{x-w*.3} {66+h*.82} {x-w*.45} {66+h*.66} {x} {66+h*.42} Z', grey)
    over = C(250, 340, 66, ground, 4, cream) + C(250, 340, 44, 'none', 2, gold)
    for i in range(16):
        a = math.radians(i * 22.5)
        over += C(round(250 + 55 * math.cos(a), 1), round(340 + 55 * math.sin(a), 1), 5, cream)
    over += C(250, 340, 18, cream)
    return card(500, 680, ground, s, cream, over=over)


def raggiera():
    """The Visconti sunburst: a small sun throwing long and short rays both ways."""
    ground, gold, pale, red = '#6d1f1c', '#d2a33c', '#f0e0b4', '#24395c'
    s = ''
    for i in range(24):
        a = math.radians(i * 15); r = (372 if i % 6 == 0 else 300) if i % 2 == 0 else 190
        x, y = 250 + min(206, max(-206, r * math.cos(a))), 495 + r * math.sin(a)
        nx, ny = -math.sin(a) * 15, math.cos(a) * 15
        s += path(f'M{250+nx:.1f} {495+ny:.1f} L{x:.1f} {y:.1f} L{250-nx:.1f} {495-ny:.1f} Z', gold)
    for x in (80, 420):
        for y in (80, 910):
            s += C(x, y, 24, gold, 3, pale) + C(x, y, 9, red, 1, pale)
    over = C(250, 495, 92, red, 10, gold) + C(250, 495, 58, gold, 4, pale) + C(250, 495, 22, red, 3, pale)
    return card(500, 990, ground, s, gold, over=over)


def biscia():
    """A lattice of gilded lozenges with small suns, after the tooled gold grounds of Milanese painting."""
    ground, gold, pale, blue = '#22345c', '#c99a3a', '#f0e0b4', '#7a2420'
    s = ''
    for y in range(95, 900, 100):
        for x in range(70, 440, 90):
            s += f'<path fill="none" stroke="{gold}" stroke-width="4" d="M{x} {y-50} L{x+45} {y} L{x} {y+50} L{x-45} {y} Z"/>' + C(x, y, 13, gold, 2, pale)
    over = C(250, 495, 96, blue, 10, gold) + C(250, 495, 60, gold, 4, pale)
    for i in range(8):
        a = math.radians(i * 45)
        over += C(250 + 34 * math.cos(a), 495 + 34 * math.sin(a), 9, ground, 1, pale)
    over += C(250, 495, 16, pale, 3, blue)
    return card(500, 960, ground, s, gold, over=over)


def main():
    from playwright.sync_api import sync_playwright
    jobs = [('sascha-schneider', sacred('tower', '#1d3b3a', '#2d5654', '#d6b877', '#ece6d8', 800)), ('halloween-cards', sacred('sun', '#2a1c14', '#4a3224', '#e08a2e', '#f3e4c4', 780)), ('christmas-carol', sacred('tower', '#1f4a37', '#2f664d', '#d9b061', '#f1e9d6', 700)), ('thought-forms', sacred('lotus', '#3b2a5c', '#574283', '#d9ae58', '#efe6da', 660)), ('spirit-photographs', sacred('feather', '#2b2b33', '#44444f', '#cfc8b4', '#eeeae0', 750)), ('fearsome-creatures', sacred('book', '#2c3446', '#46506a', '#c9ad72', '#ece7da', 588)), ('night-parade', sacred('book', '#2c3446', '#46506a', '#c9ad72', '#ece7da', 680)), ('dance-of-death', sacred('book', '#2c3446', '#46506a', '#c9ad72', '#ece7da', 700)), ('infernal-dictionary', sacred('book', '#2c3446', '#46506a', '#c9ad72', '#ece7da', 600)), ('bamberg-apocalypse', sacred('tower', '#6a2f3a', '#874a55', '#ddb45c', '#f3e6cc', 635)), ('leiden-aratea', sacred('sun', '#1f2f5a', '#38497c', '#dcae58', '#f0e4cb', 575)), ('dore-bible', sacred('book', '#2c3446', '#46506a', '#c9ad72', '#ece7da', 628)), ('pairraud', sacred('heart', '#2f5270', '#456a89', '#d8b56c', '#efe4cb', 765)), ('lenormand-daveluy', sacred('anchor', '#7d4f5a', '#96666f', '#ddbb74', '#f2e6cf', 760)), ('prophets-sibyls', sacred('book', '#4a3a2e', '#64503f', '#cfa964', '#efe5d0', 830)), ('aztec-daysigns', sacred('sun', '#2e5a52', '#437368', '#dba94c', '#f0e2c2', 500)), ('tres-riches-heures', sacred('tower', '#1f3f8c', '#3557a6', '#dcb14f', '#f1e8d2', 735)), ('book-of-wonders', sacred('girih', '#29457a', '#3c5b94', '#d9ae58', '#eadfc6', 781)), ('ravi-varma', sacred('feather', '#145a62', '#23737b', '#dfae4a', '#f1e2b8', 700)), ('tsakli', sacred('lotus', '#1f3a5c', '#31527a', '#d9a84f', '#e9dcc0', 555)), ('borbonicus', sacred('fret', '#1f6b6a', '#33827f', '#dcae58', '#f2e6c8', 530)), ('jeu-de-la-main', emblem('hand', '#6a4a3a', '#85614e', '#d7b06a', '#eedfc4', 892)), ('petit-etteilla', emblem('key', '#2c3f7c', '#465b9a', '#d9b76c', '#efe6d0', 762)), ('petit-oracle', emblem('globe', '#5a4a2a', '#76643c', '#d8b76a', '#eee2c2', 776)), ('oracle-des-dames', emblem('eye', '#232326', '#46464c', '#c9c3b4', '#f2efe6', 1030)), ('lenormand-dondorf', emblem('fish', '#7a3b32', '#955247', '#dcb368', '#f2e5c8', 795)), ('lenormand-reutlingen', emblem('clover', '#4f6b45', '#67845c', '#dbbd72', '#f1e7cc', 750)), ('livre-du-destin', emblem('destin', '#2f4a5c', '#466477', '#d5b36c', '#eee3c8', 757)), ('petit-sorcier', emblem('wand', '#6d2f2a', '#8a453c', '#d9b066', '#f0e2c4', 766)), ('ladies-oracle', marbled()), ('minchiate', giglio()), ('etteilla', thoth()), ('grand-lenormand', starchart()), ('sibylle-salons', salon_back()), ('french-bonne-aventure', parlor()), ('falconnier-1896', nile()), ('atalanta-fugiens', retort()), ('cellarius-harmonia', orrery_back()), ('rackham-tales', bramble()), ('dulac-tales', lattice()), ('grandville-flowers', posy()), ('lambspring', ouroboros()), ('temple-flora', glasshouse()), ('beardsley-line', masks()), ('mucha-panels', whiplash()), ('hevelius-sky', star_wheel()), ('kuniyoshi-heroes', heroes()), ('hiroshige-provinces', provinces()), ('koson-animals', creatures()), ('hokusai-fuji', fuji()), ('hofamterspiel-1455', courts()), ('cloisters-1475', cloisters()), ('haeckel-forms', jelly()), ('splendor-solis', solis()), ('blake-job', job()), ('yoshitoshi-ghosts', ghosts()), ('redoute-roses', roses()), ('audubon-birds', birds()), ('dore-comedy', comedy()), ('visconti-sforza', raggiera()), ('cary-yale', biscia()), ('seals-and-spirits', emblem('eye', '#3a2430', '#553849', '#d0ad6c', '#eee2cc', 667).replace('width="500" height="667"', 'width="600" height="800"', 1)), ('wonder-clock', emblem('clock', '#1f3a36', '#2f524c', '#d0ad6c', '#eee2cc', 667).replace('width="500" height="667"', 'width="600" height="800"', 1)), ('redoute-lilies', emblem('clover', '#2f4a3a', '#42604d', '#d0ad6c', '#eee2cc', 667).replace('width="500" height="667"', 'width="600" height="800"', 1)), ('bloch-fishes', emblem('fish', '#1d3f56', '#2c5470', '#d0ad6c', '#eee2cc', 667).replace('width="500" height="667"', 'width="600" height="800"', 1)), ('lilac-fairy', emblem('wand', '#5a3f6e', '#70538a', '#d0ad6c', '#eee2cc', 667).replace('width="500" height="667"', 'width="600" height="800"', 1)), ('aldrovandi-monsters', emblem('fish', '#5b2b22', '#743b30', '#d0ad6c', '#eee2cc', 667).replace('width="500" height="667"', 'width="600" height="800"', 1)), ('posada-street', emblem('sun', '#8a3b24', '#a44d32', '#d0ad6c', '#eee2cc', 667).replace('width="500" height="667"', 'width="600" height="800"', 1)), ('simeon-solomon', emblem('heart', '#4a2640', '#643758', '#d0ad6c', '#eee2cc', 667).replace('width="500" height="667"', 'width="600" height="800"', 1)), ('harry-clarke', emblem('book', '#1f2440', '#343b66', '#d0ad6c', '#eee2cc', 667).replace('width="500" height="667"', 'width="600" height="800"', 1)), ('svyatki-oracle', emblem('eye', '#27465a', '#3a627a', '#d0ad6c', '#eee2cc', 667).replace('width="500" height="667"', 'width="600" height="800"', 1)), ('hilma-af-klint', emblem('lotus', '#3a5a8c', '#5276ad', '#d0ad6c', '#eee2cc', 667).replace('width="500" height="667"', 'width="600" height="800"', 1))]
    with sync_playwright() as p:
        kw = {}
        exe = os.environ.get('CHROMIUM')
        if exe:
            kw['executable_path'] = exe
        browser = p.chromium.launch(**kw)
        for did, svg in jobs:
            own = pathlib.Path(__file__).parent / 'backs' / f'{did}.svg'  # a finished drawing wins; made at 700 px wide by hand
            if own.exists():
                continue
            d = ROOT / did; d.mkdir(parents=True, exist_ok=True)
            (d / f'{BACKS[did]}.svg').write_text(svg)
            w, h = (int(svg.split(f'{k}="')[1].split('"')[0]) for k in ('width', 'height'))
            page = browser.new_page(viewport={'width': w, 'height': h})
            page.set_content(f'<body style="margin:0">{svg}</body>')
            page.screenshot(path='/tmp/back.png')
            from PIL import Image
            Image.open('/tmp/back.png').convert('RGB').save(d / f'{BACKS[did]}.webp', 'WEBP', quality=92)
            page.close()
        browser.close()


if __name__ == '__main__':
    main()

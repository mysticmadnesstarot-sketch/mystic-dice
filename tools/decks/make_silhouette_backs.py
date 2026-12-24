"""Cut-paper card backs in the house style: a few big flat shapes, sharp points, and true 180° symmetry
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


def horn(fill, gap):
    """One curved hunting horn: wide bell at the left, point at the right, two bands cut through."""
    s = path('M96 268 C92 180 170 112 262 116 C344 120 408 170 432 252 L444 300 C408 244 356 204 288 200 C222 196 178 224 166 276 Z', fill)
    s += path('M74 262 L190 270 L178 304 L84 294 Z', fill)
    s += ribbon([((200, 118), (194, 150), (206, 184), (222, 212))], 10, 10, gap)
    s += ribbon([((336, 130), (322, 160), (314, 184), (312, 214))], 10, 10, gap)
    return s


def cloisters():
    """Two hunting horns circling each other, one tether looping between them."""
    ground, red, blue, gold, ink = '#e7d6b3', '#a23b27', '#24495f', '#bd8d3c', '#3a281e'
    s = horn(red, ground)
    # the strap that carries the horn
    s += ribbon([((130, 290), (96, 380), (150, 430), (250, 470))], 13, 13, blue)
    s += ribbon([((438, 290), (470, 370), (380, 420), (250, 470))], 6, 13, blue)
    s += ribbon([((250, 470), (170, 400), (210, 318), (262, 322)), ((262, 322), (314, 326), (320, 396), (250, 470))], 13, 13, blue)
    s += path('M250 306 a26 26 0 1 0 0.1 0 Z M250 318 a14 14 0 1 1 -0.1 0 Z', gold)
    s += ribbon([((96, 370), (70, 400), (78, 430), (44, 456))], 10, 0, blue)
    s += ribbon([((100, 380), (96, 416), (112, 432), (96, 470))], 10, 0, blue)
    over = path('M250 438 L282 470 L250 502 L218 470 Z', gold)
    return card(500, 940, ground, s, red, over)


def jelly():
    """Two jellyfish, tendrils weaving together in the middle (for the Haeckel deck)."""
    ground, cream, aqua, coral = '#0f3a40', '#eadfbe', '#6fa79c', '#c96a4b'
    s = ''
    for i, (x0, sway, length, col, width) in enumerate([(128, -70, 250, aqua, 13), (168, 60, 330, cream, 11), (212, -46, 290, aqua, 9),
                                                          (288, 52, 360, cream, 11), (332, -64, 270, aqua, 9), (374, 72, 300, aqua, 13)]):
        y = 214
        s += ribbon([((x0, y), (x0 + sway, y + length * .3), (x0 - sway, y + length * .62), (x0 + sway * .5, y + length))], width, 0, col)
    s += ribbon([((236, 210), (180, 300), (300, 340), (232, 440))], 44, 0, coral)
    s += ribbon([((268, 210), (330, 290), (214, 360), (286, 470))], 34, 0, coral)
    s += path('M78 224 C80 100 156 46 250 44 C344 46 420 100 422 224 L394 204 L372 238 L346 206 L312 244 L282 208 L250 248 L218 208 L188 244 L154 206 L128 238 L106 204 Z', cream)
    s += path('M150 168 C160 112 200 86 250 84 C300 86 340 112 350 168 C320 140 288 130 250 130 C212 130 180 140 150 168 Z', coral)
    return card(500, 710, ground, s, cream)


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
            (d / 'back-silhouette.svg').write_text(svg)
            w, h = (int(svg.split(f'{k}="')[1].split('"')[0]) for k in ('width', 'height'))
            page = browser.new_page(viewport={'width': w, 'height': h})
            page.set_content(f'<body style="margin:0">{svg}</body>')
            page.screenshot(path='/tmp/back.png')
            from PIL import Image
            Image.open('/tmp/back.png').convert('RGB').save(d / 'back-silhouette.webp', 'WEBP', quality=92)
            page.close()
        browser.close()


if __name__ == '__main__':
    main()

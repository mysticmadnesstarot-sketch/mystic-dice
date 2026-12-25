"""Print files for the altar mats and the matching spread mats: vector art with bleed, no screen texture.
Run: CHROMIUM=<path> python3 tools/mats/print_mats.py <out folder>
Altar mats are drawn square; the art is turned so it stands upright when the mat lies as a diamond."""
import math, os, re, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import make_mats as M
from playwright.sync_api import sync_playwright
ALTAR_IN, BLEED = 24, 0.25
SPREAD = {'moon': ('#39466f', '#e4e8f6'), 'sun': ('#4a2418', '#f3d59a'), 'garden': ('#46664f', '#eef0d8'), 'stars': ('#553667', '#eedcb2'), 'linen': ('#6d5a45', '#f1e6d0')}
CARD = (2.76, 4.72)  # a standard tarot card, inches
# Slot centres in inches from the middle of the mat, x right and y up, and whether the card lies across
def spreads():
    w, h = CARD; gx, gy = w + .55, h + .6
    return {
        'three-card': [('Past', -gx, 0, 0), ('Present', 0, 0, 0), ('Future', gx, 0, 0)],
        'five-card-cross': [('Past', -gx - .4, 0, 0), ('Present', 0, 0, 0), ('Future', gx + .4, 0, 0), ('Crown', 0, gy, 0), ('Foundation', 0, -gy, 0)],
        'celtic-cross': [('Heart', -3.1, 0, 0), ('Crossing', -3.1, 0, 1), ('Crown', -3.1, gy, 0), ('Root', -3.1, -gy, 0), ('Past', -7.2, 0, 0), ('Near future', 1.0, 0, 0)]
                        + [(n, 5.6, (i - 1.5) * gy, 0) for i, n in enumerate(['Self', 'Environment', 'Hopes and fears', 'Outcome'])],
    }

def altar(key):
    draw, ground, ink = M.MATS[key]; s = ALTAR_IN + 2 * BLEED; k = ALTAR_IN / M.N
    body = draw().replace('INK', ink).replace('GROUND', ground)
    n, c = M.N, M.C
    return s, s, f'''<svg xmlns="http://www.w3.org/2000/svg" width="{s}in" height="{s}in" viewBox="0 0 {s} {s}"><rect width="{s}" height="{s}" fill="{ground}"/>
<g transform="translate({BLEED} {BLEED}) scale({k})"><g transform="rotate(-45 {c} {c})">{body}</g>
<rect x="34" y="34" width="{n-68}" height="{n-68}" rx="5" fill="none" stroke="{ink}" stroke-width="3.5"/><rect x="46" y="46" width="{n-92}" height="{n-92}" rx="4" fill="none" stroke="{ink}" stroke-width="1.6"/></g></svg>'''

def spread(key, slots):
    ground, ink = SPREAD[key]; w, h = CARD; pad = 1.15; ext = [((h if r else w) / 2, (w if r else h) / 2) for *_, r in slots]
    l = min(x - e[0] for (_, x, y, r), e in zip(slots, ext)) - pad; rr = max(x + e[0] for (_, x, y, r), e in zip(slots, ext)) + pad
    b = min(y - e[1] for (_, x, y, r), e in zip(slots, ext)) - pad; t = max(y + e[1] for (_, x, y, r), e in zip(slots, ext)) + pad
    W, H = rr - l, t - b; o = ''
    for name, x, y, r in slots:
        cx, cy = x - l + BLEED, t - y + BLEED
        ly = h / 2 - .22 if r else -h / 2 + .42
        o += f'<g transform="translate({cx:.3f} {cy:.3f}) rotate({-90 if r else 0})"><rect x="{-w/2-.12:.3f}" y="{-h/2-.12:.3f}" width="{w+.24:.3f}" height="{h+.24:.3f}" rx=".16" fill="none" stroke="{ink}" stroke-width=".028"/><text x="0" y="{ly:.3f}" text-anchor="middle" font-family="Georgia, serif" font-size=".29" fill="{ink}">{name}</text></g>'
    for x, y in ((.62, .62), (W - .62, .62), (.62, H - .62), (W - .62, H - .62)):
        o += f'<g transform="translate({x+BLEED:.3f} {y+BLEED:.3f}) scale(.01)">{M.star(0, 0, 15, 4, 4, ink)}</g>'
    fw, fh = W + 2 * BLEED, H + 2 * BLEED
    return fw, fh, f'''<svg xmlns="http://www.w3.org/2000/svg" width="{fw:.3f}in" height="{fh:.3f}in" viewBox="0 0 {fw:.3f} {fh:.3f}"><rect width="{fw:.3f}" height="{fh:.3f}" fill="{ground}"/>
<rect x="{BLEED+.38}" y="{BLEED+.38}" width="{W-.76:.3f}" height="{H-.76:.3f}" rx=".08" fill="none" stroke="{ink}" stroke-width=".045"/>{o}</svg>'''

if __name__ == '__main__':
    out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    jobs = {f'altar-mat-{k}': altar(k) for k in M.MATS}
    jobs |= {f'spread-mat-{n}-{k}': spread(k, s) for k in M.MATS for n, s in spreads().items()}
    with sync_playwright() as p:
        b = p.chromium.launch(**({'executable_path': os.environ['CHROMIUM']} if os.environ.get('CHROMIUM') else {})); pg = b.new_page()
        for name, (w, h, svg) in jobs.items():
            (out / f'{name}.svg').write_text(svg)
            pg.set_content(f'<style>@page{{margin:0;size:{w}in {h}in}}body{{margin:0}}svg{{display:block}}</style>{svg}')
            pg.pdf(path=str(out / f'{name}.pdf'), width=f'{w}in', height=f'{h}in', print_background=True, page_ranges='1')
            print(name, f'{w - 2*BLEED:.2f} x {h - 2*BLEED:.2f} in')
        b.close()

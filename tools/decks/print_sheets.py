"""Home-print sheets for a deck: US Letter, 2.5 x 3.5 in cards, nine up, at 300 dpi.
Usage: python3 tools/decks/print_sheets.py <deck-id> <out.pdf> [sheets]
Pages alternate back, front. Backs are one seamless pattern over the whole page, so a
few millimetres of misalignment does not show. Cut marks are printed on the front side only.
Uses the app images (about 240 dpi at this size); use full-size originals for a selling run.
"""
import json, pathlib, sys
from PIL import Image, ImageDraw, ImageColor
ROOT = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks'
DPI = 300
PW, PH, W, H = 2550, 3300, 750, 1050
X0, Y0 = (PW - 3 * W) // 2, (PH - 3 * H) // 2


def mix(a, b, t):
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b))


def star(d, x, y, r, fill):
    k = r * .28
    d.polygon([(x, y - r), (x + k, y - k), (x + r, y), (x + k, y + k), (x, y + r), (x - k, y + k), (x - r, y), (x - k, y - k)], fill=fill)


def back(edge):
    ground = ImageColor.getrgb(edge)
    page = Image.new('RGB', (PW, PH), ground)
    d = ImageDraw.Draw(page)
    big, small = mix(ground, (222, 190, 120), .75), mix(ground, (222, 190, 120), .35)
    step = 150
    for j, y in enumerate(range(0, PH + step, step // 2)):
        for x in range((j % 2) * step // 2, PW + step, step):
            d.line([(x - 36, y), (x, y - 36), (x + 36, y), (x, y + 36), (x - 36, y)], fill=small, width=4)
            star(d, x, y, 20, big)
    return page


def main(deck, out, sheets=0):
    folder = ROOT / deck
    m = json.loads((folder / 'manifest.json').read_text())
    cards = m['cards']
    pages = []
    for i in range(0, len(cards), 9):
        front = Image.new('RGB', (PW, PH), 'white')
        for k, c in enumerate(cards[i:i + 9]):
            im = Image.open(folder / c['image']).convert('RGB')
            mat = im.getpixel((3, 3))
            fit = min(W / im.width, H / im.height)
            tile = Image.new('RGB', (W, H), mat)
            small = im.resize((round(im.width * fit), round(im.height * fit)), Image.Resampling.LANCZOS)
            tile.paste(small, ((W - small.width) // 2, (H - small.height) // 2))
            front.paste(tile, (X0 + k % 3 * W, Y0 + k // 3 * H))
        d = ImageDraw.Draw(front)
        for n in range(4):
            x, y = X0 + n * W, Y0 + n * H
            d.line([(x, 0), (x, Y0 - 8)], fill='black', width=2); d.line([(x, PH - Y0 + 8), (x, PH)], fill='black', width=2)
            d.line([(0, y), (X0 - 8, y)], fill='black', width=2); d.line([(PW - X0 + 8, y), (PW, y)], fill='black', width=2)
        pages += [back(m['edgeColor']), front]
        if sheets and len(pages) >= 2 * sheets:
            break
    pages[0].save(out, save_all=True, append_images=pages[1:], resolution=DPI, quality=92)
    print('sheets', len(pages) // 2)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 0)

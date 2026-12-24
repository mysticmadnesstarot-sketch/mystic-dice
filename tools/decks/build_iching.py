#!/usr/bin/env python3
"""I Ching: 64 original drawn hexagram cards and a reversible back.
Usage: python3 tools/decks/build_iching.py  (reads meanings/iching-all.json; needs Noto Serif CJK)."""
import json, pathlib
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/cards/decks/iching'
CJK = '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc'
LATIN = '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'
W, H, S = 500, 800, 2
PAPER, INK, RED = (238, 229, 208), (34, 30, 26), (150, 52, 40)
NIGHT, BONE, GOLD = (22, 30, 48), (232, 224, 205), (190, 154, 92)


def font(path, size):
    return ImageFont.truetype(path, size * S)


def bars(d, cx, y, w, h, gap, bits, fill):
    """bits run bottom to top; y is the top edge of the highest line."""
    for i, b in enumerate(reversed(bits)):
        top = y + i * (h + gap)
        spans = [(-w / 2, w / 2)] if b == '1' else [(-w / 2, -w * .09), (w * .09, w / 2)]
        for a, z in spans:
            d.rectangle([(cx + a) * S, top * S, (cx + z) * S, (top + h) * S], fill=fill)


def face(c):
    im = Image.new('RGB', (W * S, H * S), PAPER)
    d = ImageDraw.Draw(im)
    d.rectangle([22 * S, 22 * S, (W - 22) * S, (H - 22) * S], outline=INK, width=2 * S)
    d.rectangle([32 * S, 32 * S, (W - 32) * S, (H - 32) * S], outline=INK, width=S)
    d.text((W / 2 * S, 78 * S), str(c['n']), font=font(LATIN, 30), fill=INK, anchor='mm')
    bars(d, W / 2, 130, 250, 30, 22, c['lines'], INK)
    size = 110 if len(c['char']) == 1 else 92
    d.text((W / 2 * S, 540 * S), c['char'], font=font(CJK, size), fill=RED, anchor='mm')
    d.text((W / 2 * S, 645 * S), c['pinyin'], font=font(LATIN, 24), fill=INK, anchor='mm')
    name, fs = c['english'], 34
    while d.textlength(name, font=font(LATIN, fs)) > (W - 100) * S:
        fs -= 1
    d.text((W / 2 * S, 710 * S), name, font=font(LATIN, fs), fill=INK, anchor='mm')
    return im.resize((W, H), Image.Resampling.LANCZOS)


def back():
    """Four trigrams above, the same four turned below, so the back reads the same either way."""
    half = Image.new('RGBA', (W * S, H * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(half)
    for x, y, bits in [(250, 90, '111'), (118, 180, '110'), (382, 180, '011'), (250, 225, '101')]:
        bars(d, x, y, 96, 13, 11, bits, BONE)
    im = Image.new('RGBA', (W * S, H * S), NIGHT + (255,))
    im.alpha_composite(half)
    im.alpha_composite(half.rotate(180))
    d = ImageDraw.Draw(im)
    for r, col, width in [(92, GOLD, 4), (74, BONE, 2), (20, GOLD, 4)]:
        d.ellipse([(250 - r) * S, (400 - r) * S, (250 + r) * S, (400 + r) * S], outline=col, width=width * S)
    for inset, col, width in [(20, GOLD, 4), (34, BONE, 1)]:
        d.rectangle([inset * S, inset * S, (W - inset) * S, (H - inset) * S], outline=col, width=width * S)
    return im.convert('RGB').resize((W, H), Image.Resampling.LANCZOS)


def main():
    entries = json.loads((ROOT / 'tools/decks/meanings/iching-all.json').read_text())
    (OUT / 'cards').mkdir(parents=True, exist_ok=True)
    rights = 'Original MMTC drawing of the traditional hexagrams.'
    cards = []
    for x in entries:
        face(x).save(OUT / 'cards' / f"{x['id']}.webp", 'WEBP', quality=86)
        cards.append(dict(id=x['id'], name=x['name'], arcana='oracle', suit='major', suitName='Hexagrams', rank=x['n'], shortLabel=str(x['n']),
                          image=f"cards/{x['id']}.webp", rights=rights, lines=x['lines'], character=x['char'], pinyin=x['pinyin'], meaning=x['meaning']))
    back().save(OUT / 'back-v1.webp', 'WEBP', quality=90)
    manifest = dict(schemaVersion=1, id='iching', name='I Ching', subtitle='The Book of Changes · 64 cards', creator='Traditional Chinese text; cards drawn by MMTC',
                    description='The 64 hexagrams of the Book of Changes, in the traditional King Wen order.', cardCount=64,
                    dimensionsMm=dict(width=70, height=112, thickness=.5), edgeColor='#1d2a44', artworkLicense=rights,
                    credit='Hexagrams from the Yijing. Card drawings and short notes by MMTC.',
                    back=dict(image='back-v1.webp', rights='Original MMTC design'),
                    about=dict(byline='China · Zhou dynasty and after', history=[
                        'The I Ching, or Book of Changes, began as a diviner\u2019s manual in China about three thousand years ago. Later commentaries made it one of the classics of Chinese thought.',
                        'Each hexagram is six lines, solid or broken, built from two groups of three called trigrams. The order here is the traditional one credited to King Wen.',
                        'People traditionally cast a hexagram with yarrow stalks or three coins. Drawing a card is a simpler modern way in, and the upright and turned readings are our own short notes, not a translation.']),
                    cards=cards)
    (OUT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n')
    print('iching', len(cards))


if __name__ == '__main__':
    main()

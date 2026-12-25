#!/usr/bin/env python3
"""Great Game of the Hand: a back assembled from the deck's own 1890 engravings.
The ace of the Sun's crown, sun and hand, the other six planet signs each in its suit ink, turned half way round so
upright and reversed cannot be told apart. Run from the repo root."""
import math, pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
D = pathlib.Path('public/cards/decks/jeu-de-la-main')
W, H, K = 1000, 1784, 3          # output size; drawn at K times
def card(n): return Image.open(D/'cards'/('gm-%02d.webp' % n)).convert('RGB')

def engraving(n, box, scale):
    """lift one engraving off its card: the ink as an alpha mask, and the ink's own colour"""
    c = card(n).crop(box)
    c = c.resize((round(c.width*scale*K), round(c.height*scale*K)), Image.LANCZOS)
    a = np.asarray(c, np.float32); L = a @ np.array([.299, .587, .114], np.float32)
    paper, ink = np.percentile(L, 80), np.percentile(L, 2)
    al = np.clip((paper-L)/(paper-ink)*1.25-.12, 0, 1)
    col = np.median(a[L <= np.percentile(L, 6)], axis=0)
    out = Image.new('RGBA', c.size, tuple(int(v) for v in col*.9)+(0,))
    out.putalpha(Image.fromarray((al*255).astype(np.uint8)))
    return out, tuple(int(v) for v in col*.9)

hand, BROWN = engraving(50, (176, 249, 392, 614), 1.42)
# the ruled corner of the card's side box sits inside the hand's crop: take it out
al = np.asarray(hand.getchannel('A')).copy(); al[round((572-249)*1.42*K):, round((345-176)*1.42*K):] = 0; hand.putalpha(Image.fromarray(al))
crown, _ = engraving(50, (182, 122, 296, 250), 1.42)
planets = [engraving(*p) for p in (
    (8, (203, 177, 295, 268), 1.0),      # Moon
    (15, (55, 165, 137, 240), 1.05),     # Mars
    (23, (222, 190, 276, 264), 1.3),     # Mercury
    (30, (38, 180, 150, 262), .98),      # Jupiter
    (37, (376, 184, 446, 262), 1.2),     # Venus
    (43, (224, 203, 290, 261), 1.25))]   # Saturn

# the Moon is printed in a very pale lilac: press it harder so it reads at card size
m, mc = planets[0]; mc = tuple(int(v*.72) for v in mc); al = np.asarray(m.getchannel('A'), np.float32)/255
m = Image.new('RGBA', m.size, mc+(0,)); m.putalpha(Image.fromarray((np.clip(al*2.3, 0, 1)**.8*255).astype(np.uint8))); planets[0] = (m, mc)
sample = np.asarray(card(50).crop((150, 640, 330, 760)), np.float32)
paper = tuple(int(v) for v in np.median(sample.reshape(-1, 3), axis=0))
half = Image.new('RGBA', (W*K, H*K), (0, 0, 0, 0))
d = ImageDraw.Draw(half)
def place(im, x, y): half.alpha_composite(im, (round(x*K-im.width/2), round(y*K-im.height/2)))
def ring(x, y, r, col, w): d.ellipse([(x-r)*K, (y-r)*K, (x+r)*K, (y+r)*K], outline=col, width=round(w*K))

place(crown, 500, 228)
place(hand, 500, 575)
for i, (im, col) in enumerate(planets):
    x, y = (172 if i < 3 else 828), 330+(i % 3)*178
    ring(x, y, 76, col, 4); ring(x, y, 66, col, 1.5); place(im, x, y)

layer = Image.alpha_composite(half, half.rotate(180))
d = ImageDraw.Draw(layer)
def star(x, y, r, n, inner, col):
    d.polygon([((x+math.cos(a)*(r if i % 2 == 0 else r*inner))*K, (y+math.sin(a)*(r if i % 2 == 0 else r*inner))*K)
               for i, a in enumerate(-math.pi/2+j*math.pi/n for j in range(2*n))], fill=col)
for x in (172, 828): star(x, H/2, 24, 8, .32, BROWN)
ring(500, H/2, 80, BROWN, 5); ring(500, H/2, 68, BROWN, 1.5); star(500, H/2, 58, 8, .36, BROWN); ring(500, H/2, 12, paper, 7)
for x in (330, 670): star(x, H/2, 15, 4, .25, BROWN)
# the card's own frame: a solid band, then ruled lines and ruled corner boxes
d.rectangle([0, 0, W*K-1, H*K-1], outline=BROWN, width=38*K)
for m, w in ((58, 4), (72, 1.5)): d.rectangle([m*K, m*K, (W-m)*K, (H-m)*K], outline=BROWN, width=round(w*K))
for x in (72, W-154):
    for y in (72, H-154):
        d.rectangle([x*K, y*K, (x+82)*K, (y+82)*K], outline=BROWN, width=3*K); star(x+41, y+41, 27, 8, .36, BROWN)

out = Image.new('RGBA', layer.size, paper+(255,)); out.alpha_composite(layer)
out = out.convert('RGB').resize((W, H), Image.LANCZOS)
rng = np.random.RandomState(4)
grain = np.asarray(Image.fromarray(rng.normal(128, 22, (H, W)).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8)), np.float32)-128
out = Image.fromarray(np.clip(np.asarray(out, np.float32)+grain[..., None]*.45, 0, 255).astype(np.uint8))
out.resize(Image.open(D/'back-v1.webp').size, Image.LANCZOS).save(D/'back-v2.webp', quality=90)
out.save('/tmp/br/hand-back.png')

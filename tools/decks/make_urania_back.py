#!/usr/bin/env python3
"""Reversible Urania's Mirror back: Sidney Hall's Draco (1824), cut from the plate, twice around a blazing sun.
Sky, sun and frame are MMTC drawing. Usage: make_urania_back.py <dir with the Commons scans>   (needs opencv)"""
import json, math, pathlib, random, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

OUT = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks/urania-mirror/back-v3.webp'
BODY = [(285,92),(325,108),(345,128),(372,108),(405,115),(420,142),(405,168),(375,178),(355,170),(352,190),(372,215),(402,235),(432,252),(446,282),(438,312),(412,320),(388,300),(366,308),(335,322),(300,322),(272,302),(250,272),(228,246),(195,232),(172,246),(168,276),(190,297),(216,292),(228,270),(218,250),(195,232),(160,226),(120,228),(92,248),(86,278),(104,298),(132,298),(146,276),(138,256),(118,240),(92,248),(84,300),(64,338),(50,375),(56,405),(80,420),(101,406),(102,384),(84,374),(88,420),(108,450),(100,480),(76,500),(56,530),(60,558),(84,575),(108,562),(115,535),(98,516),(78,524),(84,568),(130,584),(180,592),(206,588)]
HEAD = [(182,118),(215,98),(245,84),(262,68),(285,72),(322,68),(300,92),(308,108),(292,135),(255,160),(222,168),(196,150),(205,134),(184,132)]
TONGUE = [(108,116),(130,108),(128,118),(160,124),(190,122),(188,130),(150,132),(126,134),(122,146)]
BEAR = [(105,322),(190,318),(280,350),(300,400),(320,430),(335,520),(310,532),(280,490),(250,445),(160,430),(105,360)]


def dragon(src):
    items = json.load(open(src / 'manifest.json'))['items']
    rgb = np.array(Image.open(src / items[79]['file']).convert('RGB'))
    h, w = rgb.shape[:2]
    mask = np.full((h, w), cv2.GC_BGD, np.uint8)
    line = np.array(BODY, np.int32)
    cv2.polylines(mask, [line], False, cv2.GC_PR_FGD, 46)
    for poly in (HEAD, TONGUE): cv2.fillPoly(mask, [np.array(poly, np.int32)], cv2.GC_PR_FGD)
    cv2.polylines(mask, [line], False, cv2.GC_FGD, 9)
    cv2.fillPoly(mask, [np.array([(222,100),(280,88),(290,112),(250,120),(225,112)], np.int32)], cv2.GC_FGD)
    cv2.fillPoly(mask, [np.array(BEAR, np.int32)], cv2.GC_BGD)
    for c in ((376,142),(208,266),(118,268),(427,272),(82,398),(83,545)): cv2.circle(mask, c, 6, cv2.GC_BGD, -1)
    cv2.grabCut(rgb[:, :, ::-1].copy(), mask, None, np.zeros((1, 65)), np.zeros((1, 65)), 8, cv2.GC_INIT_WITH_MASK)
    a = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(a)
    a = np.where(np.isin(lab, [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] > 250]), 255, 0).astype(np.uint8)
    a = cv2.resize(a, (w * 4, h * 4), interpolation=cv2.INTER_CUBIC)
    a = cv2.threshold(cv2.GaussianBlur(a, (0, 0), 3), 127, 255, cv2.THRESH_BINARY)[1]
    art = Image.fromarray(rgb).resize((w * 4, h * 4), Image.Resampling.LANCZOS)
    art = ImageEnhance.Color(art.filter(ImageFilter.UnsharpMask(3, 80, 2))).enhance(1.35).convert('RGBA')
    art.putalpha(Image.fromarray(a))
    return art.crop(art.getbbox())


def main(src):
    W, H = 1000, 1500; cx, cy = 500, 750
    y, x = np.mgrid[0:H, 0:W]
    def cloud(px, py, r, col): return np.exp(-(((x - px) ** 2 + (y - py) ** 2) / r ** 2))[..., None] * np.array(col)
    sky = np.zeros((H, W, 3)) + (13, 18, 44)
    for px, py, r, col in ((cx, cy, 520, (50, 34, 70)), (150, 330, 300, (4, 44, 64)), (cx, cy, 250, (120, 66, 18))):
        sky += cloud(px, py, r, col) + cloud(W - px, H - py, r, col)
    half = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(half)
    random.seed(1824)
    for _ in range(330):
        px, py, r = random.uniform(30, W - 30), random.uniform(30, cy), random.choice((1, 1, 1.5, 2, 3))
        d.ellipse((px - r, py - r, px + r, py + r), fill=(226, 230, 255, random.randint(110, 255)))
    for px, py, r in ((92, 104, 30), (905, 120, 22), (880, 640, 26), (110, 590, 18), (512, 66, 20)):
        d.polygon([(px + (r if k % 2 == 0 else r * .16) * math.cos(k * math.pi / 4), py + (r if k % 2 == 0 else r * .16) * math.sin(k * math.pi / 4)) for k in range(8)], fill=(255, 240, 205, 255))
    card = Image.fromarray(np.clip(sky, 0, 255).astype(np.uint8)).convert('RGBA')
    card.alpha_composite(half); card.alpha_composite(half.rotate(180))

    rays = Image.new('RGBA', (W * 3, H * 3)); d = ImageDraw.Draw(rays)
    def at(r, a): return ((cx + r * math.cos(a)) * 3, (cy + r * math.sin(a)) * 3)
    for n in range(32):
        a = n * math.pi / 16; L = (760, 330, 520, 330)[n % 4]
        d.polygon([at(L, a), at(96, a - .055), at(96, a + .055)], fill=(236, 190, 96, 120 if n % 4 else 170))
    d.ellipse([v * 3 for v in (cx - 118, cy - 118, cx + 118, cy + 118)], outline=(244, 208, 126, 255), width=12)
    d.ellipse([v * 3 for v in (cx - 100, cy - 100, cx + 100, cy + 100)], fill=(255, 224, 150, 255))
    d.ellipse([v * 3 for v in (cx - 72, cy - 72, cx + 72, cy + 72)], fill=(255, 244, 208, 255))
    card.alpha_composite(rays.resize((W, H), Image.Resampling.LANCZOS))

    art = dragon(src).rotate(90, expand=True)  # lies along the top, head to the left
    s = min(900 / art.width, 610 / art.height)
    art = art.resize((round(art.width * s), round(art.height * s)), Image.Resampling.LANCZOS)
    one = Image.new('RGBA', (W, H)); one.alpha_composite(art, ((W - art.width) // 2, 70))
    for layer in (one, one.rotate(180)):
        a = layer.getchannel('A')
        for colour, grow, blur, strength in (((255, 196, 100), 15, 16, .8), ((10, 10, 26), 7, 1, 1)):
            m = a.filter(ImageFilter.MaxFilter(grow)).filter(ImageFilter.GaussianBlur(blur)).point(lambda v: int(v * strength))
            glow = Image.new('RGBA', (W, H), colour + (0,)); glow.putalpha(m); card.alpha_composite(glow)
        card.alpha_composite(layer)

    edge = Image.new('L', (W, H)); ImageDraw.Draw(edge).rounded_rectangle((36, 36, W - 37, H - 37), radius=48, fill=255)
    card = Image.composite(card, Image.new('RGBA', (W, H), (13, 18, 44, 255)), edge)
    d = ImageDraw.Draw(card)
    d.rounded_rectangle((36, 36, W - 37, H - 37), radius=48, outline=(226, 190, 116), width=8)
    d.rounded_rectangle((54, 54, W - 55, H - 55), radius=34, outline=(226, 190, 116), width=2)
    card.convert('RGB').resize((500, 750), Image.Resampling.LANCZOS).save(OUT, 'WEBP', quality=92)


if __name__ == '__main__':
    main(pathlib.Path(sys.argv[1]))

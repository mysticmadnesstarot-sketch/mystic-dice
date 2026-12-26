#!/usr/bin/env python3
"""Reversible Sascha Schneider back: the great wing from Triumph of Darkness (card ss-02),
mirrored into two pairs around a burst of light, on the painting's ochre. No figures."""
import math, pathlib, random
import cv2
import numpy as np
from PIL import Image

DECK = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks/sascha-schneider'
W, H = 500, 800


# traced round the wing on the painting turned upright, shown at 1200 x 750
TRACE = [(0, 52), (70, 40), (160, 34), (260, 42), (350, 66), (440, 102), (530, 140), (600, 158), (660, 172),
         (650, 300), (590, 400), (520, 432), (430, 446), (360, 436), (300, 408), (255, 372), (222, 332),
         (208, 296), (150, 290), (112, 278), (75, 290), (50, 270), (0, 272)]


def wing():
    art = np.array(Image.open(DECK / 'cards/ss-02.webp').convert('RGB').transpose(Image.Transpose.ROTATE_270))
    mask = np.zeros(art.shape[:2], np.uint8)
    cv2.fillPoly(mask, [np.array([(x * 2 / 3, y * 2 / 3) for x, y in TRACE], np.int32)], 1, cv2.LINE_AA)
    art, mask = art[18:304, 0:356], mask[18:304, 0:356]
    alpha = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), .9)
    fade = np.clip((352 - np.arange(art.shape[1])) / 70, 0, 1)  # the root melts into the light
    # the painting's edge cut the tip flat: end it in rounded feathers instead
    yy, xx = np.mgrid[0:art.shape[0], 0:art.shape[1]].astype(np.float32)
    lobe = np.sin(np.pi * np.mod((yy + .12 * xx) / 27, 1)) ** .45
    end = 46 - 34 * lobe + np.abs(yy - 70) * .28
    alpha *= np.clip((xx - end) / 1.5 + .5, 0, 1)
    return art.astype(np.float32) * .82, alpha * fade[None, :].astype(np.float32)


def main():
    rng = np.random.default_rng(3)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.hypot(xx - (W - 1) / 2, yy - (H - 1) / 2)
    angle = np.arctan2(yy - (H - 1) / 2, xx - (W - 1) / 2)
    ochre, light = np.array([176, 128, 66], np.float32), np.array([250, 232, 178], np.float32)
    glow = np.exp(-(r / 190) ** 2)[..., None]
    card = ochre + (light - ochre) * glow
    rays = (np.maximum(0, np.cos(angle * 36)) ** 6 * np.clip((r - 40) / 60, 0, 1) * np.exp(-(r / 330) ** 2))[..., None]
    card += (light - card) * rays * .7
    mottle = cv2.resize(rng.uniform(-1, 1, (26, 17)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
    grain = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), .8)
    texture = mottle * 11 + grain * 9
    card += ((texture + texture[::-1, ::-1]) / 2)[..., None]

    art, alpha = wing()
    scale, lift, root = 300 / art.shape[1], 30, (318, 140)
    pair, cover = np.zeros((H, W, 3), np.float32), np.zeros((H, W), np.float32)
    move = cv2.getRotationMatrix2D(root, -lift, scale)  # tip swings up and out from the root
    move[:, 2] += np.array([(W - 1) / 2 - 14, (H - 1) / 2 - 92]) - root
    a = cv2.warpAffine(art, move, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    m = cv2.warpAffine(alpha, move, (W, H), flags=cv2.INTER_LINEAR)
    for p, c in ((a, m), (a[:, ::-1], m[:, ::-1])):
        keep = c > cover
        pair[keep], cover[keep] = p[keep], c[keep]
    for p, c in ((pair, cover), (pair[::-1, ::-1], cover[::-1, ::-1])):
        card += (p - card) * np.clip(c, 0, 1)[..., None]

    card = np.clip(card, 0, 255).astype(np.uint8)
    black, cream = (26, 21, 15), (226, 204, 154)
    centre = (W // 2 * 16 - 8, H // 2 * 16 - 8)
    def star(radius, inner, points, turn, colour):
        ring = [(radius if i % 2 == 0 else inner, turn + i * math.pi / points) for i in range(points * 2)]
        shape = np.array([((W - 1) / 2 + d * math.cos(t), (H - 1) / 2 + d * math.sin(t)) for d, t in ring])
        cv2.fillPoly(card, [np.round(shape * 16).astype(np.int32)], colour, cv2.LINE_AA, 4)

    def disc(radius, colour):
        cv2.circle(card, centre, radius * 16, colour, -1, cv2.LINE_AA, 4)

    disc(68, black)
    disc(63, cream)
    disc(57, black)
    star(54, 17, 8, math.pi / 8, (176, 128, 66))
    star(55, 16, 8, 0, cream)
    disc(19, black)
    disc(13, (250, 232, 178))
    edge = np.full_like(card, black)
    edge[18:H - 18, 18:W - 18] = card[18:H - 18, 18:W - 18]
    cv2.rectangle(edge, (11, 11), (W - 12, H - 12), cream, 2, cv2.LINE_AA)
    Image.fromarray(edge).save(DECK / 'back-v3.webp', 'WEBP', quality=93)


if __name__ == '__main__':
    main()

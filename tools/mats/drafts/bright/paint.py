# Shared raster brush for the altar mats. Upright coords: centre 0,0, y down, diamond corners (0,±1448),(±1448,0).
import math, io, base64, pathlib
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
from lib import smooth
S, O = 2896, 1448
rng = np.random.RandomState(11)
img = np.empty((S, S, 3), np.float32)
def rgb(*c): return np.array(c, np.float32)
def ground(col): img[:] = col
def px(P): return np.round((np.asarray(P, float)+O)*16).astype(np.int32)
def mask(P):
    m = np.zeros((S, S), np.uint8); cv2.fillPoly(m, [px(P)], 255, cv2.LINE_AA, 4); return m
def paint(m, col, a=1.0):
    ys, xs = np.nonzero(m)
    if len(ys): img[ys, xs] += (col-img[ys, xs])*(m[ys, xs, None]/255.*a)
def fill(P, col, a=1.0): paint(mask(P), col, a)
def line(P, w, col, a=1.0, taper=(0, 0), closed=False):
    P = np.asarray(P, float)
    if closed: P = np.vstack([P, P[:2]])
    if taper == (0, 0):
        m = np.zeros((S, S), np.uint8); cv2.polylines(m, [px(P)], False, 255, max(1, int(round(w))), cv2.LINE_AA, 4); paint(m, col, a); return
    s = np.linspace(0, 1, len(P)); W = np.ones(len(P))*w/2
    if taper[0]: W *= np.clip(s/taper[0], 0, 1)
    if taper[1]: W *= np.clip((1-s)/taper[1], 0, 1)
    T = np.gradient(P, axis=0); N = np.c_[-T[:, 1], T[:, 0]]/(np.hypot(*T.T)+1e-9)[:, None]
    fill(np.vstack([P+N*W[:, None], (P-N*W[:, None])[::-1]]), col, a)
def circle(x, y, r, n=200, a0=0, a1=2*math.pi):
    a = np.linspace(a0, a1, n); return np.c_[x+r*np.cos(a), y+r*np.sin(a)]
def dot(x, y, r, col, a=1.0): fill(circle(x, y, r, 40), col, a)
def S_(pts, n=14): return smooth(pts, n, True)
def open_(pts, n=16): return smooth(pts, n)
def turn(P, a, c=(0, 0)):
    P = np.asarray(P, float)-c; ca, sa = math.cos(a), math.sin(a)
    return P@np.array([[ca, sa], [-sa, ca]])+c
def finish(name, edge, grain=6, mottle=3):
    g = cv2.GaussianBlur(rng.normal(0, 1, (S, S)).astype(np.float32), (0, 0), 1.1)
    mo = cv2.resize(rng.normal(0, 1, (48, 48)).astype(np.float32), (S, S), interpolation=cv2.INTER_CUBIC)
    a = np.clip(img+(g*grain+mo*mottle)[..., None], 0, 255).astype(np.uint8)
    c = (S-2048)//2
    out = Image.fromarray(a).rotate(45, Image.BICUBIC, fillcolor=edge).crop((c, c, c+2048, c+2048))
    b = io.BytesIO(); out.save(b, 'JPEG', quality=88)
    pathlib.Path('/tmp/br/bright/%s.svg' % name).write_text('<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 2048 2048"><image width="2048" height="2048" href="data:image/jpeg;base64,%s"/></svg>' % base64.b64encode(b.getvalue()).decode())
    Image.fromarray(a).resize((1000, 1000), Image.LANCZOS).save('/tmp/br/bright/%s.png' % name)
    print(name, len(b.getvalue())//1024, 'KB')
def dia(inset):
    d = O-inset*1.41421; return np.array([(0, -d), (d, 0), (0, d), (-d, 0)], float)

"""Original MMTC period-inspired card back, not a scan. Drawn from scratch.
Run with Pillow: python3 tools/decks/game_of_hope_back.py
"""
from pathlib import Path
import math
import random
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[2] / "public/cards/decks/game-of-hope-1799/back-v2.webp"

def render(path=OUT):
    w, h = 510, 700
    red, olive, gold = '#8a4842', '#616e52', '#ad8d58'
    paper = Image.new('RGB', (w, h), '#d8c8a2')
    d = ImageDraw.Draw(paper)
    # Narrow double-rule border, with a warm red block-printed inner field.
    d.rounded_rectangle((12, 12, w-13, h-13), radius=7, outline=olive, width=3)
    d.rounded_rectangle((20, 20, w-21, h-21), radius=4, outline=red, width=2)
    d.rectangle((29, 29, w-30, h-30), fill='#cbb78e', outline=olive, width=3)
    d.rectangle((37, 37, w-38, h-38), outline=gold, width=2)
    # Repeating lozenge-and-flower ornament; symmetrical when the card rotates.
    def diamond(cx, cy, rx, ry, ink, width=2):
        pts=[(cx,cy-ry),(cx+rx,cy),(cx,cy+ry),(cx-rx,cy),(cx,cy-ry)]
        d.line(pts,fill=ink,width=width,joint='curve')
    def petal(cx,cy,angle,length,width,ink):
        a=math.radians(angle)
        def p(t,k):
            return (cx+math.cos(a)*t-math.sin(a)*k,cy+math.sin(a)*t+math.cos(a)*k)
        points=[]
        for i in range(13):
            t=i/12; points.append(p(t*length,math.sin(t*math.pi)*width*(1-.2*t)))
        for i in range(12,-1,-1):
            t=i/12; points.append(p(t*length,-math.sin(t*math.pi)*width*(1-.2*t)))
        d.polygon(points,fill=ink)
        d.line([p(4,0),p(length-3,0)],fill='#cbb78e',width=1)
    for r in range(7):
        for c in range(5):
            x=255+(c-2)*83; y=350+(r-3)*87
            diamond(x,y,40,42,red,2)
            diamond(x,y,35,37,gold,1)
            for a in (0,90,180,270): petal(x,y,a,22,7,olive)
            for a in (45,135,225,315): petal(x,y,a,15,4,red)
            d.ellipse((x-5,y-5,x+5,y+5),fill=gold,outline=red,width=1)
    # Interstitial miniature quatrefoils.
    for r in range(6):
        for c in range(4):
            x=255+(c-1.5)*83; y=350+(r-2.5)*87
            for a in (0,90,180,270): petal(x,y,a,8,3,red)
    # Fine, deterministic paper grain over the newly drawn artwork.
    rng=random.Random(1799)
    px=paper.load()
    for y in range(h):
        for x in range(w):
            noise=rng.choices((-9,-5,-2,0,2,5,9),(1,3,6,12,6,3,1))[0]
            fade=max(0,13-min(x,y,w-1-x,h-1-y))//3
            px[x,y]=tuple(max(0,min(255,k+noise-fade)) for k in px[x,y])
    paper.save(path,'WEBP',quality=93)

if __name__=='__main__':
    render()

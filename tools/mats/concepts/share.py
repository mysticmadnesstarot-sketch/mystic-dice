import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
from recolor import MATS, rgb
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'); pg = b.new_page(viewport={'width': 2048, 'height': 2048})
    for n, (g, s, a, _) in MATS.items():
        pg.set_content('<body style="margin:0">' + open(f'/tmp/br/mats2/{n}.svg').read()); pg.screenshot(path='/tmp/br/m.png')
        im = np.array(Image.open('/tmp/br/m.png').convert('RGB').resize((1024, 1024), Image.BOX), float)
        d = np.stack([((im-rgb(c))**2).sum(2) for c in (g, s, a)])
        print(n, [round(float((d.argmin(0) == i).mean())*100) for i in range(3)])
    b.close()

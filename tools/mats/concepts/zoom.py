import sys
from PIL import Image
from playwright.sync_api import sync_playwright
n=sys.argv[1:]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args=['--no-sandbox']); pg=b.new_page(viewport={'width':2000,'height':2000})
    for f in n:
        open('/tmp/br/mats2/w/z.html','w').write('<body style="margin:0;background:#1b1512"><img src="file:///tmp/br/mats2/%s.svg" style="position:absolute;left:293px;top:293px;width:1414px;transform:rotate(45deg)">'%f)
        pg.goto('file:///tmp/br/mats2/w/z.html'); pg.screenshot(path='/tmp/br/mats2/w/big-%s.png'%f)
    b.close()

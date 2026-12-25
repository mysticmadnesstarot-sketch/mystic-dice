import sys
from PIL import Image,ImageChops
from playwright.sync_api import sync_playwright
import json,os
B='/home/claude/mystic-dice/public/cards/decks/'
ns=[n for n in ['tres-riches-heures','borbonicus','leiden-aratea','dore-bible'] if os.path.exists('/tmp/br/backs2/%s.svg'%n)]
if len(sys.argv)>1: ns=sys.argv[1:]
with sync_playwright() as p:
    br=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args=['--no-sandbox']); pg=br.new_page()
    im=[]
    for n in ns:
        d=json.load(open(B+n+'/manifest.json'))['dimensionsMm']; w=620;h=round(w*d['height']/d['width']); h+=h%2
        pg.set_viewport_size({'width':w,'height':h}); open('z.html','w').write('<body style="margin:0"><img src="file:///tmp/br/backs2/%s.svg" style="display:block;width:%dpx;height:%dpx">'%(n,w,h)); pg.goto('file:///tmp/br/backs2/w/z.html'); pg.screenshot(path=n+'.png')
        a=Image.open(n+'.png').convert('RGB'); df=ImageChops.difference(a,a.rotate(180)).convert('L'); hs=df.histogram(); print(n,'pixels differing >40 after 180:',sum(hs[40:]),'max',df.getextrema()[1]); im.append((n,a))
    br.close()
o=Image.new('RGB',(len(ns)*650+30,2100),(30,22,18))
for i,(n,a) in enumerate(im):
    x=30+i*650; q=Image.open(B+n+'/'+json.load(open(B+n+'/manifest.json'))['back']['image']).convert('RGB'); q=q.resize((620,a.height)); 
    o.paste(q,(x,30)); o.paste(a,(x,980)); s=a.resize((60,round(60*a.height/620)),Image.LANCZOS); 
    for k in range(3): o.paste(s,(x+k*75,1940))
    t=q.resize(s.size,Image.LANCZOS); o.paste(t,(x+330,1940))
o.save('/tmp/br/backs2/sheet.png'); o.resize((o.width*2//3,1400)).save('v.png')

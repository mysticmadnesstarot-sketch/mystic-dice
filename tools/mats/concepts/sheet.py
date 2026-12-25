from playwright.sync_api import sync_playwright
L=[('seance','The Circle (séance)'),('palm','Palm and Eye'),('sun-and-moon','Sun and Moon'),('the-deep','The Deep'),('night-sky','Night Sky'),('night-garden','Night Garden')]
S=960; side=S/1.41421
h='<body style="margin:0;background:#1b1512;width:%dpx;display:flex;flex-wrap:wrap;gap:0">'%(S*3+80)
h+='<style>div.t{font:500 34px Georgia,serif;color:#e9dcc0;text-align:center;margin:6px 0 38px}</style>'
for i,(f,n) in enumerate(L): h+='<div style="width:%dpx;margin-left:%dpx;padding-top:20px"><div style="position:relative;height:%dpx"><img src="file:///tmp/br/mats2/%s.svg" style="position:absolute;left:%fpx;top:%fpx;width:%fpx;transform:rotate(45deg)"></div><div class=t>%s</div></div>'%(S,20,S,f,(S-side)/2,(S-side)/2,side,n)
open('sheet.html','w').write(h)
P=560;ps=P/1.41421;u=ps/24
g='<body style="margin:0;background:#1b1512;display:flex;gap:10px">'
for f,n in L:
    c=''.join('<div style="position:absolute;left:%fpx;top:%fpx;width:%fpx;height:%fpx;background:#efe6d2;border-radius:3px;box-shadow:0 2px 6px #0008"></div>'%(206+i*3.1*u-1.375*u,300-2.375*u,2.75*u,4.75*u) for i in(-1,0,1))
    g+='<div style="position:relative;flex:none;width:412px;height:600px;overflow:hidden;background:#2a1e17"><img src="file:///tmp/br/mats2/%s.svg" style="position:absolute;left:%fpx;top:%fpx;width:%fpx;max-width:none;transform:rotate(45deg)">%s</div>'%(f,206-ps/2,300-ps/2,ps,c)
open('phone.html','w').write(g)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args=['--no-sandbox']); pg=b.new_page(viewport={'width':S*3+80,'height':2140}); pg.goto('file:///tmp/br/mats2/w/sheet.html'); pg.screenshot(path='/tmp/br/mats2/sheet.png')
    pg.set_viewport_size({'width':2522,'height':600}); pg.goto('file:///tmp/br/mats2/w/phone.html'); pg.screenshot(path='/tmp/br/mats2/w/phone.png'); b.close()

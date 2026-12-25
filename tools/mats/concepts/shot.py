import sys,asyncio
from playwright.sync_api import sync_playwright
# usage: shot.py out.png size name.svg...  ; diamonds side by side
def main():
    out=sys.argv[1]; S=int(sys.argv[2]); cards=sys.argv[3]=='1'; fs=sys.argv[4:]
    d=S; side=S/1.41421
    h='<body style="margin:0;background:#1b1512;display:flex;flex-wrap:wrap;width:%dpx">'%(d*min(3,len(fs)))
    for f in fs:
        c=''
        if cards:
            u=side/24
            for i in(-1,0,1):
                w,hh=2.75*u,4.75*u
                c+='<div style="position:absolute;left:%fpx;top:%fpx;width:%fpx;height:%fpx;background:#efe6d2;border-radius:%fpx;box-shadow:0 2px 6px #0008"></div>'%(d/2+i*3.1*u-w/2,d/2-hh/2,w,hh,u*.15)
        h+='<div style="position:relative;width:%dpx;height:%dpx;overflow:hidden"><img src="file://%s" style="position:absolute;left:%fpx;top:%fpx;width:%fpx;height:%fpx;transform:rotate(45deg)">%s</div>'%(d,d,f,(d-side)/2,(d-side)/2,side,side,c)
    open('/tmp/br/mats2/w/s%s.html'%out.split('/')[-1],'w').write(h)
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args=['--no-sandbox'])
        n=len(fs); pg=b.new_page(viewport={'width':d*min(3,n),'height':d*((n+2)//3)})
        pg.goto('file:///tmp/br/mats2/w/s%s.html'%out.split('/')[-1]); pg.screenshot(path=out); b.close()
main()

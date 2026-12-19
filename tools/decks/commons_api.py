import json,sys,urllib.request,urllib.error,urllib.parse,time
UA={'User-Agent':'DivinaryDeckImport/1.0 (hello@mysticmadnesstarot.com)'}
API='https://commons.wikimedia.org/w/api.php'
def q(**p):
    p.update(format='json')
    r=urllib.request.Request(API+'?'+urllib.parse.urlencode(p),headers=UA)
    for i in range(6):
        try: return json.load(urllib.request.urlopen(r,timeout=30))
        except urllib.error.HTTPError as e:
            if e.code!=429: raise
            time.sleep(5*(i+1))
    raise SystemExit('rate limited')
def files(cat):
    out=[];cont={}
    while True:
        d=q(action='query',generator='categorymembers',gcmtitle=cat,gcmtype='file',gcmlimit=50,prop='imageinfo',iiprop='url|extmetadata|size',**cont)
        for p in d.get('query',{}).get('pages',{}).values():
            ii=p['imageinfo'][0];m=ii.get('extmetadata',{})
            out.append(dict(title=p['title'],lic=m.get('LicenseShortName',{}).get('value',''),thumb=ii.get('thumburl'),w=ii['width'],h=ii['height'],page=ii['descriptionurl']))
        if 'continue' in d: cont={'gcmcontinue':d['continue']['gcmcontinue']}
        else: break
    return sorted(out,key=lambda x:x['title'])
def subcats(cat):
    d=q(action='query',list='categorymembers',cmtitle=cat,cmtype='subcat',cmlimit=200)
    return [c['title'] for c in d['query']['categorymembers']]
if __name__=='__main__':
    for c in sys.argv[1:]:
        fs=files(c);lics={}
        for f in fs: lics[f['lic']]=lics.get(f['lic'],0)+1
        print(c,len(fs),lics);[print('  ',f['title'][5:80],f['w'],f['h']) for f in fs[:4]]

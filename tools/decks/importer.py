import json,sys,os,time,io,urllib.request,urllib.parse,urllib.error
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import commons_api as cat
from PIL import Image
UA=cat.UA
MAJ=['fool','magician','high-priestess','empress','emperor','hierophant','lovers','chariot','strength','hermit','wheel-of-fortune','justice','hanged-man','death','temperance','devil','tower','star','moon','sun','judgement','world']
MAJN=['The Fool','The Magician','The High Priestess','The Empress','The Emperor','The Hierophant','The Lovers','The Chariot','Strength','The Hermit','Wheel of Fortune','Justice','The Hanged Man','Death','Temperance','The Devil','The Tower','The Star','The Moon','The Sun','Judgement','The World']
ROM=['0','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX','XXI']
RK=['ace','two','three','four','five','six','seven','eight','nine','ten','page','knight','queen','king']
RKN=['Ace','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Page','Knight','Queen','King']
SL=['A','II','III','IV','V','VI','VII','VIII','IX','X','P','Kn','Q','K']
def major(i,name=None,label=None):
    return dict(id=f'major-{i:02d}-{MAJ[i]}',name=name or MAJN[i],arcana='major',suit=None,suitName=None,rank=i,shortLabel=label if label is not None else ROM[i])
def minor(suit,r,suitName=None,name=None):
    sn=suitName or suit.capitalize()
    return dict(id=f'{suit}-{r:02d}-{RK[r-1]}',name=name or f'{RKN[r-1]} of {sn}',arcana='minor',suit=suit,suitName=sn,rank=r,shortLabel=SL[r-1])
def info(titles,width=500):
    out={}
    for i in range(0,len(titles),40):
        d=cat.q(action='query',titles='|'.join(titles[i:i+40]),prop='imageinfo',iiprop='url|extmetadata',iiurlwidth=width)
        norm={n['to']:n['from'] for n in d['query'].get('normalized',[])}
        for p in d['query']['pages'].values():
            ii=p['imageinfo'][0];m=ii.get('extmetadata',{})
            out[norm.get(p['title'],p['title'])]=dict(thumb=ii['url'],page=ii['descriptionurl'],lic=m.get('LicenseShortName',{}).get('value',''),artist=m.get('Artist',{}).get('value',''))
        time.sleep(1)
    return out
OK=('Public domain','CC0','PD')
def get(url):
    for k in range(14):
        try: return urllib.request.urlopen(urllib.request.Request(url,headers=UA),timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code not in (429,503): raise
            time.sleep(120)
    raise SystemExit('rate limited '+url)
def build(deck_id,meta,entries,back_title,outroot,width=500,rotate=None,crop=None):
    d=os.path.join(outroot,deck_id); os.makedirs(d+'/cards',exist_ok=True)
    titles=[t for _,t in entries]+[back_title]
    inf=info(titles,width); bad=[]
    def save(title,path):
        i=inf[title]
        if not i['lic'].startswith(OK): bad.append((title,i['lic']))
        if os.path.exists(path): return i
        im=Image.open(io.BytesIO(get(i['thumb']))).convert('RGB')
        if crop: im=crop(im)
        if im.width>width: im=im.resize((width,round(im.height*width/im.width)),Image.LANCZOS)
        if rotate and title in rotate: im=im.rotate(rotate[title],expand=True)
        im.save(path,'WEBP',quality=82); time.sleep(8); return i
    cards=[]
    for e,t in entries:
        i=save(t,f"{d}/cards/{e['id']}.webp")
        cards.append(dict(e,image=f"cards/{e['id']}.webp",rights=i['lic'],source=i['page']))
    bi=save(back_title,f'{d}/back.webp')
    man=dict(schemaVersion=1,id=deck_id,**meta,cardCount=len(cards),back=dict(image='back.webp',rights=bi['lic'],source=bi['page']),cards=cards)
    json.dump(man,open(f'{d}/manifest.json','w'),indent=1,ensure_ascii=False)
    print(deck_id,len(cards),'cards; non-PD:',bad)

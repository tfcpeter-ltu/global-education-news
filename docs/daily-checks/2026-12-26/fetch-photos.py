import pathlib,json,urllib.request,urllib.parse,concurrent.futures
D=pathlib.Path('docs/daily-checks/2026-12-26');O=pathlib.Path('public/images/daily/2026-12-26');O.mkdir(parents=True,exist_ok=True)
files={'us':'University of Michigan Law School Quad.JPG','jp':'Hiroshima University Higashi Hiroshima Campus 01.jpg','ch':'Zürich Switzerland-University-of-Zurich-Main-Building-01.jpg','amir':'University of Bordeaux Peixotto Campus.png','clmce':'University of Glasgow, Main Building Tower.jpg','emai':"Universitat Pompeu Fabra pati descobert de l'edifici Jaume I (Campus de la Ciutadella) (28627331146).jpg",'study-abroad':'University of Bologna - library.jpg','taiwan-universities':'National Sun Yat-sen University campus 20260210.jpg'}
def get(u):return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'GlobalEducationNews editorial photo licensing verification'}),timeout=45).read()
def job(kv):
 k,f=kv;u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','format':'json','titles':'File:'+f,'prop':'imageinfo','iiprop':'url|extmetadata','iiurlwidth':1600});d=json.loads(get(u));p=next(iter(d['query']['pages'].values()))
 if 'imageinfo' not in p:return k,{'error':'missing exact file','title':f}
 i=p['imageinfo'][0];suffix='.png' if f.endswith('.png') else '.jpg';(O/(k+suffix)).write_bytes(get(i.get('thumburl',i['url'])));p['localSuffix']=suffix;return k,p
out=dict(concurrent.futures.ThreadPoolExecutor(max_workers=4).map(job,files.items()));(D/'new-photo-metadata.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf-8')
for k,p in out.items():print(k,p['title'],p.get('error') or p['imageinfo'][0]['extmetadata']['LicenseShortName']['value'])

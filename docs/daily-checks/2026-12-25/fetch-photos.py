import pathlib,json,urllib.request,urllib.parse,concurrent.futures
D=pathlib.Path('docs/daily-checks/2026-12-25');O=pathlib.Path('public/images/daily/2026-12-25');O.mkdir(parents=True,exist_ok=True)
files={'us':'Baker Memorial Library, Dartmouth College - DSC09061.JPG','uk':'Old Quadrangle, University of Manchester 8550550348.jpg','au':'ANU School of Art.jpg','emle':'UniHHHauptgebaeude.jpg','egei':"26 UNIVERSITA' DI BARI.jpg",'codas':'Aalto University undergraduate centre on a sunny afternoon in February 2025.jpg','peter':'Cornell University - Uris Library 01.jpg','study-abroad':'Aalto University School of Business entrance at Väre.jpg','taiwan-universities':'2017-07-02 National Chengchi University campus.jpg'}
def get(u):
 return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'GlobalEducationNews/1.0 editorial licensing verification'}),timeout=45).read()
def job(kv):
 k,f=kv;u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','format':'json','titles':'File:'+f,'prop':'imageinfo','iiprop':'url|extmetadata','iiurlwidth':1600});d=json.loads(get(u));p=next(iter(d['query']['pages'].values()));i=p['imageinfo'][0];(O/(k+'.jpg')).write_bytes(get(i.get('thumburl',i['url'])));return k,p
out=dict(concurrent.futures.ThreadPoolExecutor(max_workers=4).map(job,files.items()));(D/'new-photo-metadata.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf-8')
for k,p in out.items():print(k,p['title'],p['imageinfo'][0]['extmetadata']['LicenseShortName']['value'])

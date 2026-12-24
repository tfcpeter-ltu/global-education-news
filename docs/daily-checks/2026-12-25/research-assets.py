import pathlib,json,urllib.request,urllib.parse,concurrent.futures
D=pathlib.Path('docs/daily-checks/2026-12-25');D.mkdir(parents=True,exist_ok=True)
queries={'us':'Dartmouth College campus snow','uk':'University Manchester quadrangle','au':'Australian National University campus','emle':'University Hamburg main building','egei':'University Bari Ateneo','codas':'Aalto University Otaniemi main building','peter':'Cornell University Uris Library','study-abroad':'University Helsinki main building','taiwan-universities':'National Chengchi University campus'}
def job(kq):
 k,q=kq;u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','format':'json','generator':'search','gsrsearch':q,'gsrnamespace':6,'gsrlimit':3,'prop':'imageinfo','iiprop':'url|extmetadata','iiurlwidth':1600})
 with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'GlobalEducationNews editorial licensing research'}),timeout=40) as r:d=json.load(r)
 return k,list(d.get('query',{}).get('pages',{}).values())
out=dict(concurrent.futures.ThreadPoolExecutor(max_workers=4).map(job,queries.items()))
(D/'photo-search.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf-8')
for k,v in out.items():print(k,[(p['title'],p['imageinfo'][0]['extmetadata'].get('LicenseShortName',{}).get('value')) for p in v])

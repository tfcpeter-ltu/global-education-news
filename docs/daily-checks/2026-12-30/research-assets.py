import pathlib,urllib.request,urllib.parse,json,concurrent.futures
D=pathlib.Path('docs/daily-checks/2026-12-30')
queries={'us':'MIT Killian Court','uk':'University of Sunderland St Peter campus','kr':'Seoul National University main gate','emildai':'Dublin City University Albert College','radmep':'Jyväskylä university campus','hygieia':'Universidade Lusófona Lisboa','study-abroad':'Aarhus University main building','taiwan-universities':'National Chung Hsing University campus'}
def find(kq):
 k,q=kq;u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','format':'json','generator':'search','gsrsearch':q,'gsrnamespace':6,'gsrlimit':4,'prop':'imageinfo','iiprop':'url|extmetadata','iiurlwidth':1600})
 req=urllib.request.Request(u,headers={'User-Agent':'GlobalEducationNews/1.0 educational-image-research'})
 try:
  with urllib.request.urlopen(req,timeout=45) as r:return k,json.load(r)
 except Exception as e:return k,{'error':str(e)}
results=dict(concurrent.futures.ThreadPoolExecutor(4).map(find,queries.items()))
(D/'photo-candidates.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf8')
for k,v in results.items():print(k,[(p['title'],p.get('imageinfo',[{}])[0].get('extmetadata',{}).get('LicenseShortName',{}).get('value')) for p in v.get('query',{}).get('pages',{}).values()] or v.get('error'))
req=urllib.request.Request('https://www.korea.kr/common/download.do?fileId=198620147&tblKey=GMN',headers={'User-Agent':'Mozilla/5.0'})
try:
 with urllib.request.urlopen(req,timeout=40) as r:(D/'korea-2025-graduates.hwpx').write_bytes(r.read())
 print('Korea official attachment saved')
except Exception as e:print('Korea attachment',str(e))

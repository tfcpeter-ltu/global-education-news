import sys; sys.stdout.reconfigure(encoding='utf8')
import urllib.request,urllib.parse,json,concurrent.futures,pathlib
D=pathlib.Path(__file__).parent
queries={'au':'Sydney quadrangle','se':'Göteborg universitet','kr':'Pukyong','flood':'TU Dresden Beyer Bau','greenano':'Nancy faculté','lascala':'Paris Saclay','study-abroad':'Waikato university','taiwan-universities':'Chung Cheng university'}
def query(k,q):
 u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',format='json',generator='search',gsrsearch=q,gsrnamespace=6,gsrlimit=4,prop='imageinfo',iiprop='url|extmetadata',iiurlwidth=1600))
 with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'GlobalEducationNews/1.0'}),timeout=45) as r:v=json.load(r)
 return k,v.get('query',{}).get('pages',{})
out={}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
 for k,v in pool.map(lambda x:query(*x),queries.items()):
  out[k]=v
  print(k,[(p['title'],p.get('imageinfo',[{}])[0].get('extmetadata',{}).get('LicenseShortName',{}).get('value')) for p in v.values()])
(D/'photo-candidates.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')

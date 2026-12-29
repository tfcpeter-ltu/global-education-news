import pathlib,urllib.request,urllib.parse,json,concurrent.futures,sys
sys.stdout.reconfigure(encoding='utf8');D=pathlib.Path('docs/daily-checks/2026-12-30');O=pathlib.Path('public/images/daily/2026-12-30')
q={'us':'File:MIT Killian Court.jpg','uk':"File:St Peter's Campus, University of Sunderland.jpg",'kr':'File:College of Music, Seoul National University.jpeg','emildai':'File:Albert college front1.JPG','radmep':'File:Jyväskylän yliopiston päärakennus ja Fennicum.jpg','study-abroad':'File:Aarhus Universitet - hovedbygnings bagside.jpg','taiwan-universities':'File:Civil & Environmental Engg Bldg, NCHU, Jan 2025.jpg'}
def get(k,title):
 u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','format':'json','prop':'imageinfo','titles':title,'iiprop':'url|extmetadata','iiurlwidth':1600})
 with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'GlobalEducationNews/1.0 (education reporting)'}),timeout=40) as r:v=json.load(r)
 x=next(iter(v['query']['pages'].values()));z=x['imageinfo'][0]
 with urllib.request.urlopen(urllib.request.Request(z.get('thumburl',z['url']),headers={'User-Agent':'GlobalEducationNews/1.0'}),timeout=50) as r:(O/(k+'.jpg')).write_bytes(r.read())
 print(k,x['title'],z['extmetadata']['LicenseShortName']['value']);return k,x
out={}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as e:
 for f in concurrent.futures.as_completed([e.submit(get,k,v) for k,v in q.items()]):
  try:k,v=f.result();out[k]=v
  except Exception as ex:print(type(ex).__name__,str(ex))
(D/'new-photo-metadata.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')
u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','format':'json','list':'categorymembers','cmtitle':'Category:Captain Miša Mansion','cmtype':'file','cmlimit':15})
with urllib.request.urlopen(u,timeout=30) as r:print('Belgrade candidates',json.load(r))

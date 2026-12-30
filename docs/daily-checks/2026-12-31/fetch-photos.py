import pathlib,json,urllib.request,urllib.parse,concurrent.futures,sys
sys.stdout.reconfigure(encoding='utf8')
D=pathlib.Path(__file__).parent;O=pathlib.Path('public/images/daily/2026-12-31');O.mkdir(parents=True,exist_ok=True)
q={'se':'File:Göteborgs universitet - huvudbyggnaden.jpg','kr':'File:Pukyong Natl Univ by Ficell 001.jpg','flood':'File:Beyer-Bau, Dresden (1).jpg','lascala':'File:Allée des sciences Paris-Saclay.jpg','study-abroad':'File:University of Waikato (9543030514).jpg'}
def api(p):
 u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','format':'json',**p})
 with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'GlobalEducationNews/1.0'}),timeout=45) as r:return json.load(r)
def get(k,title):
 v=api(dict(prop='imageinfo',titles=title,iiprop='url|extmetadata',iiurlwidth=1600));x=next(iter(v['query']['pages'].values()));z=x['imageinfo'][0]
 with urllib.request.urlopen(urllib.request.Request(z.get('thumburl',z['url']),headers={'User-Agent':'GlobalEducationNews/1.0'}),timeout=50) as r:(O/(k+'.jpg')).write_bytes(r.read())
 print(k,x['title'],z['extmetadata']['LicenseShortName']['value']);return k,x
out={}
for k,title in q.items():
 try:
  key,x=get(k,title);out[key]=x
 except Exception as e:print(k,str(e))
(D/'new-photo-metadata.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')
for cat in ['Category:National Chung Cheng University','Category:University of Rome Tor Vergata','Category:Quadrangle of the University of Sydney']:
 print(cat,api(dict(list='categorymembers',cmtitle=cat,cmtype='file',cmlimit=8)).get('query',{}))

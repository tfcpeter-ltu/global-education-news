import pathlib,json,urllib.request,urllib.parse,sys
sys.stdout.reconfigure(encoding='utf8')
D=pathlib.Path(__file__).parent;O=pathlib.Path('public/images/daily/2026-12-31');p=D/'new-photo-metadata.json';out=json.loads(p.read_text(encoding='utf8'))
q={'au':'File:University of Sydney Main Quadrangle.jpg','greenano':'File:Université de Nancy 001.jpg','taiwan-universities':'File:ChungChengUniversity Campus.jpg'}
for k,title in q.items():
 u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',format='json',prop='imageinfo',titles=title,iiprop='url|extmetadata',iiurlwidth=1600))
 with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'GlobalEducationNews/1.0'}),timeout=40) as r:x=next(iter(json.load(r)['query']['pages'].values()))
 z=x['imageinfo'][0]
 with urllib.request.urlopen(urllib.request.Request(z.get('thumburl',z['url']),headers={'User-Agent':'GlobalEducationNews/1.0'}),timeout=40) as r:(O/(k+'.jpg')).write_bytes(r.read())
 out[k]=x;p.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8');print(k,z['extmetadata']['LicenseShortName']['value'])

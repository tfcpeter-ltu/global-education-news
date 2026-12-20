from pathlib import Path
import json,datetime,concurrent.futures,re,sys
from urllib.request import Request,urlopen
from urllib.parse import urlsplit
from lxml import html,etree
R=Path.cwd(); report=json.loads((R/'docs/daily-reports/2026-12-21.json').read_text(encoding='utf-8')); items=[x for x in report['preparedContent'] if x['kind']=='news']+report['scholarshipAdditions']+report['archiveRemediation']['articles']+report['peterImports'];urls=sorted({v for x in items for v in [x['url'],x['url'].replace('globalednews.com/','globalednews.com/en/')]})
def get(u):
 with urlopen(Request(u,headers={'User-Agent':'GlobalEdNews-delivery-verification/1.0'}),timeout=45) as f:return f.status,f.headers.get('Content-Type',''),f.read()
def norm(s):return re.sub(r'\s+',' ',s).strip()
def check(u):
 try:
  status,ctype,b=get(u); d=html.fromstring(b); can=d.xpath('//link[@rel="canonical"]/@href');assert status==200 and can==[u],(status,can)
  local=html.parse(str(R/'dist'/urlsplit(u).path.lstrip('/')/'index.html')); text=norm(d.text_content()); ps=[norm(x.text_content()) for x in local.xpath('//p') if len(norm(x.text_content()))>=90];missing=[p[:80] for p in ps if p not in text];assert not missing,missing
  og=d.xpath('//meta[@property="og:image"]/@content');assert og; st,ct,_=get(og[0]);assert st==200 and ct.startswith('image/'),(st,ct)
  schema=d.xpath('//script[@type="application/ld+json"]/text()');assert schema; [json.loads(s) for s in schema]
  return {'url':u,'status':'PASS','http':status,'title':norm(' '.join(d.xpath('//h1//text()'))),'matchedLongParagraphs':len(ps),'canonical':can[0],'ogImage':og[0],'imageHttp':st,'schema':'PASS'}
 except Exception as e:return {'url':u,'status':'FAIL','error':str(e)}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex: pages=list(ex.map(check,urls))
feeds=[]
for name in ['sitemap-0.xml','english-sitemap.xml','news-sitemap.xml','weekly-feed.xml']:
 try:
  st,ct,b=get('https://globalednews.com/'+name);root=etree.fromstring(b); raw=b.decode('utf-8'); expected=urls if name=='sitemap-0.xml' else [u for u in urls if '/en/' in u] if name=='english-sitemap.xml' else [x['url'] for x in report['scholarshipAdditions']+[x for x in report['preparedContent'] if x['kind']=='news']] if name=='weekly-feed.xml' else [x['url'] for x in [x for x in report['preparedContent'] if x['kind']=='news']];missing=[u for u in expected if u not in raw];assert not missing,missing;feeds.append({'url':name,'status':'PASS','http':st,'expected':len(expected)})
 except Exception as e:feeds.append({'url':name,'status':'FAIL','error':str(e)})
out={'verifiedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'commit':sys.argv[1] if len(sys.argv)>1 else None,'pages':pages,'feeds':feeds};out['status']='PASS' if all(x['status']=='PASS' for x in pages+feeds) else 'FAIL';(R/'docs/daily-checks/2026-12-21/live-acceptance.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(json.dumps(out,ensure_ascii=False));sys.exit(0 if out['status']=='PASS' else 1)

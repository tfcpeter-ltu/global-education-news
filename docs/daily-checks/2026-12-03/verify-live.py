import pathlib,json,datetime,urllib.request,re,concurrent.futures
from lxml import html,etree
root=pathlib.Path.cwd();check=root/'docs/daily-checks/2026-12-03';r=json.loads((root/'docs/daily-reports/2026-12-03.json').read_text(encoding='utf8'))
slugs=[x['slug'] for x in r['newsPrepared']]
paths=['news/'+s+'/' for s in slugs]+['scholarships/items/'+x['slug']+'/' for x in r['scholarshipAdditions']]+['news/'+x['slug']+'/' for x in r['archiveRemediation']['articles']]
paths += ['peter/'+x['slug']+'/' for x in r['peterImports']]
urls=['https://globalednews.com/'+pfx+p for p in paths for pfx in ['', 'en/']]
def fetch(url):
 with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'GlobalEdNews-public-verification/1.0'}),timeout=45) as f:return f.status,f.read()
def maintext(doc):
 nodes=doc.xpath('//main'); node=nodes[0] if nodes else doc
 for e in node.xpath('.//script|.//style|.//noscript'):e.getparent().remove(e)
 return re.sub(r'\s+',' ',node.text_content()).strip()
def inspect(url):
 status,data=fetch(url);d=html.fromstring(data);path=url.replace('https://globalednews.com/','');local=html.fromstring((root/'dist'/path/'index.html').read_bytes())
 canonical=d.xpath('//link[@rel="canonical"]/@href');og=d.xpath('//meta[@property="og:image"]/@content');h1=d.xpath('//h1');schema=d.xpath('//script[@type="application/ld+json"]/text()')
 text=maintext(d);match=text==maintext(local);cjk=bool(re.search(r'[\u4e00-\u9fff]',text)) if '/en/' in url else False
 result=dict(url=url,status=status,canonical=canonical,h1=len(h1),ogImage=og,schemaCount=len(schema),mainTextMatchesBuilt=match,englishContainsCJK=cjk)
 assert status==200 and canonical==[url] and len(h1)==1 and og and schema and match and not cjk,result
 return result
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:pages=list(pool.map(inspect,urls))
images=sorted({im for p in pages for im in p['ogImage']});image_results=[]
for u in images:
 status,b=fetch(u);assert status==200 and len(b)>500;image_results.append(dict(url=u,status=status,bytes=len(b)))
feeds={}
for p in ['weekly-feed.xml','news-sitemap.xml','sitemap-index.xml','sitemap-0.xml','images/daily/2026-12-03/credits.html']:
 status,b=fetch('https://globalednews.com/'+p);feeds[p]=dict(status=status,bytes=len(b));
 if p=='weekly-feed.xml':
  feeds[p]['newEntriesPresent']=all(s in b.decode('utf8') for s in slugs+[x['slug'] for x in r['scholarshipAdditions']]);assert feeds[p]['newEntriesPresent']
 if p=='news-sitemap.xml':assert all(s in b.decode('utf8') for s in slugs)
 if p=='sitemap-0.xml':assert all(u in b.decode('utf8') for u in urls)
deployment=json.loads((check/'deployment.json').read_text(encoding='utf-8-sig'))
assert deployment['status']=='success'
out=dict(checkedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),commit=deployment['commit'],pages=pages,images=image_results,feeds=feeds,status='PASS')
(check/'live-http-seo.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8');print('PASS',len(pages),'ZH/EN pages match local; canonical/H1/schema/OG/sitemap/RSS/credits valid')

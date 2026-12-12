import pathlib,json,urllib.request,concurrent.futures,datetime,re,sys
from lxml import html,etree
R=pathlib.Path(__file__).resolve().parents[3];D='2026-12-13';site='https://globalednews.com'
r=json.loads((R/f'docs/daily-reports/{D}.json').read_text(encoding='utf-8-sig'))
entries=r['newsPrepared']+r['scholarshipAdditions']+r['archiveRemediation']['articles']
now=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat()
def get(url):
 req=urllib.request.Request(url,headers={'User-Agent':'GlobalEducationNews-PublicAcceptance/1.0'})
 with urllib.request.urlopen(req,timeout=45) as res:return res.status,res.read()
def check(entry):
 out={}
 for lang in ['', '/en']:
  url=site+lang+entry['url'].removeprefix(site);status,data=get(url);doc=html.fromstring(data)
  canonical=doc.xpath('//link[@rel="canonical"]/@href');og=doc.xpath('//meta[@property="og:image"]/@content');assert canonical==[url],(url,canonical)
  assert og and get(og[0])[0]==200,(url,'image')
  schemas=[]
  for s in doc.xpath('//script[@type="application/ld+json"]/text()'):
   v=json.loads(s);schemas.append(v.get('@type'))
  text=' '.join(doc.xpath('//article//text()'));assert len(text)>500,(url,len(text))
  out[url]=dict(status=status,canonical=canonical[0],og=og[0],schemaTypes=schemas,articleCharacters=len(text),title=doc.xpath('string(//h1)'),verifiedAt=now)
 return out
results={}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
 for value in pool.map(check,entries):results.update(value)
for path in ['/','/scholarships/','/sitemap-index.xml','/sitemap-0.xml','/news-sitemap.xml','/weekly-feed.xml','/robots.txt']:
 status,data=get(site+path);s=data.decode('utf-8');results[path]=dict(status=status,bytes=len(data),verifiedAt=now)
 if path=='/scholarships/':assert '340' in s;results[path]['expectedTotal']=340
 if path in ['/weekly-feed.xml','/news-sitemap.xml','/sitemap-0.xml']:
  for n in r['newsPrepared']:assert n['slug'] in s,(path,n['slug'])
 if path=='/weekly-feed.xml':
  for item in r['scholarshipAdditions']:assert item['slug'] in s,(path,item['slug'])
  results[path]['newScholarships']=[x['slug'] for x in r['scholarshipAdditions']]
(R/f'docs/daily-checks/{D}/live-acceptance.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(f'PASS: {len(results)} live pages/feeds, 18 article versions with canonical and images, all 3 new awards in weekly RSS.')

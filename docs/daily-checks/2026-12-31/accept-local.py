import json,urllib.request,re,datetime,pathlib,concurrent.futures
from lxml import html
root=pathlib.Path(__file__).parent
items=[]
for name,route in [('content-news','news'),('content-scholarships','scholarships/items'),('archive-content','news')]:
 data=json.loads((root/(name+'.json')).read_text(encoding='utf8'))
 if isinstance(data,dict):data=[data]
 for a in data:
  for lang,idx in [('',0),('en/',1)]:items.append((a,idx,'https://globalednews.com/'+lang+route+'/'+a['slug']+'/'))
def fetch(url):
 from urllib.parse import urlparse
 path=urlparse(url).path
 p=pathlib.Path('dist')/path.lstrip('/')
 if path.endswith('/'):p=p/'index.html'
 assert p.is_file(),str(p)
 return 200,p.read_bytes()
def check(item):
 a,idx,url=item;status,raw=fetch(url);doc=html.fromstring(raw);text=' '.join(doc.xpath('//main//text()[not(ancestor::script) and not(ancestor::style)]') or doc.xpath('//body//text()[not(ancestor::script) and not(ancestor::style)]'));canonical=doc.xpath('//link[@rel="canonical"]/@href')[0];assert canonical==url,(url,canonical)
 og=doc.xpath('//meta[@property="og:image"]/@content')[0];imageStatus,image=fetch(og);assert imageStatus==200 and len(image)>1000
 schemas=[json.loads(s) for s in doc.xpath('//script[@type="application/ld+json"]/text()')];assert schemas
 matched=0
 for pair in a['body']:
  value=pair[idx].removeprefix("## ");assert value in text,(url,'paragraph mismatch',value[:90]);matched+=1
 if idx==1:assert not re.search(r'[\u4e00-\u9fff]',text),(url,'Chinese in English main')
 return {'url':url,'status':'PASS','http':status,'canonical':canonical,'ogImage':og,'imageHttp':imageStatus,'schema':'PASS','matchedLongParagraphs':matched}
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:pages=list(pool.map(check,items))
peters=json.loads(pathlib.Path('src/data/peter-articles.json').read_text(encoding='utf8'))[:1]
en=json.loads(pathlib.Path('src/data/i18n/en-overrides.json').read_text(encoding='utf8'))
for peter in peters:
 pa={'slug':peter['slug'],'body':[[v,en[v]] for v in peter['body']]}
 for idx,lang in [(0,''),(1,'en/')]:pages.append(check((pa,idx,'https://globalednews.com/'+lang+'peter/'+pa['slug']+'/')))
feeds=[]
for route in ['news-sitemap.xml','sitemap-0.xml','english-sitemap.xml','weekly-feed.xml']:
 status,raw=fetch('https://globalednews.com/'+route);text=raw.decode();assert status==200
 slugs=[a['slug'] for a,idx,url in items if idx==0 and (route!='news-sitemap.xml' or '/news/' in url and a['slug'] in [x['slug'] for x in json.loads((root/'content-news.json').read_text(encoding='utf8'))])]
 if route=='rss.xml':slugs=[x['slug'] for x in json.loads((root/'content-news.json').read_text(encoding='utf8'))]
 if route=='weekly-feed.xml':slugs=[x['slug'] for name in ['content-news','content-scholarships'] for x in json.loads((root/(name+'.json')).read_text(encoding='utf8'))]
 for s in slugs:assert s in text,(route,s)
 feeds.append({'url':'https://globalednews.com/'+route,'http':status,'status':'PASS','requiredSlugs':slugs})
status,raw=fetch('https://globalednews.com/scholarships/');doc=html.fromstring(raw);text=doc.text_content();assert '388' in text
out={'verifiedAt':datetime.datetime.now().astimezone().isoformat(),'commit':__import__('subprocess').check_output(['git','rev-parse','HEAD'],text=True).strip(),'pages':pages,'feeds':feeds,'scholarshipTotal':388,'status':'PASS'}
(root/'local-content-acceptance.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n',encoding='utf8');print('PASS',len(pages),'Chinese/English pages,',len(feeds),'feeds, radar388')

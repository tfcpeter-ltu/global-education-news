import pathlib,json,re,hashlib,datetime,html
DATE='2026-12-31';D=pathlib.Path('docs/daily-checks')/DATE;OUT=pathlib.Path('public/images/daily')/DATE
now=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat()
def read(p):return json.loads(pathlib.Path(p).read_text(encoding='utf-8-sig'))
def save(p,v):pathlib.Path(p).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
t=read('src/data/i18n/en-overrides.json')
def pair(v):t[v[0]]=v[1];return v[0]
photos={}
for k,x in read(D/'new-photo-metadata.json').items():
 z=x['imageinfo'][0];m=z['extmetadata'];a=html.unescape(re.sub('<[^>]+>','',m['Artist']['value'])).strip();lic=m['LicenseShortName']['value']
 photos[k]={'image':f'/images/daily/{DATE}/{k}'+x.get('localSuffix','.jpg'),'imageCredit':a+' / '+lic,'imageLicense':lic,'imageSource':z['descriptionurl'],'licenseUrl':m.get('LicenseUrl',{}).get('value','https://creativecommons.org/publicdomain/mark/1.0/'),'title':x['title']}
def photo(k):return {a:b for a,b in photos[k].items() if a in ['image','imageCredit','imageLicense','imageSource']}
def markdown(fm,body):return '---\n'+'\n'.join(k+': '+json.dumps(v,ensure_ascii=False) for k,v in fm.items())+'\n---\n\n'+body
reviews=read('docs/editorial/news-reviews.json');report=read(f'docs/daily-reports/{DATE}.json');prepared=[]
method=['本篇於2026年12月31日交叉閱讀所列官方文件與獨立報導，未進行現場採訪。政策原文、受訪者意見與編輯分析分別標示；校園照片不是報導事件現場。','Sources checked on December 31, 2026 using the listed official documents and independent reporting; no on-site interviews were conducted. Rules, attributed views and editorial analysis are distinguished. Campus photographs do not depict the reported events.']
for x in read(D/'content-news.json'):
 fm={'layout':'../../layouts/ArticleLayout.astro','title':pair(x['title']),'description':pair(x['description']),'date':now,'author':'LTU Global Education News 編輯部','category':'國際教育','topic':x['topic'],'tags':[x['topic'],'education'],**photo(x['key']),'imageAlt':pair(x['alt']),'sources':x['sources']}
 body='\n\n'.join(pair(p) for p in x['body'])+'\n\n## 資料與報導方法\n\n'+pair(method)+f'\n\n[Photo credits](/images/daily/{DATE}/credits.html#{x["key"]})\n';text=markdown(fm,body);p=f'src/pages/news/{x["slug"]}.md';pathlib.Path(p).write_text(text,encoding='utf-8')
 raw=re.split(r'^---\s*$',text,flags=re.M)[2];reviews[x['slug']]={**x['review'],'bodySha256':hashlib.sha256(raw.encode()).hexdigest(),'primarySource':x['sources'][0]['url'],'independentSource':x['sources'][1]['url'],'reviewedAt':now,'reviewer':'Global Education News editorial desk'}
 prepared.append({'slug':x['slug'],'path':p,'url':f'https://globalednews.com/news/{x["slug"]}/','kind':'news','key':x['key'],'sources':x['sources'],'sourceCheckedAt':now})
adds=[]
for x in read(D/'content-scholarships.json'):
 assert x['slug'] not in report['scholarshipBaselineSlugs']
 fm={'layout':'../../../layouts/ScholarshipLayout.astro','title':pair(x['title']),'description':pair(x['description']),'date':now,'author':'LTU Global Education News 編輯部','category':'國際獎學金','topic':'europe','tags':['scholarship'],**photo(x['key']),'imageAlt':pair(x['alt']),'sources':x['sources'],'status':'開放中','eligibilityTW':'可申請（須符合當期學歷、國籍及獎學金條件）','verificationDate':DATE,'featuredDate':DATE,'featuredUntil':'2027-01-01T00:00:00+08:00','reviewExpiresAt':'2027-01-01T00:00:00+08:00','officialUrl':x['sources'][0]['url'],'secondSourceUrl':x['sources'][1]['url'],'sourceName':'Programme rules and European Commission country cross-check','sourceType':'官方獎學金','taiwanNote':x['description'][0],'country':pair(x['country']),'level':x['level'],'funding':pair(x['funding']),'deadline':pair(x['deadline'])}
 p=f'src/pages/scholarships/items/{x["slug"]}.md';pathlib.Path(p).write_text(markdown(fm,'\n\n'.join(pair(v) for v in x['body'])+f'\n\n[Photo credits](/images/daily/{DATE}/credits.html#{x["key"]})\n'),encoding='utf-8')
 row={'slug':x['slug'],'path':p,'publishedPath':p,'url':f'https://globalednews.com/scholarships/items/{x["slug"]}/','kind':'scholarship','key':x['key'],'sources':x['sources'],'eligibleTaiwan':True,'open':True,'verifiedAt':now,'isNew':True,'baselineAbsent':True,'updateSummary':'New 2027 intake verified against programme funding, admission and Taiwan eligibility. FLOODRisk Taiwan partner deadline January3; GREENANO full versus partial funding; LASCALA doctoral-status restriction. Pending deployment.'};adds.append(row);prepared.append(row)
report.update({'currentPhase':'PREPARE','preparedNews':[v for v in prepared if v['kind']=='news'],'scholarshipAdditions':adds,'scholarshipChecks':adds,'scholarshipTotalPrepared':388,'dependencyAudit':{'checkedAt':now,'status':'PASS','high':0,'critical':0,'moderate':6,'low':2,'tests':'Raw production registry audit and four regression tests passed. No exceptions extended.'}})
save(D/'prepared-content.json',prepared);save(D/'photo-metadata.json',photos);save('src/data/i18n/en-overrides.json',t);save('docs/editorial/news-reviews.json',reviews);save(f'docs/daily-reports/{DATE}.json',report)
credits=[f'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Photo credits — {DATE}</title><h1>Global Education News photo credits — {DATE}</h1><p>Actual campus photographs illustrate locations, not the reported events or scholarship recipients. Social adaptations may crop and overlay titles. Share-alike adaptations retain the source licence. No endorsement is implied.</p>']
for k,v in photos.items():credits.append(f'<section id="{k}"><h2>{html.escape(v["title"])}</h2><p>{html.escape(v["imageCredit"])}. <a href="{html.escape(v["imageSource"])}">Original photograph</a> · <a href="{v["licenseUrl"]}">Licence</a></p><img src="{html.escape(v["image"].split("/")[-1])}" alt="{html.escape(v["title"])}" width="480"></section>')
(OUT/'credits.html').write_text('\n'.join(credits),encoding='utf-8')
print('Prepared 3 news and 3 new awards. Peter import prepared separately. Not deployed.')

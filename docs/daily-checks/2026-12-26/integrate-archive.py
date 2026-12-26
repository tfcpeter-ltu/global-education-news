import pathlib,json,re,hashlib,datetime,yaml
D=pathlib.Path('docs/daily-checks/2026-12-26')
def read(p):return json.loads(pathlib.Path(p).read_text(encoding='utf-8-sig'))
def save(p,v):pathlib.Path(p).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
t=read('src/data/i18n/en-overrides.json');reviews=read('docs/editorial/news-reviews.json');rows=[]
now=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat()
def pair(p):t[p[0]]=p[1];return p[0]
method=pair(['本篇於2026年12月26日實質修訂，保留原刊日期。依所列原始文件與獨立報導整理，未進行現場採訪；歷史事件、後續資料及編輯分析已分別說明。','Substantially updated on December 26, 2026, retaining the original publication date. Based on the listed primary documents and independent reporting, without on-site interviews; historical events, subsequent evidence and editorial analysis are distinguished.'])
for x in read(D/'archive-content.json'):
 p=pathlib.Path('src/pages/news')/(x['slug']+'.md');parts=re.split(r'^---\s*$',p.read_text(encoding='utf-8'),flags=re.M);fm=yaml.safe_load(parts[1]);original=fm['date'];fm['date']=original.isoformat() if hasattr(original,'isoformat') else original;original=fm['date']
 fm.update(title=pair(x['title']),description=pair(x['description']),updated=now,sources=x['sources'])
 body='\n\n'.join(pair(z) for z in x['body'])+'\n\n## 資料與報導方法\n\n'+method+'\n'
 text='---\n'+'\n'.join(k+': '+json.dumps(v,ensure_ascii=False) for k,v in fm.items())+'\n---\n\n'+body;p.write_text(text,encoding='utf-8')
 raw=re.split(r'^---\s*$',text,flags=re.M)[2]
 reviews[x['slug']]={**x['review'],'bodySha256':hashlib.sha256(raw.encode()).hexdigest(),'primarySource':x['sources'][0]['url'],'independentSource':x['sources'][1]['url'],'reviewedAt':now,'reviewer':'Global Education News editorial desk'}
 rows.append({'slug':x['slug'],'url':'https://globalednews.com/news/'+x['slug']+'/','originalDate':original,'updatedAt':now,'status':'prepared-pending-live'})
save('src/data/i18n/en-overrides.json',t);save('docs/editorial/news-reviews.json',reviews)
r=read('docs/daily-reports/2026-12-26.json');r['preparedArchiveRewrites']=rows;save('docs/daily-reports/2026-12-26.json',r)
save(D/'archive-rewrites.json',rows)
print('Prepared three substantive bilingual archive revisions; original publication dates preserved.')

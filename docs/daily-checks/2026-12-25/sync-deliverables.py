import pathlib,json,subprocess,shutil,hashlib,datetime
R=pathlib.Path.cwd();F=pathlib.Path(r'C:\Users\User\OneDrive\文件\ChatGPT\環球教育新聞網站\work\daily-20261014');B=F.parents[1]/'deliverables'/'2026-12-25';B.mkdir(parents=True,exist_ok=True)
def load(p):return json.loads(p.read_text(encoding='utf-8-sig'))
def save(p,v):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
changed=subprocess.check_output(['git','diff','--name-only','c3c039d9d9a2823652e6e0cf1837e7e604e3a5f1'],text=True).splitlines()
new=[str(p.relative_to(R)).replace('\\','/') for d in ['docs/daily-checks/2026-12-25','docs/social-posts/2026-12-25','public/images/daily/2026-12-25'] for p in (R/d).rglob('*') if p.is_file()]
new+=['docs/daily-reports/2026-12-25.json']
for group in ['news','scholarships']:
 for x in load(R/'docs/daily-checks/2026-12-25'/('content-'+group+'.json')):new.append('src/pages/'+('news/' if group=='news' else 'scholarships/items/')+x['slug']+'.md')
paths=sorted(set(changed+new));manifest=[]
for s in paths:
 p=R/s;dst=F/s;deliver=B/'files'/s;deliver.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,deliver)
 if s in ['src/components/Footer.astro','public/scholarship-royal.css','docs/editorial/archive-remediation-queue.json','docs/social-posts/study-abroad-history.json','docs/social-posts/taiwan-universities-history.json']:
  before=B/'before-sync'/s
  if dst.exists() and not before.exists():before.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(dst,before)
 if s in ['src/data/i18n/en-overrides.json','docs/editorial/news-reviews.json','src/data/peter-articles.json']:
  before=B/'before-sync'/s
  if dst.exists() and not before.exists():before.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(dst,before)
  baseline=json.loads(subprocess.check_output(['git','show','c3c039d9d9a2823652e6e0cf1837e7e604e3a5f1:'+s]));current=load(p);formal=load(dst)
  if isinstance(current,list):
   base={v['slug']:v for v in baseline};updates={v['slug']:v for v in current if base.get(v['slug'])!=v};formal=[v for v in formal if v['slug'] not in updates];formal=list(updates.values())+formal
  else:
   updates={k:v for k,v in current.items() if baseline.get(k)!=v};formal.update(updates)
  save(dst,formal)
 elif s=='src/pages/index.astro':
  before=B/'before-sync'/s
  if dst.exists() and not before.exists():before.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(dst,before)
  text=dst.read_text(encoding='utf8')
  if '20261225: [5, 6, 2]' not in text:text=text.replace('const reviewedSelections = {','const reviewedSelections = { 20261225: [5, 6, 2],',1)
  dst.write_text(text,encoding='utf8')
 elif s=='docs/editorial/archive-remediation-queue.json':
  baseline=json.loads(subprocess.check_output(['git','show','c3c039d:'+s]));current=load(p);formal=load(dst)
  remaining={x['path'] for x in current['items']};removed={x['path'] for x in baseline['items']} - remaining
  formal['items']=[x for x in formal['items'] if x['path'] not in removed];formal['remaining']=len(formal['items']);formal['reviewedAt']=current['reviewedAt'];formal['reconciliation']=current['reconciliation'];save(dst,formal)
 elif s in ['docs/social-posts/study-abroad-history.json','docs/social-posts/taiwan-universities-history.json']:
  current=load(p);formal=load(dst);ck=next(k for k,v in current.items() if isinstance(v,list));fk=next(k for k,v in formal.items() if isinstance(v,list));updates=[x for x in current[ck] if x.get('date')=='2026-12-25'];formal[fk]=[x for x in formal[fk] if x.get('date')!='2026-12-25']+updates;save(dst,formal)
 else:
  before=B/'before-sync'/s
  if dst.exists() and not before.exists():before.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(dst,before)
  dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,dst)
 h=hashlib.sha256(p.read_bytes()).hexdigest();assert h==hashlib.sha256(deliver.read_bytes()).hexdigest();manifest.append({'path':s,'bytes':p.stat().st_size,'sha256':h})
save(B/'manifest.json',{'date':'2026-12-25','savedAt':datetime.datetime.now().astimezone().isoformat(),'files':manifest,'formalMerge':'Only task-specific JSON keys/entries merged; unrelated existing formal edits preserved. Clean runtime copies retained in this delivery bundle.','cloudSync':'UNVERIFIED'})
print('Saved and hash-verified',len(manifest),'task artifacts; unrelated OneDrive edits preserved. Cloud sync not verified.')

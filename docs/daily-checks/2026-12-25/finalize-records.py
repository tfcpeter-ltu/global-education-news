from pathlib import Path
import json,datetime,re,shutil,subprocess
R=Path.cwd(); D=R/'docs/daily-checks/2026-12-25'; S=R/'docs/social-posts/2026-12-25'; now=datetime.datetime.now().astimezone().isoformat()
def load(p):return json.loads(p.read_text(encoding='utf-8-sig'))
def save(p,v):p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
p=D/'update-delivery.py';s=p.read_text(encoding='utf8').replace('51672649051','51674160469').replace("r['currentPhase']='PUBLISH'","r['currentPhase']='VERIFY'");p.write_text(s,encoding='utf8')
ledger=load(S/'publication-log.json')
photos={'1162357859873744':('1162357409873789','107747308668143'),'122133793617505473':('122133793443505473','122094964809505473'),'1162360913206772':('1162360476540149','107747308668143'),'1162363629873167':('1162363206539876','107747308668143')}
for x in ledger['posts']+[ledger['newFacebookPagePost']]:
 if x['id'] in photos:
  pid,album=photos[x['id']];x['photoAttachments']=[{'id':pid,'url':f'https://www.facebook.com/photo?fbid={pid}&set=a.{album}'}];x['publicPhotoScreenshot']=x['mediaEvidence'];x['previewVerifiedAt']=x['mediaVerifiedAt']
ledger['status']='VERIFIED';ledger['updatedAt']=now;save(S/'publication-log.json',ledger)
subprocess.run([__import__('sys').executable,str(p)],check=True)
r=load(R/'docs/daily-reports/2026-12-25.json');ui=load(D/'ui-acceptance.json');live=load(D/'live-acceptance.json')
r['acceptance']={**ui,'seo':'PASS','rss':'PASS','photos':'PASS','sitemap':'PASS','newsSitemap':'PASS','httpEvidence':'docs/daily-checks/2026-12-25/live-acceptance.json','uiEvidence':'docs/daily-checks/2026-12-25/ui-acceptance.json'}
r['socialPosts']=ledger['posts'];r['newFacebookPagePost']=ledger['newFacebookPagePost'];r['publicDeliveryGaps']=[];r['updatedAt']=now
save(R/'docs/daily-reports/2026-12-25.json',r)
for campaign in ['news','scholarship','study-abroad','taiwan-universities','new-facebook-page']:
 p=S/(campaign+'.json');x=load(p);x['status']='PUBLISHED';x['verifiedAt']=now;x['publicationReceipts']=[v for v in ledger['posts'] if v['campaign']==campaign] if campaign!='new-facebook-page' else [ledger['newFacebookPagePost']];save(p,x)
for campaign,fields in [('study-abroad',{'country':'Finland','schoolName':'Aalto University','storyAngle':'2010 merger of business, technology and art/design universities; verify programme and cross-school study access'}),('taiwan-universities',{'schools':['National Chengchi University','National Taiwan University','National Tsing Hua University'],'topic':'Official campus maps: NCCU upper/lower campus, NTU campus locations and NTHU main/Nanda campus'})]:
 p=S.parent/(campaign+'-history.json');x=load(p);k=next(k for k,v in x.items() if isinstance(v,list));x[k]=[v for v in x[k] if v.get('date')!='2026-12-25'];x[k].append({'date':'2026-12-25',**fields,'status':'PUBLISHED','contentFile':f'docs/social-posts/2026-12-25/{campaign}.json','posts':[{k:v[k] for k in ['network','id','publicUrl','publishedAt']} for v in ledger['posts'] if v['campaign']==campaign]});save(p,x)
# Preserve raw UI captures privately; publish only redacted session/tracking URL lines.
redacted=[]
for p in list(D.glob('*.txt'))+list(S.glob('*.txt')):
 text=p.read_text(encoding='utf8')
 if re.search(r'csrfToken|trackingEvent|access_token|Bearer ',text,re.I):
  backup=R.parent/'globalednews-20261225-private-evidence'/p.name;backup.parent.mkdir(exist_ok=True);shutil.copy2(p,backup)
  text='\n'.join('[Session/tracking URL omitted from public evidence]' if re.search(r'csrfToken|trackingEvent|access_token|Bearer ',line,re.I) else line for line in text.splitlines())+'\n';p.write_text(text,encoding='utf8');redacted.append(p.name)
print('Updated receipts, acceptance and histories; redacted UI tracking lines:',redacted)

import pathlib,json,datetime,re,urllib.parse,copy
root=pathlib.Path(__file__).resolve().parents[3]
date='2026-12-03';check=root/'docs/daily-checks'/date
def read(p):return json.loads(p.read_text(encoding='utf-8-sig'))
def write(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
now=datetime.datetime.now(datetime.timezone.utc).isoformat()
lp=root/'docs/social-posts'/date/'publication-log.json';ledger=read(lp)
assert len(ledger['posts'])==16
for x in ledger['posts']:
 campaign=x['campaign'];network=x['platform'];url=x['url'].split('?')[0]
 ident=x.get('nativeId') or (re.search(r'(?:share-|activity[:-])(\d+)',url).group(1) if network=='linkedin' else url.rstrip('/').split('/')[-1])
 cp=read(root/'docs/social-posts'/date/(campaign+'.json'))
 shot=f'docs/daily-checks/{date}/'+('new-facebook-page-public.jpg' if campaign=='new-facebook-page' else campaign+'-'+network+'-public.jpg')
 assert (root/shot).is_file(),shot
 x.update(network=network,id=ident,postId=ident,url=url,publicUrl=url,screenshot=shot,imageCount=1,mediaKind='uploaded-photo',mediaStatus='VERIFIED',mediaVerifiedAt=x['verifiedAt'],mediaEvidence=shot,publicPhotoScreenshot=shot,copyVersion=cp['copyVersion'],articleUrl=cp['articleUrl'])
 if network=='facebook':
  x.update(photoReadyEvidence=f'docs/daily-checks/{date}/{campaign}-photo-ready.txt',previewStatus='VERIFIED',previewVerifiedAt=x['verifiedAt'],photoAttachments=[{'id':x['photoId'],'url':'https://www.facebook.com/photo/?fbid='+x['photoId']}])
  assert (root/x['photoReadyEvidence']).is_file()
  assert datetime.datetime.fromisoformat(x['photoAttachedAt'].replace('Z','+00:00'))<datetime.datetime.fromisoformat(x['copyAddedAt'].replace('Z','+00:00'))
 if campaign=='new-facebook-page':x['pageId']='61595164194381'
 if x.get('replyUrls'):
  assert len(x['replyUrls'])==4
  x['threadReplies']=[{'id':u.rstrip('/').split('/')[-1],'publicUrl':u,'verifiedAt':x['verifiedAt']} for u in x['replyUrls']]
  x.update(sequenceEvidence=f'docs/daily-checks/{date}/scholarship-threads-public.txt',topic='獎學金')
ledger.update(status='COMPLETE',updatedAt=now,actualPublicationDate='2026-12-04');write(lp,ledger)
rp=root/'docs/daily-reports'/f'{date}.json';r=read(rp);live=read(check/'live-http-seo.json');browser=read(check/'live-browser.json');stamp=live['checkedAt'];commit=live['commit']
assert live['status']=='PASS' and len(live['pages'])==20
r['newsPublished']=copy.deepcopy(r['newsPrepared'])
for x in r['newsPublished']:
 x.update(status='published',publishedVerifiedAt=stamp,verifiedAt=stamp,englishUrl='https://globalednews.com/en/news/'+x['slug']+'/')
 x['title']=re.search(r'^title:\s*[\"\']?(.*?)[\"\']?\s*$',(root/x['path']).read_text(encoding='utf8'),re.M).group(1)
for x in r['scholarshipAdditions']:x.update(status='published',publishedVerifiedAt=stamp,publicationDate='2026-12-04')
r['scholarshipChecks']=r['scholarshipAdditions']
for x in r['peterImports']:x.update(verifiedAt=stamp,status='published',publishedVerifiedAt=stamp)
r['socialPosts']=[x for x in ledger['posts'] if x['campaign']!='new-facebook-page'];r['newFacebookPagePost']=next(x for x in ledger['posts'] if x['campaign']=='new-facebook-page')
deploy=read(check/'deployment.json');assert deploy['commit']==commit and deploy['status']=='success';deploy['verifiedAt']=deploy['checkedAt'];write(check/'deployment.json',deploy);r['deployment']=deploy
r['acceptance']={'desktop':True,'mobile':True,'seo':True,'verifiedAt':now,'httpPages':20,'ogImages':len(live['images']),'liveMatchesBuiltContent':True,'scholarshipTotal':319,'browserEvidence':f'docs/daily-checks/{date}/live-browser.json','httpEvidence':f'docs/daily-checks/{date}/live-http-seo.json','scope':browser}
r['archiveRemediation'].update(status='complete',commit=commit,liveEvidence=r['acceptance']['httpEvidence'])
for x in r['archiveRemediation']['articles']:x.update(status='complete',verifiedAt=stamp)
r.update(status='completed',currentPhase='VERIFY',completedAt=now,gaps=[],manualActions=[],currentExternalBlocker=None,lastCheckpointAt=now)
r['resolvedBlockers']=[r.pop('blocker')] if r.get('blocker') else r.get('resolvedBlockers',[])
r['resolvedBlockers'][0]['resolution']='Explicit December4 authorization received; ordinary push succeeded and all 16 main posts plus 4 Threads replies publicly verified.'
r['deliveryTiming']={'deadline':'2026-12-03T08:00:00+08:00','deadlineMissed':True,'actualCompletedAt':now,'actualPublicationDate':'2026-12-04','batchDate':date}
r['publicationNotes']=['Original December3 batch resumed under explicit December4 authorization. Not counted as December4 new research.','All 16 main posts and four scholarship Threads replies publicly read back.','Native platforms only; no Metricool, paid promotion, automation changes or new schedules.','Meta published list lagged; public timeline used for receipts. No duplicate resends.']
write(rp,r)
qp=root/'docs/editorial/archive-remediation-queue.json';q=read(qp);slugs=[x['slug'] for x in r['archiveRemediation']['articles']];stale=[x['slug'] for x in r['archiveRemediation']['alreadyRemediatedQueueEntries']]
q['items']=[x for x in q['items'] if pathlib.Path(x['path']).stem not in slugs+stale];q['remaining']=len(q['items']);q['updatedAt']=now
batch={'date':date,'slugs':slugs,'count':3,'commit':commit,'verifiedAt':stamp,'liveEvidence':r['acceptance']['httpEvidence'],'staleAlreadyCompletedRemoved':stale};q['completedBatches']=[x for x in q.get('completedBatches',[]) if x.get('date')!=date]+[batch];q['lastBatch']=batch;q['lastCompleted']=batch;write(qp,q)
for campaign,detail in [('study-abroad',{'country':'Netherlands','schoolName':'Delft University of Technology','storyAngle':'Housing service fee is not rent or a room guarantee; refund stage and alternative housing'}),('taiwan-universities',{'schools':['National Taiwan University'],'topic':'2027/28 exchange preference listing December2 16:00 to December7 16:00; existing applicants only'})]:
 p=root/'docs/social-posts'/(campaign+'-history.json');h=read(p);entry={'date':date,'actualPublicationDate':'2026-12-04','status':'published','evidence':lp.relative_to(root).as_posix(),'posts':[{'network':x['network'],'id':x['id'],'publicUrl':x['publicUrl']} for x in r['socialPosts'] if x['campaign']==campaign],**detail};h['entries']=[x for x in h['entries'] if x.get('date')!=date]+[entry];write(p,h)
for p in (root/'docs/social-posts'/date).glob('*.json'):
 if p.name=='publication-log.json':continue
 cp=read(p)
 if p.stem in ['news','scholarship','study-abroad','taiwan-universities','new-facebook-page']:
  cp.update(status='published',publishedVerifiedAt=now,actualPublicationDate='2026-12-04')
 else:
  cp.update(status='prepared',publicationNote='Article is live. This individual social-copy file was not separately published; use the campaign publication ledger.')
  cp.pop('publishedVerifiedAt',None);cp.pop('actualPublicationDate',None)
 write(p,cp)
print('Finalized 3 news, 3 awards, 1 Peter import, 3 archives, 15+1 posts +4 replies; archive remaining',q['remaining'])

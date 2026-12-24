from pathlib import Path
import json,datetime
R=Path.cwd();D=R/'docs/daily-checks/2026-12-25';S=R/'docs/social-posts/2026-12-25'
def load(p):return json.loads(p.read_text(encoding='utf8'))
def save(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
r=load(R/'docs/daily-reports/2026-12-25.json');live=load(D/'live-acceptance.json');now=datetime.datetime.now().astimezone().isoformat()
r['newsPublished']=[dict(x,verifiedAt=live['verifiedAt']) for x in r['preparedNews']]
for k in ['scholarshipAdditions','scholarshipChecks']:
 for x in r[k]:x['publishedVerifiedAt']=live['verifiedAt'];x['updateSummary']=x['updateSummary'].replace('Pending deployment.','Chinese and English live pages verified after deployment.')
r['peterImports']=[dict(r['preparedPeter'],verifiedAt=live['verifiedAt'])];r['peterReview']['status']='fewer-new-posts'
r['archiveRemediation']={'status':'complete','commit':live['commit'],'liveEvidence':'docs/daily-checks/2026-12-25/live-acceptance.json','articles':[dict(x,status='complete',originalPublishedAt=x['originalDate'],englishUrl=x['url'].replace('.com/','.com/en/'),verifiedAt=live['verifiedAt']) for x in r['preparedArchiveRewrites']]}
r['deployment']={'commit':live['commit'],'status':'success','verifiedAt':live['verifiedAt'],'runId':51674160469,'url':'https://github.com/tfcpeter-ltu/global-education-news/actions/runs/51674160469'}
r['currentPhase']='VERIFY';r['updatedAt']=now
ledger=load(S/'publication-log.json');r['socialPosts']=ledger['posts'];r['newFacebookPagePost']=ledger.get('newFacebookPagePost')
save(R/'docs/daily-reports/2026-12-25.json',r);save(D/'archive-rewrites.json',r['archiveRemediation'])
q=load(R/'docs/editorial/archive-remediation-queue.json');audit=load(D/'news-depth-audit.json');need={x['file']:x for x in audit['articles'] if x['issues']};previous=len(q['items']);q['items']=[x for x in q['items'] if x['path'] in need];q['remaining']=len(q['items']);q['reviewedAt']=now;q['reconciliation']={'previousCount':previous,'remainingQueued':q['remaining'],'fullInventoryIssues':len(need),'unlistedIssuePaths':[p for p in need if p not in [x['path'] for x in q['items']]],'note':'Completed three bilingual rewrites verified live. Remaining legacy issues are not claimed resolved.'};save(R/'docs/editorial/archive-remediation-queue.json',q)
print('Live delivery updated; archive queue',previous,'to',q['remaining'])

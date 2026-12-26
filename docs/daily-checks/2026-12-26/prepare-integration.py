from pathlib import Path
import json
D=Path('docs/daily-checks/2026-12-26')
p=D/'content-news.json';n=json.loads(p.read_text(encoding='utf-8'));j=n[1]
j['sources']=[j['sources'][0],j['sources'][3],j['sources'][2]]
for pair in j['body']:
 if 'CASRAI' in pair[0]:
  pair[:]=['日經12月25日的現場報導把這項合作放在少子化、大學財務與地區人才需求的背景下，並說明七校希望共享申請系統、協助學生尋找研究方向合適的教師。報導引述廣島大學校長對學生研究興趣與教師領域不符的觀察。官方的服務願景與媒體對經營誘因的分析可以並列，但系統規劃仍不能當成學生現在已可使用的功能。','Nikkei’s December 25 reporting places the collaboration in the context of demographic decline, university finances and regional demand for talent. It describes plans to share application infrastructure and help students locate supervisors whose research matches their interests, citing Hiroshima’s president on mismatches between applicants and faculty. The official service goals and the newspaper’s analysis of institutional incentives can be considered together; planned systems are not evidence of services already available to applicants.']
j['review']['independence']='Hiroshima supplies the primary press-conference and programme record. Nikkei was read through its native public article, with its own reporting, presidential comments and financial context. CASRAI is no longer used as the independent source. Unverified numerical targets are omitted.'
n[0]['alt']=['密西根大學法學院庭院；照片呈現美國校園，並非國會表決或球隊事件現場。','University of Michigan Law Quadrangle, illustrating a US campus rather than the congressional vote or a team event.']
p.write_text(json.dumps(n,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
s=Path('docs/daily-checks/2026-12-25/integrate.py').read_text(encoding='utf-8')
s=s.replace('2026-12-25','2026-12-26').replace('2026年12月25日','2026年12月26日').replace('December 25, 2026','December 26, 2026')
s=s.replace("f'/images/daily/{DATE}/{k}.jpg'","f'/images/daily/{DATE}/{k}'+x.get('localSuffix','.jpg')")
s=s[:s.index("x=read(D/'content-peter.json')")]+s[s.index("save(D/'prepared-content.json'"):]
s=s.replace("print('Prepared 3 news,3 new awards,1 Peter import. Not deployed.')", "print('Prepared 3 news and 3 new awards. No new Peter import. Not deployed.')")
s=s.replace("'featuredUntil':'2026-12-26T00:00:00+08:00','reviewExpiresAt':'2026-12-26T00:00:00+08:00'","'featuredUntil':'2026-12-27T00:00:00+08:00','reviewExpiresAt':'2026-12-27T00:00:00+08:00'")
s=s.replace('EMLE live portal resolves CET discrepancy; EGEI specific intake call takes precedence over mixed historical general page.','AMIR live portal resolves the Paris time label and stale form; CLMCE dated deadline takes precedence over footer TBC; EMAI explicitly offers tuition waivers, not EM scholarships.')
insert="""report.update({'currentPhase':'PREPARE','preparedNews':[v for v in prepared if v['kind']=='news'],'scholarshipAdditions':adds,'scholarshipChecks':adds,'scholarshipTotalPrepared':373,'peterImports':[],'peterReview':{'status':'no-new-posts','checkedAt':now,'availableNewCount':0,'sourceUrls':['https://www.facebook.com/profile.php?id=61585164670358'],'note':'Native latest visible posts Dec24 Cornell, Dec23 model bridge, Dec22 Oxford and Dec21 second-choice major already imported. Dec20 older Federer remains held for official CAPTCHA. No new qualifying post today; no duplicate imports.'},'sunmoonReview':{'url':'https://www.sunmoonnews.com.tw/','checkedAt':now,'qualifyingImports':0,'note':'Homepage and recent headlines reviewed; no qualifying independently corroborated new international education item.'},'dependencyAudit':{'checkedAt':now,'status':'PASS','high':0,'critical':0,'moderate':6,'low':2,'tests':'Four dependency-audit regressions passed. Existing gate and raw audit passed. No exception extension or security change.'},'threadsCommunityReplies':{'count':1,'status':'VERIFIED','log':'docs/social-posts/2026-12-26/threads-community-replies.json','urls':['https://www.threads.com/@ltuossdtw/post/DhZCiqFExfM']}})
"""
s=s.replace("save(D/'prepared-content.json'",insert+"save(D/'prepared-content.json'")
s=s.replace('src="{k}.jpg"','src="{html.escape(v[\"image\"].split(\"/\")[-1])}"')
(D/'integrate.py').write_text(s,encoding='utf-8')
a=Path('docs/daily-checks/2026-12-25/integrate-archive.py').read_text(encoding='utf-8').replace('2026-12-25','2026-12-26').replace('2026年12月25日','2026年12月26日').replace('December 25, 2026','December 26, 2026');(D/'integrate-archive.py').write_text(a,encoding='utf-8')

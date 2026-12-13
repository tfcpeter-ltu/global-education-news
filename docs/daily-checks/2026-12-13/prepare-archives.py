import json,re,pathlib,hashlib,datetime
root=pathlib.Path(__file__).resolve().parents[3];d=root/'docs/daily-checks/2026-12-13'
now=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat()
load=lambda p:json.loads(p.read_text(encoding='utf-8-sig'))
def save(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
ov=load(root/'src/data/i18n/en-overrides.json');reviews=load(root/'docs/editorial/news-reviews.json');report=load(root/'docs/daily-reports/2026-12-13.json')
jobs=[('france','france-teacher-exams-2027-registration-transition','報名延至12月2日後已截止；區分兩套甄試、國籍條件及報名與資格審查。','Registration closed after extension to 2 December; distinguish exam routes, nationality conditions and later eligibility checks.',[
 {'label':'French education ministry: 2027 calendar, updated December','url':'https://www.devenirenseignant.gouv.fr/le-calendrier-des-concours-de-recrutement-d-enseignants-du-second-degre-de-la-session-2027-1562'},
 {'label':'SNES-FSU: independent union guidance and concerns','url':'https://www.snes.edu/ma-carriere/concours-entree/concours/concours-inscription/'},
 {'label':'French education ministry: CAPES routes and eligibility','url':'https://www.devenirenseignant.gouv.fr/enseigner-au-college-ou-au-lycee-general-le-capes-1394'}],{
 'newsValue':'舊文仍寫報名中會誤導，重查官方十二月行事曆後更正延長期限並標已截止，保留原發布日期。',
 'background':'補充CAPES公立教師培訓與任用關係，以及2026及2027學士碩士管道並行的過渡制度。',
 'development':'原11月25日期限後延至12月2日，RAEP另有12月3日期限，不能將文件繳交當補報名。',
 'perspectives':'教育部說明制度與程序，SNES-FSU工會要求職缺透明並關切雙軌分配，立場與已知結果分清。',
 'taiwanImpact':'補明CAPES公職國籍條件，僅有台灣國籍與法國學位不能自動符合，其他任教途徑另查。',
 'uncertainty':'註冊數不等於教師到職數，未宣稱改革已解決缺師；報名編號與後續資格審查分開。',
 'independence':'教育部為第一手規則發布者，SNES-FSU是獨立工會提出考生風險及政策倡議，非同一新聞稿轉載。'}),
 ('australia','australia-opening-doors-university-funding-bill-2026','成長管理與按需求資助處理不同問題；十年新增人數是預期，台灣國際申請資格須另查。','Managed growth and needs-based funding address distinct questions. Ten-year expansion is projected; Taiwanese international eligibility requires separate checks.',None,{
 'newsValue':'將舊短訊擴寫成資助分配的完整解釋，避免把本地學生公平改革誤讀為國際生補助公告。',
 'background':'說明政府設定聯邦資助學額總量、ATEC分配，以及需求資助回應弱勢與區域校區條件。',
 'development':'保留10月13日法案通過事件，36億澳元與十年23萬新生為政策預期而非當日成果。',
 'perspectives':'政府擴大公平機會與大學聯盟要求持續投入、自主及既有學額保障並列，標明各自角色。',
 'taiwanImpact':'建議以課程國際申請、本人費率及合格獎助分欄比較，本地學額不能直接變成個人補助資格。',
 'uncertainty':'未以制度通過推定完成學業增加，也未將後來未逐項查核的配置倒填成十月已知事實。',
 'independence':'教育部長是政策第一手，Universities Australia是獨立產業代表提出資金與自主訴求，非政府附屬公告。'}),
 ('liverpool','liverpool-bengaluru-campus-opening-2026','印度校區首屆近300人已開始就讀；課程擴展與跨校區交流仍須看具體文件。','Nearly 300 students began at the India campus; course expansion and mobility still require specific published terms.',[
 {'label':'University of Liverpool: 15 October 2026 campus opening','url':'https://news.liverpool.ac.uk/2026/10/15/university-officially-opens-its-bengaluru-campus/'},
 {'label':'Business Standard: independent interview with Tim Jones, 15 October','url':'https://www.business-standard.com/education/news/university-of-liverpool-targets-10-000-students-at-bengaluru-campus-by-2036-126101501463_1.html'}],{
 'newsValue':'補足已開校與規劃擴展之間的差異，以近300首屆學生及十年目標解釋海外分校成熟程度。',
 'background':'交代Whitefield校址、初期學科與研究合作定位，學科清單仍不代替個別學位招生文件。',
 'development':'固定10月15日開幕事件與原10月17日發布時間，心理學和每年增課仍是規劃而非已開設。',
 'perspectives':'校方開幕公告與Business Standard原創校長訪談分工，呈現目前授課與領導階層成長目標。',
 'taiwanImpact':'跨國品牌、授課地、交流與簽證分開確認，合作企業清單不能當每人保證實習的證據。',
 'uncertainty':'無可推算個人錄取率的申請分母，無全部交流費用保證；未把十年一萬目標寫成已完成。',
 'independence':'大學提供正式開校證據，Business Standard有署名記者直接訪問校長並詢問長期課程與規模計畫。'})]
prepared=[]
for key,slug,desc,edesc,sources,rev in jobs:
 p=root/f'src/pages/news/{slug}.md';old=p.read_text(encoding='utf-8');fm=re.split(r'^---\s*$',old,flags=re.M)[1].strip()
 original=re.search(r'^date:\s*"?([^"\n]+)',fm,re.M).group(1)
 zh,en=(x.strip() for x in (d/f'archive-{key}.md').read_text(encoding='utf-8').split('---EN---'))
 zb=re.split(r'\n\s*\n',zh);eb=re.split(r'\n\s*\n',en);assert len(zb)==len(eb)
 for a,b in zip(zb,eb):ov[re.sub(r'^#+\s*','',a)]=re.sub(r'^#+\s*','',b)
 title=zb[0][2:];ov[desc]=edesc
 fm=re.sub(r'^title:.*$', 'title: '+json.dumps(title,ensure_ascii=False),fm,flags=re.M)
 fm=re.sub(r'^description:.*$', 'description: '+json.dumps(desc,ensure_ascii=False),fm,flags=re.M)
 fm+='\nupdated: '+json.dumps(now)
 if sources is None:sources=json.loads(re.search(r'^sources: (.+)$',fm,re.M).group(1))
 else:fm=re.sub(r'^sources:[\s\S]*?(?=\nupdated:)', 'sources: '+json.dumps(sources,ensure_ascii=False),fm,flags=re.M)
 credit=re.search(r'\[Photo attribution[^\n]+',old).group(0)
 p.write_text('---\n'+fm+'\n---\n\n'+'\n\n'.join(zb[1:])+'\n\n'+credit+'\n',encoding='utf-8')
 raw=re.split(r'^---\s*$',p.read_text(encoding='utf-8'),flags=re.M)[2]
 reviews[slug]={**rev,'primarySource':sources[0]['url'],'independentSource':sources[1]['url'],'reviewedAt':now,'bodySha256':hashlib.sha256(raw.encode()).hexdigest()}
 prepared.append({'slug':slug,'url':f'https://globalednews.com/news/{slug}/','englishUrl':f'https://globalednews.com/en/news/{slug}/','originalPublishedAt':original,'updatedAt':now,'status':'prepared'})
report['archiveRemediation']={'status':'prepared','articles':prepared,'remainingBefore':107,'remainingAfterLiveVerification':104,'deferred':[{'slug':'canada-uganda-immunequity-research-2026','reason':'CBC native site safety blocked, no workaround attempted'},{'slug':'memorial-international-enrolment-measures-2026','reason':'Independent CBC source unavailable; retained for later authorized review'}]}
report['sourceRestrictions']=[{'at':now,'url':'https://www.cbc.ca/news/canada/london/western-university-research-to-develop-hiv-cure-receives-24m-in-federal-funds-9.7393176','action':'Native browser navigate and observe CBC source','reason':'Browser site-safety policy blocked authority to observe www.cbc.ca; no user prompt or auto-review attempted. No workaround or alternate surface attempted after block.','scope':'CBC source read for archive remediation only','alternative':'Used French teacher exams, Australian funding and Liverpool campus archive sources'}]
save(root/'src/data/i18n/en-overrides.json',ov);save(root/'docs/editorial/news-reviews.json',reviews);save(root/'docs/daily-reports/2026-12-13.json',report)
print('Three bilingual archive rewrites prepared; queue retained until live acceptance')

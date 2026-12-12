import json,re,hashlib,pathlib,datetime
ROOT=pathlib.Path(__file__).resolve().parents[3]
D=ROOT/'docs/daily-checks/2026-12-13'
now=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat()
def read(p): return p.read_text(encoding='utf-8-sig')
def save(p,v): p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
ovpath=ROOT/'src/data/i18n/en-overrides.json'; ov=json.loads(read(ovpath))
reviewpath=ROOT/'docs/editorial/news-reviews.json'; reviews=json.loads(read(reviewpath))
reportpath=ROOT/'docs/daily-reports/2026-12-13.json'; report=json.loads(read(reportpath))
def blocks(s): return [x.strip() for x in re.split(r'\n\s*\n',s.strip()) if x.strip()]
def translation(zh,en):
 z=blocks(zh); e=blocks(en)
 assert len(z)==len(e),(len(z),len(e),z[0])
 for a,b in zip(z,e):
  assert a.startswith('#')==b.startswith('#'),(a,b)
  ov[re.sub(r'^#+\s*','',a)]=re.sub(r'^#+\s*','',b)
def front(fm): return '\n'.join(k+': '+json.dumps(v,ensure_ascii=False) for k,v in fm.items())
def source(url,label): return {'label':label,'url':url}
images={
 'lakehead':['Ryan Hodnett','CC BY-SA 4.0','https://commons.wikimedia.org/wiki/File:Lakehead_University_Campus.jpg','加拿大湖首大學桑德貝校園','Lakehead University campus in Thunder Bay, Canada'],
 'tsukuba':['D.328','CC BY-SA 3.0','https://commons.wikimedia.org/wiki/File:University_of_Tsukuba_1.jpg','日本筑波大學中央圖書館','Central Library at the University of Tsukuba, Japan'],
 'bonn':['Thomas Wolf (Der Wolf im Wald)','CC BY-SA 3.0','https://commons.wikimedia.org/wiki/File:Universit%C3%A4t_Bonn.jpg','德國波昂大學主建築南側，作為留學環境背景','South facade of the University of Bonn main building, illustrating the study destination'],
 'm3ep':['Per Meistrup','CC BY-SA 4.0','https://commons.wikimedia.org/wiki/File:Copenhagen_University_Main_Entrance_DSC09700.jpg','哥本哈根大學主建築入口','University of Copenhagen main building entrance'],
 'globe':['Ángel Serrano Sánchez de León','CC BY-SA 3.0','https://commons.wikimedia.org/wiki/File:URJC_Mostoles_AularioI.jpg','胡安卡洛斯國王大學莫斯托萊斯校園','Rey Juan Carlos University, Móstoles campus'],
 'imesc':['Radomianin','CC BY-SA 4.0','https://commons.wikimedia.org/wiki/File:Warsaw_University_of_Technology,_main_building.jpg','華沙理工大學主建築','Warsaw University of Technology main building']}
def imagefm(key):
 a,l,s,z,e=images[key];ov[z]=e
 return {'image':f'/images/daily/2026-12-13/{key}.jpg','imageCredit':a+' / '+l,'imageLicense':l,'imageSource':s,'imageAlt':z}
def news(slug,zh,en,desc,edesc,topic,key,sources,review):
 title=blocks(zh)[0][2:]; translation(zh,en); ov[desc]=edesc
 body='\n\n'+ '\n\n'.join(blocks(zh)[1:])+'\n\n'+f'[Photo credits and adaptation license](/images/daily/2026-12-13/credits.html#{key})'+'\n'
 fm={'layout':'../../layouts/ArticleLayout.astro','title':title,'description':desc,'date':now,'author':'LTU Global Education News 編輯部','category':'國際教育新聞','topic':topic,'tags':[topic,'higher-education'],**imagefm(key),'sources':sources}
 (ROOT/f'src/pages/news/{slug}.md').write_text('---\n'+front(fm)+'\n---'+body,encoding='utf-8')
 reviews[slug]={**review,'primarySource':sources[0]['url'],'independentSource':sources[1]['url'],'reviewedAt':now,'bodySha256':hashlib.sha256(body.encode()).hexdigest()}
 return {'slug':slug,'title':title,'url':f'https://globalednews.com/news/{slug}/','publishedPath':f'src/pages/news/{slug}.md','sources':sources,'preparedAt':now}

lake=read(D/'news-lakehead-draft.md'); z,e=lake.split('\n# Lakehead closes',1); z=z.split('\nSources:')[0]; z=re.sub(r'\nStatus:.*\n','\n',z)
e='# Lakehead closes'+e
ez=blocks(e); body=ez[1:-1]; headings=['## Closure affects preparation, while conditional offers remain','## Check alternatives against the intended degree','## Language infrastructure and international talent policy']
e='\n\n'.join([ez[0],body[0],headings[0],*body[1:3],headings[1],*body[3:5],headings[2],*body[5:],'## Sources and reporting method',ez[-1]])
newslist=[]
newslist.append(news('lakehead-english-centre-closes-2027-pathways',z,e,'先讀語言再入學的路徑改變；條件式錄取與雅思考場仍保留，新英語支援不等同入學資格。','The preparatory route changes, while conditional offers and IELTS testing remain. Planned support is not an admission pathway.','canada','lakehead',[
 source('https://www.lakeheadu.ca/international/english-language-centre','Lakehead University: closure notice and admission alternatives'),
 source('https://thepienews.com/lakehead-university-english-language-centre-set-to-close/','The PIE News: university and Languages Canada interviews, 10 December')],{
 'newsValue':'年底關閉語言中心影響2027入學規劃，清楚說明條件式錄取保留而銜接課程停止的實際差異。',
 'background':'以英語要求、測驗服務與學位錄取分工解釋原有路徑，避免把語言中心當成所有國際招生。',
 'development':'列明2026年12月31日關閉與2027年1月不再採納舊課程，另標新支援細節待2027年初公布。',
 'perspectives':'交代校方需求改變理由與Languages Canada對北安大略語言基礎減少的疑慮，均歸屬媒體採訪。',
 'taiwanImpact':'台灣家庭須核對科系門檻、替代途徑與繳件時程；免費在學支援不可抵銷入學前成本。',
 'uncertainty':'未公開個別在讀生安排，不能保證退款、結業期限，也不能將新混合支援視為入學英語資格。',
 'independence':'Lakehead是正式規則來源，The PIE有校方及獨立產業組織訪談，提供非公告轉載的政策觀點。'}))

z=read(D/'news-tsukuba-draft.md').split('\nSources:')[0];z=re.sub(r'\nStatus:.*\n','\n',z)
z=z.replace('完整報導上線前須完成英文對照與來源角色審閱。','本文未進行原創採訪，也未聲稱支援品質已改善。')
e=read(D/'tsukuba-en.md')
newslist.append(news('tsukuba-2027-tuition-residence-waiver-december',z,e,'2027年新入學者須按在留資格核對費率；一般課程最高減免後仍可能每年支付73,000日圓。','New entrants in 2027 must check residence categories; the highest ordinary-course waiver may still leave JPY73,000 annually.','japan','tsukuba',[
 source('https://ac.tsukuba.ac.jp/wp/wp-content/uploads/2026/12/Notification-Regarding-Revised-Tuition-Payments-for-International-Students-Regular-Students.pdf','Tsukuba: regular-student tuition notice dated 4 December'),
 source('https://material.human.sankei.co.jp/news/2026/pdf/jfnews_202601_2.pdf','JAPAN Forward: independent editorial, licensed teaching copy'),
 source('https://ac.tsukuba.ac.jp/news/13686/','Tsukuba admissions: notice posted 10 December'),
 source('https://www.tsukuba.ac.jp/en/admissions/financial-exemption/','Tsukuba: current tuition exemption limits'),
 source('https://www.tsukuba.ac.jp/en/news/20260324175132.html','Tsukuba: earlier English announcement, March 2026')],{
 'newsValue':'十二月繳費細節使明年申請人可計算本人費率，將新入學、校內升學與減免餘額連在一起。',
 'background':'交代這是原政策執行通知而非十二月新漲價，區別一般課程、法科大學院與特定例外。',
 'development':'保留12月4日文件及12月10日發布時間，說明2027年4月起適用與原課程在讀保障。',
 'perspectives':'校方改善支援的理由與JAPAN Forward對收入用途問責的評論並列，明示評論並非成效研究。',
 'taiwanImpact':'台灣護照不等同留學在留資格分類，家庭須按入學當時身分、升學節點與減免上限預算。',
 'uncertainty':'無支援服務改善成效數據，不把校方承諾當結果，也不把此校規則推成全日本統一政策。',
 'independence':'官方通知核對行政細節，校方以外JAPAN Forward提供獨立評論；明示其不是十二月執行細節的獨立採訪。'}))
z,e=read(D/'news-germany-draft.md').split('---EN---')
newslist.append(news('germany-study-visa-2025-missions-taiwan-context',z,e,'官方館處統計與十二月獨立採訪交叉閱讀：處理件數不是國籍、核准率，也不是新的簽證規則。','Read mission-level statistics alongside December interviews: processed cases do not establish nationality, approval rates or new visa rules.','germany','bonn',[
 source('https://www.auswaertiges-amt.de/resource/blob/2756162/ec04907290341d48d55566e631f9d533/statistik-2025-nationale-visa-data.pdf','German Federal Foreign Office: 2025 national visas processed by mission'),
 source('https://thepienews.com/turkiye-overtakes-china-in-german-study-visa-applications/','The PIE News: signed interviews with Turkish and Chinese agents, 9 December'),
 source('https://www.daad.de/en/studying-in-germany/living-in-germany/finances/','DAAD: tuition exceptions, semester contributions and living costs')],{
 'newsValue':'十二月採訪重看2025官方處理資料，加入台北館處1,446件的口徑解釋，協助讀者正確理解排名。',
 'background':'解釋留學欄含準備與申請目的、另列語言及學校就讀，館處地點與護照國籍不是同一分類。',
 'development':'以2025資料、2026年1月發布及12月媒體訪談三個時間層次敘述，核對三國館處加總。',
 'perspectives':'土耳其業者談可負擔性，中國業者談境內合作教育與德語，均屬業者觀察不是因果識別。',
 'taiwanImpact':'連接台北統計、學費例外、同期間預算與課外德語需求，不用他國申請量推算個人機會。',
 'uncertainty':'表格無個別核准率或國籍追蹤；業者非代表性調查，無法證明匯率或政策造成全部變化。',
 'independence':'德國外交部為行政資料第一手，The PIE有具名跨市場獨立採訪，DAAD補足費用框架與例外。'}))

sch=read(D/'scholarship-drafts.md')
eu='https://erasmus-plus.ec.europa.eu/programme-guide/part-b/key-action-2/erasmus-mundus'
eligible='https://erasmus-plus.ec.europa.eu/programme-guide/part-a/eligible-countries'
configs=[
 ('M3EP','m3ep','環境政策與經濟跨國碩士獎學金，先核對大學修課','M3EP environmental economics and policy scholarships: check prior coursework','至少60 ECTS經濟或政治課程；非歐盟申請於2027年1月16日台北06:59截止。','At least 60 ECTS in economics or political science; non-EU applications close at 06:59 Taipei on 16 January 2027.','M3EP European Environmental Economics and Policy','歐洲跨國（丹麥等）','Europe, including Denmark','免學費；每月1,400歐元，最長24個月','Tuition waiver; EUR1,400 monthly for up to 24 months','2027年1月15日23:59 CET（台北1月16日06:59）','15 January 2027, 23:59 CET (16 January, 06:59 Taipei)','https://m3ep.eu/admission-scholarships/',['https://m3ep.eu/faq/','https://m3ep.eu/%E2%8F%B3-applications-open-this-sunday/']),
 ('GLOBE','globe','生態與保育跨國碩士獎學金，第一階段英語須先達標','GLOBE ecology and biodiversity scholarships: meet English requirements at Stage 1','相關學士與B2英語者可申請；2027年1月4日截止，不接受台灣學校授課語言證明替代。','Relevant graduates with B2 English can apply by 4 January 2027; Taiwanese medium-of-instruction letters cannot replace accepted language evidence.','GLOBE Global Change Ecology and Biodiversity Management','歐洲跨國（西班牙等）','Europe, including Spain','24個月參與費及每月1,400歐元','Participation fees for 24 months and EUR1,400 monthly','2027年1月4日（官方未列截止時刻）','4 January 2027 (closing hour not specified)','https://globe-master.eu/apply/',[]),
 ('i-MESC','imesc','儲能材料跨國碩士獎學金，EMJM與產業補助分開看','i-MESC energy-storage scholarships: distinguish EMJM and industrial funding','相關理工學士可申請；暫列2027年1月26日台北19時截止，應屆生留意6月畢業證書期限。','Relevant science and engineering graduates can apply; indicative deadline 26 January 2027, 19:00 Taipei. Final-year students should check the June diploma deadline.','i-MESC Interdisciplinarity in Materials for Energy Storage and Conversion','歐洲跨國（波蘭、法國等）','Europe, including Poland and France','EMJM免參與費及每月1,400歐元；另有不同產業方案','EMJM fee waiver and EUR1,400 monthly; industrial funding is a separate scheme','2027年1月26日12:00巴黎時間（台北19:00，暫定）','26 January 2027, noon Paris (19:00 Taipei; indicative)','https://i-mesc.eu/application/student',['https://i-mesc.eu/application/admission-criteria','https://i-mesc.eu/for-students','https://i-mesc.eu/the-course/fees'])]
adds=[]
for label,key,title,etitle,desc,edesc,aliases,country,ecountry,funding,efunding,deadline,edeadline,official,more in configs:
 section=sch.split('## '+label+' / proposed ')[1].split('\n## ')[0]
 halves=re.split(r'\n### ',section)[1:]; assert len(halves)==2
 z='### '+halves[0].strip(); e='### '+halves[1].split('\nSources read')[0].strip()
 if key=='imesc':
  z=z.replace('學費與參與費應依最終獎助類型及錄取文件確認。','EMJM獲獎者免參與費；產業獎助則須從20,000歐元中支付兩年8,000歐元參與費，不是額外免繳。')
  e=e.replace('Confirm participation fees against the eventual award and admission documents.','EMJM recipients receive a full fee waiver. Industrial recipients must pay the two-year EUR8,000 participation fees from their EUR20,000 grant; those fees are not additionally waived.')
 translation(z,e)
 for a,b in [(title,etitle),(desc,edesc),(country,ecountry),(funding,efunding),(deadline,edeadline)]:ov[a]=b
 sources=[source(official,label+' current application and scholarship terms'),source(eu,'European Commission: independent EMJM funding framework'),source(eligible,'European Commission: eligible countries and territories')]+[source(u,label+' detailed official conditions') for u in more]
 slug=f'2026-12-{key}-masters-2027'; assert slug not in report['scholarshipBaselineSlugs']
 fm={'layout':'../../../layouts/ScholarshipLayout.astro','title':title,'description':desc,'date':now,'author':'LTU Global Education News 編輯部','category':'國際獎學金','topic':'europe','searchAliases':aliases,'tags':['europe','scholarship'],**imagefm(key),'sources':sources,'status':'開放中','eligibilityTW':'可申請（須符合下列條件）','verificationDate':'2026-12-13','featuredDate':'2026-12-13','featuredUntil':'2026-12-14T00:00:00+08:00','officialUrl':official,'secondSourceUrl':eu,'sourceName':'Programme call cross-checked with independent European Commission eligibility framework','sourceType':'官方獎學金','taiwanNote':desc,'country':country,'level':'碩士','funding':funding,'deadline':deadline,'reviewExpiresAt':'2026-12-14T00:00:00+08:00'}
 p=f'src/pages/scholarships/items/{slug}.md'; (ROOT/p).write_text('---\n'+front(fm)+'\n---\n\n'+z+f'\n\n[Photo credits](/images/daily/2026-12-13/credits.html#{key})\n',encoding='utf-8')
 adds.append({'slug':slug,'title':title,'url':f'https://globalednews.com/scholarships/items/{slug}/','publishedPath':p,'isNew':True,'baselineAbsent':True,'eligibleTaiwan':True,'open':True,'verifiedAt':now,'sources':sources,'updateSummary':desc})
report['newsPrepared']=newslist;report['scholarshipAdditions']=adds;report['scholarshipChecks']=adds.copy();report['currentPhase']='PREPARE';report['scholarshipTotalPrepared']=340
save(reportpath,report);save(ovpath,ov);save(reviewpath,reviews)
save(D/'image-licenses.json',{k:{'author':v[0],'license':v[1],'source':v[2],'alt':v[4]} for k,v in images.items()})
credits='<!doctype html><html lang="en"><meta charset="utf-8"><title>Photo credits — 13 December 2026</title><h1>Photo credits</h1><p>Campus photographs illustrate institutions and places, not the reported event. Resized and cropped for publication; social adaptations may add headlines. Adaptations use the source Creative Commons license.</p>'
for k,(a,l,s,z,e) in images.items():
 ver=l.split()[-1]; credits+=f'<section id="{k}"><h2>{e}</h2><p>{a} — <a href="{s}">Original image</a> — <a href="https://creativecommons.org/licenses/by-sa/{ver}/">{l}</a>. Resized/cropped; no endorsement implied.</p></section>'
(ROOT/'public/images/daily/2026-12-13/credits.html').write_text(credits+'</html>',encoding='utf-8')
print('Prepared',len(newslist),'news and',len(adds),'scholarships; publication not yet verified')

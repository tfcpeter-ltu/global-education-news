import json,pathlib,datetime
R=pathlib.Path(__file__).resolve().parents[3]
D='2026-12-13'; now=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat()
def read(p): return json.loads((R/p).read_text(encoding='utf-8'))
def write(p,v):
 p=R/p;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
base='https://globalednews.com'; member='免費加入環球教育新聞會員，每週收到國際教育新聞與新增獎學金摘要、連結。\n'+base+'/newsletter/'
credit=base+'/images/daily/'+D+'/credits.html'
newsurl=base+'/news/lakehead-english-centre-closes-2027-pathways/'
newsbody='加拿大湖首大學英語語言中心將於12月31日關閉，2027年起不再以校內學術英語課程作為入學途徑。已持有條件式錄取通知的學生，仍須依校方要求完成語言條件；IELTS考試服務則繼續。\n\n準備2027年入學，可先核對接受的檢定、英語授課背景證明或認可加拿大合作機構，再安排時間與費用。\n完整變動與官方來源：\n'+newsurl
newscredit='Ryan Hodnett／CC BY-SA 4.0\n'+credit+'#lakehead'
diybody='耶魯多數大一學生住在 Old Campus，二年級再搬進所屬住宿學院；Silliman、Timothy Dwight、Benjamin Franklin及Pauli Murray四個學院，新生就住在學院內。學院歸屬和第一年實際住處，原來可以不同。\n\n老校區的 Connecticut Hall 在1752年完成外部工程，1753年開始部分使用。看懂校園故事後，選校時也可以多查一步：大一住哪裡、餐廳在哪、步行到課堂多久？\n\n從「留學 DIY 導航」查美國學校與官方入口：\n'+base+'/study-abroad/'
campusbody='陽明交大2027/28學年第一梯次出國交換，校內申請至2027年1月5日17:00。公告要求語言成績在校內截止前備妥；不是等到外國學校截止日才處理。\n\n比較台灣大學時，可把「校內甄選日、合作校要求、回國學分認列」列成三欄，分別向國際處與系所確認。\n國內大學選校選系資料庫：\n'+base+'/taiwan-universities/\n\n本項申請限符合陽明交大校內資格的學生，其他學校請查各校公告。'
campuscredit='陳增澤／CC BY-SA 4.0\n'+credit+'#taiwan'
def campaign(key,title,url,heads,body,attrib=''):
 d=dict(date=D,plannedPublishDate=D,copyVersion=D+'-v1',status='prepared',campaign=key,category=key,topic=title,articleTitle=title,articleUrl=url,shortHook=heads['instagram'],CTA='免費加入會員',socialImage=f'public/images/social/{D}/{key}.jpg',imageAlt=title,verifiedAt=now,publishedPosts=[])
 for net in ['facebook','instagram','threads','linkedin']:
  d[net+'Copy']=heads[net]+'\n\n'+body+'\n\n'+member+ ('\n\n'+attrib if attrib else '')
 d['xCopy']=heads['instagram'].split('\n')[0]+' '+url
 return d
news=campaign('news','加拿大英語銜接課程停辦，先核對2027入學條件',newsurl,dict(facebook='準備去加拿大讀大學，語言條件可能需要重排。\n湖首大學年底關閉英語中心，已拿條件式錄取也要確認下一步。',instagram='拿到條件式錄取，英語課卻要停辦？\n加拿大湖首大學2027入學，先查替代語言途徑。',threads='已拿加拿大大學條件式錄取，還要留意什麼？\n湖首大學年底關閉英語中心，2027語言達標途徑有變。',linkedin='協助學生規劃加拿大入學，先更新語言銜接清單。\n湖首大學2027年起不再接受校內AEP作為入學途徑。'),newsbody,newscredit)
news['sources']=['https://www.lakeheadu.ca/international/english-language-centre','https://thepienews.com/lakehead-university-english-language-centre-set-to-close/']
diy=campaign('study-abroad','耶魯新生住哪裡？學院歸屬與實際住處分開查',base+'/study-abroad/',dict(facebook='孩子第一次住海外宿舍，別只看漂亮的建築。\n耶魯的住宿學院，和新生第一年住的地方可能不同。',instagram='耶魯新生一入學，就住進自己的學院嗎？\n多數人先在老校區生活一年，選校也值得查實際住處。',threads='耶魯新生住哪裡？答案不只一種。\n學院歸屬，和第一年睡覺的地方，可以是兩回事。',linkedin='陪學生選海外大學，可以把住宿地點問得更具體。\n耶魯的新生住宿制度，是一個好例子。'),diybody)
diy.update(schoolName='Yale University',country='United States',storyAngle='Old Campus first-year housing and residential college affiliation; Connecticut Hall timeline',sources=['https://housing.yale.edu/undergraduate-housing/residential-colleges','https://guides.library.yale.edu/c.php?g=296074&p=1976324'])
campus=campaign('taiwan-universities','出國交換先過校內甄選，別只記外校截止日',base+'/taiwan-universities/',dict(facebook='',instagram='想在大學出國交換，先查哪個截止日？\n陽明交大第一梯次1月5日截止，語言成績也要提前準備。',threads='交換申請不能只盯著國外大學的截止日。\n校內甄選與語言成績，往往要更早準備。',linkedin='幫學生比較交換機會，先把兩所學校的時程分開。\n陽明交大第一梯次校內甄選至2027年1月5日17時。'),campusbody,campuscredit)
campus['facebookCopy']='';campus['sources']=['https://oia.nycu.edu.tw/oia/en/app/data/view?id=852&module=nycu0006&serno=d139e454-d715-4e91-a522-15efa63edaab']
intro='台灣學生國際獎學金雷達\n想找能減輕學費與生活費的機會，卻常錯過資格和截止日？\n\nGlobal Education News｜環球教育新聞提供免費開放、具公益性質的資訊整理。可依國家、學位、申請狀態查找，對照補助、資格、期限與官方來源。12月13日收錄340筆獎學金資料，包含不同申請狀態，並非全部開放。\n'+base+'/scholarships/'
items=[
('環境政策與經濟學碩士 M3EP','丹麥等歐洲多國／碩士。免學費，每月1,400歐元，最長24個月。需60 ECTS經濟或政治學背景及英語證明；非EU/EEA組至2027年1月16日台北06:59。','2026-12-m3ep-masters-2027'),
('全球變遷生物多樣性碩士 GLOBE','西班牙等歐洲多國／碩士。免參與費，每月1,400歐元，最長24個月。需相關學士及B2英語，普通英語授課證明不能替代檢定；2027年1月4日截止，官網未列時分。','2026-12-globe-masters-2027'),
('儲能材料碩士 i-MESC','波蘭、法國等歐洲多國／碩士。EMJM免學費，每月1,400歐元，最長24個月；產業補助另有條件，不能相加。需相關理工學士及B2英語；暫列2027年1月26日台北19時截止，應屆生留意6月1日證書期限。','2026-12-imesc-masters-2027')]
blocks=[name+'\n'+body+'\n'+base+'/scholarships/items/'+slug+'/' for name,body,slug in items]
latest='最新環球教育新聞\n加拿大湖首大學英語中心年底關閉，2027申請如何確認替代語言途徑？\n'+newsurl
invitation='追蹤環球教育新聞，分享給正在準備的同學與家長。\n'+member
full=intro+'\n\n2026-12-13 最新三個獎學金消息\n'+'\n\n'.join(blocks)+'\n\n'+latest+'\n\n'+invitation
scholar=dict(date=D,plannedPublishDate=D,copyVersion=D+'-v1',status='prepared',campaign='scholarship',category='scholarship',topic='台灣學生國際獎學金雷達｜340筆資料',articleTitle='台灣學生國際獎學金雷達｜340筆資料',articleUrl=base+'/scholarships/',shortHook=intro.split('\n\n')[0],facebookCopy=full,instagramCopy=full,linkedinCopy=full,threadsCopy=intro+'\n\n下方接今日新增項目、教育新聞與免費會員週報。',threadsReplies=[f'{i+2}/5｜2026-12-13 最新獎學金\n'+b for i,b in enumerate(blocks)]+['5/5｜'+latest+'\n\n'+invitation],threadsTopic='獎學金',xCopy='台灣學生國際獎學金雷達 '+base+'/scholarships/',CTA='免費加入會員',socialImage=f'public/images/social/{D}/scholarship.jpg',imageAlt='台灣學生國際獎學金雷達，340筆獎學金資料',verifiedAt=now,publishedPosts=[],totalPrepared=340,requiresLiveCountBeforeImage=True)
for key,d in [('news',news),('study-abroad',diy),('taiwan-universities',campus),('scholarship',scholar)]:
 write(f'docs/social-posts/{D}/{key}.json',d)
 print(key,{n:len(d[n+'Copy']) for n in ['facebook','instagram','threads','linkedin']})
licenses=read(f'docs/daily-checks/{D}/image-licenses.json')
licenses['imesc']['author']='© Radomianin / Wikimedia Commons'
licenses['diy']=dict(author='Scooter12',license='Public domain',source='https://commons.wikimedia.org/wiki/File:Old_Campus,_Yale_University_(4).jpg',alt='Snow on Yale University Old Campus')
licenses['taiwan']=dict(author='陳增澤',license='CC BY-SA 4.0',source='https://commons.wikimedia.org/wiki/File:National_Yang_Ming_Chiao_Tung_University_20210203.jpg',alt='National Yang Ming Chiao Tung University entrance')
write(f'docs/daily-checks/{D}/image-licenses.json',licenses)
import html
creditpage='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Photo credits — 13 December 2026</title><body><h1>Global Education News — photo credits</h1><p>Real campus photographs. Resized for articles; social versions add headlines and crop where needed. Photos illustrate locations, not the reported events. Share-alike adaptations retain their source licences.</p>'
for key,p in licenses.items():
 licurl='https://creativecommons.org/licenses/by-sa/'+('3.0' if '3.0' in p['license'] else '4.0')+'/'
 creditpage+=f'<section id="{key}"><h2>{html.escape(p["alt"])}</h2><p>{html.escape(p["author"])} — {p["license"]}</p><p><a href="{p["source"]}">Original photograph and licence</a>'+(f' · <a href="{licurl}">Licence terms</a>' if 'CC' in p['license'] else '')+'</p></section>'
creditpage+='<p>Bonn author: <a href="https://commons.wikimedia.org/wiki/User:Der_Wolf_im_Wald">Thomas Wolf</a>.</p></body></html>'
(R/f'public/images/daily/{D}/credits.html').write_text(creditpage,encoding='utf-8')
p=R/'src/pages/index.astro';s=p.read_text(encoding='utf-8').replace('const reviewedSelections = { 20261212:', 'const reviewedSelections = { 20261213: [2, 6, 11], 20261212:');p.write_text(s,encoding='utf-8')
r=read(f'docs/daily-reports/{D}.json');r['currentPhase']='BUILD';r['ltuMediaReview']=dict(checkedAt=now,selectedIndices=[2,6,11],sources=['https://www.nownews.com/news/6697174','https://udn.com/news/story/6898/9271435','https://www.yuanfengmedia.tw/detail.php?type=lastest&id=52990'],notes='Historical original reports read; not presented as new announcements. Existing restricted CTEE originals not accessed.')
r['campusLeads']=[dict(school='NTU',url='https://admissions.ntu.edu.tw/zh-hant/news/2027-september-entry-second-round-of-international-student-applications-opens-on-december-1st/',status='Open international second-round application Dec1–Jan28; not ordinary domestic Taiwan admission.',checkedAt=now),dict(school='NYCU',url=campus['sources'][0],status='Outbound exchange open Dec1–Jan5 17:00; language evidence required by internal deadline.',checkedAt=now),dict(school='NCKU',url='https://oia.ncku.edu.tw/p/406-1032-306567,r3419.php?Lang=zh-tw',status='Internal Japan-Taiwan exchange scholarship deadline Oct26 16:00 already closed; excluded from new/open awards.',checkedAt=now)]
r['sunmoonReview']=dict(checkedAt=now,status='no-qualified-new-education-story',notes='Homepage read; latest December 3 health/lifestyle items do not meet education-news selection criteria.')
write(f'docs/daily-reports/{D}.json',r)

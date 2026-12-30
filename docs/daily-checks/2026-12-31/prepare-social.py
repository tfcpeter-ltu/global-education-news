from pathlib import Path
import json,datetime
DATE='2026-12-31';D=Path('docs/daily-checks')/DATE;O=Path('docs/social-posts')/DATE;read=lambda p:json.loads(Path(p).read_text(encoding='utf-8-sig'))
def save(p,v):Path(p).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
n=read(D/'content-news.json');a=read(D/'content-scholarships.json');photos=read(D/'photo-metadata.json');now=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat();member='https://globalednews.com/newsletter/';cta='追蹤環球國際教育新聞網，免費加入會員，每週收到國際教育新聞與新增獎學金摘要、連結：'+member
nu='https://globalednews.com/news/'+n[0]['slug']+'/'
def make(c,title,u,lead,benefit,body,short,key):
 credit=('照片：'+photos[key]['imageCredit']+'；授權 https://globalednews.com/images/daily/'+DATE+'/credits.html#'+key) if 'Public domain' not in photos[key]['imageLicense'] else ''
 full=lead+'\n'+benefit+'\n\n'+body+'\n'+u+'\n\n'+cta+('\n'+credit if credit else '')
 return dict(campaign=c,articleTitle=title,articleUrl=u,shortHook=lead,facebookCopy=full,instagramCopy=full,linkedinCopy=full,threadsCopy=short+'\n'+u+'\n免費會員每週收新聞與新增獎學金：'+member+('\n'+credit if credit else ''),originalPhoto=photos[key]['image'])
news=make('news',n[0]['title'][0],nu,'澳洲畢業後想和家人一起生活？485家屬條件要另外查。','給台灣學生與家長：先把自己的資格、家屬身分與送件日期分開整理。','11月13日起的新申請適用家屬限制與例外。台灣不在指定太平洋／東協國籍名單，但仍須檢查其他適用條件，不能一句話說全部可以或全部不行。\n\n家屬現有與近期簽證、是否須合併送件，都可能影響答案。政府也提醒：ImmiAccount能填入家屬，不代表申請就有效。\n\n我們對照官方法規、說明文件與12月30日專業評論，整理家庭規劃前該確認的問題。','澳洲畢業後要帶家人一起生活？485家屬條件要另查。11/13起新規有不同例外與簽證期間要求；系統能填家屬，不代表申請有效。先整理每位家人的簽證與日期，再核對官方規則。','au')
diy=make('study-abroad','Waikato：從社群爭取建校，到確認實際上課地點','https://globalednews.com/study-abroad/','選紐西蘭大學，先確認你的課程在哪個校區上。','Waikato的校史能認識學校；校區與課程才決定每天怎麼生活。','Waikato在1964年於Hamilton開學，背後是地方社群長期爭取的成果。今天比較學程時，仍要逐一確認是在Hamilton、Tauranga或其他地點授課，不能只看同一個大學名稱就推定地點相同。\n\n把科系、授課校區、住處與日常交通放在同一張比較表，再查當期英文、學歷、費用與截止日。校史與排名都不能代替這些細節。\n\n到留學DIY導航搜尋 University of Waikato，從官方入口繼續確認。','選紐西蘭大學，先確認課程在哪裡上。Waikato於1964年在Hamilton開學；今天選課仍須查實際是Hamilton或Tauranga等地。把科系、校區、住宿與交通一起比較，再核對當期入學條件。','study-abroad')
campus=make('taiwan-universities','中正大學校園與交通：從抵達車站到實際教室','https://globalednews.com/taiwan-universities/','看中正大學，不只看校園照片，也試走每天會用的路。','學生與家長可以先把車站、公車下車點、教室和宿舍連起來。','中正大學官方校園導覽可查教學、行政、宿舍及無障礙等位置；交通頁也區分從嘉義與民雄等方向抵達的方式。嘉義台鐵站與高鐵站是不同地點，不能只輸入「嘉義站」就當作完成通勤規劃。\n\n參觀前先選定要去的系館，再核對當日班次與回程。地圖能辨認位置，步行時間仍要按實際路線與個人需求確認，不用照片推估保證幾分鐘到。\n\n從國內大學專區查校園與官方入口。','參觀中正大學，也把通勤走一遍。先分清嘉義台鐵站與高鐵站，再把下車點、系館、宿舍連成實際路線。官方校園圖可查建築與無障礙設施；班次及步行時間仍須當日確認。','taiwan-universities')
intro='台灣學生國際獎學金雷達\n找獎學金，不想在不同國家的網站來回翻？先把補助、資格和期限放在一起比較。\n\n環球國際教育新聞網提供免費開放、具公益性質的資訊整理，今日收錄388筆獎學金資料。可依國家、學位與申請狀態查找，了解補助、資格、期限及官方來源；收錄總量不代表全部開放。\nhttps://globalednews.com/scholarships/'
au=['https://globalednews.com/scholarships/items/'+x['slug']+'/' for x in a]
items=['1. 防洪與水環境｜FLOODRisk兩年跨國碩士，德／荷／西／斯：完整獎助含學費、保險及每月€1,400，最長24個月。台灣相關理工學士須符合成績、英文與文件要求；台灣適用1/3 23:59 CET截止（台北1/4 06:59），不是較晚的另一輪。\n'+au[0],'2. 永續奈米材料｜GREENANO，法／義／斯兩年碩士：完整獎助含學費、保險與每月€1,400，最長24個月；部分減免無月補助。須相關理工學士與英文，應屆生開學前畢業。1/6 23:59巴黎截止（台北1/7 06:59）。\n'+au[1],'3. 雷射與加速器｜LASCALA兩年跨國碩士：完整獎助約12名，含學費與每月€1,400共24個月。須物理、工程、光學等相關背景；現為博士生或已持博士者不符資格。2/17 23:59巴黎截止（台北2/18 06:59）；首筆補助9月底，先備抵達費用。\n'+au[2]]
nt='最新環球國際教育新聞\n澳洲485家屬新規：畢業生自己的資格與家屬能否加入是不同問題，先核對簽證歷史及送件日期。\n'+nu
full=intro+'\n\n2026-12-31 最新獎學金消息\n'+'\n\n'.join(items)+'\n\n'+nt+'\n\n'+cta
radar=dict(campaign='scholarship',articleTitle='台灣學生國際獎學金雷達｜2026-12-31 FLOODRisk、GREENANO、LASCALA',articleUrl='https://globalednews.com/scholarships/',shortHook=intro.split('\n')[1],facebookCopy=full,instagramCopy=full,linkedinCopy=full,threadsCopy=intro+'\n下方依序接今日三項新獎學金與新聞；追蹤並免費加入會員，每週收到新聞及新增獎學金摘要、連結：'+member,threadReplies=['2026-12-31 最新獎學金消息\n'+items[0],items[1],items[2],nt+'\n\n'+cta],nativeTopic='獎學金',expectedTotal=388,totalStatus='PENDING_LIVE_VERIFICATION',originalPhoto=photos['flood']['image'],sources=[dict(slug=x['slug'],sources=x['sources']) for x in a])
for x in [news,diy,campus,radar]:
 x.update(socialImage=f'/images/daily/{DATE}/'+x['campaign']+'-card.png',imageAlt=x['articleTitle'],copyVersion=DATE+'-v1',status='PREPARED_PENDING_LIVE',category=x['campaign'],topic=x['campaign'],verifiedAt=now)
 assert len(x['threadsCopy'])<=500,(x['campaign'],len(x['threadsCopy']));assert len(x['instagramCopy'])<=2200;assert all(len(v)<=500 for v in x.get('threadReplies',[]));save(O/(x['campaign']+'.json'),x);print(x['campaign'],len(x['threadsCopy']),len(x['instagramCopy']))
save(O/'new-facebook-page.json',{**news,'pageId':'61595164194381','account':'環球國際教育新聞網','assetId':'1355044634361784'})
save(O/'promotion-publication-log.json',{'date':DATE,'timezone':'Asia/Taipei','status':'PREPARED_PENDING_LIVE','posts':[],'newFacebookPagePosts':[],'threadReplies':[],'deduplication':'Match date/account/article URL/topic/version with native public history immediately before each submission. No posts submitted yet.'})
save(O/'threads-community-replies.json',{'date':DATE,'account':'ltuossdtw','status':'PENDING_NATIVE_SEARCH','replies':[]})
r=read('docs/daily-reports/'+DATE+'.json');r['currentPhase']='BUILD';save('docs/daily-reports/'+DATE+'.json',r)

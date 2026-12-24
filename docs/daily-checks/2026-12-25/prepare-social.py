from pathlib import Path
import json,datetime
DATE='2026-12-25';D=Path('docs/daily-checks')/DATE;out=Path('docs/social-posts')/DATE
news=json.loads((D/'content-news.json').read_text(encoding='utf-8'));awards=json.loads((D/'content-scholarships.json').read_text(encoding='utf-8'))
member='https://globalednews.com/newsletter/'
cta='追蹤 Global Education News｜環球教育新聞，免費加入會員，每週收到國際教育新聞與新增獎學金摘要、連結：'+member
credits='https://globalednews.com/images/daily/'+DATE+'/credits.html#'
url='https://globalednews.com/news/'+news[0]['slug']+'/'
def campaign(name,title,url,first,second,body,short,credit,key):
 full=first+'\n'+second+'\n\n'+body+'\n'+url+'\n\n'+cta+('\n'+credit if credit else '')
 return dict(campaign=name,articleTitle=title,articleUrl=url,shortHook=first,facebookCopy=full,instagramCopy=full,linkedinCopy=full,threadsCopy=short+'\n'+url+'\n免費會員每週收新聞與新增獎學金摘要：'+member+('\n'+credit if credit else ''),source=key+'.jpg')
n=campaign('news',news[0]['title'][0],url,'寒假出境再返美，先確認你的簽證適用規則。','別把中國籍研究生的個案，直接套用到所有台灣學生。','部分中國籍研究生反映簽證延誤、研究中斷；10043號公告主要涉及特定中國籍F／J申請者與研究背景，原文排除大學部並列例外。台灣護照持有人不應只因新聞主角說中文，就認定同一條文必然適用自己。\n\n出境前可先向學校國際學生辦公室確認文件、返校與延誤聯絡窗口，再盤點需要本人到場的研究、註冊及住宿安排。這些準備不保證簽證結果，卻能讓備案更清楚。完整報導分開整理政策原文、校方提醒與學生經驗。','寒假出境再返美，先分清簽證適用身分。\n10043號公告涉及特定中國籍F／J申請者及研究背景，不宜直接套用到所有台灣學生。出發前先問學校文件、返校及延誤安排；個案等待時間不能當成自己的審查預測。','','us');n['sources']=news[0]['sources']
d=campaign('study-abroad','芬蘭Aalto：從三校合併理解跨領域選校','https://globalednews.com/study-abroad/','理工、設計、商學，為何在同一所芬蘭大學相遇？','喜歡跨領域，先查課程真的怎麼連在一起。','Aalto University於2010年1月1日由赫爾辛基商學院、赫爾辛基理工大學與赫爾辛基藝術設計大學合併成立。不同學科的歷史比今天的大學組織更早，不能把前身年代直接當成現今Aalto的成立年。\n\n校園位於Espoo的Otaniemi。對台灣學生，選校研究可以從一個問題開始：你想結合的兩個領域，是否真的有可修課程或共同專案？到留學DIY導航搜尋Aalto University，再回官方學程頁核對學位、授課語言、先修要求、跨院修課條件及實際校區；三校合併不等於所有學生都能自由修遍所有課程。','理工、設計、商學，為何在芬蘭相遇？\nAalto於2010年由商學、理工、藝術設計三校合併。想跨領域，先查你的學程可修哪些課、需要什麼先修，不把三校背景當成自由修課保證。到留學DIY搜尋Aalto University開始比較。','照片：Aatu Dorochenko／CC BY-SA 4.0 '+credits+'study-abroad','study-abroad');d.update(country='Finland',schoolName='Aalto University',storyAngle='Three-school merger versus actual interdisciplinary course access',sources=['https://www.aalto.fi/en/aalto-university/history'])
c=campaign('taiwan-universities','選校先看課程，再看每天怎麼到校','https://globalednews.com/taiwan-universities/','選校先看課程，再看每天怎麼到校。','系館、教室與生活動線，比校門照片更接近日常。','政治大學的主校區包含山上與山下，官方地圖還能查建築、宿舍與安全動線；臺大地圖區分校總區、水源與城中等校區；清華則列出校本部與南大校區。看到同一個校名，不代表所有課都在同一個地方。\n\n先用國內大學選校選系資料庫找到學校，再回系所課程表與官方地圖核對實際教室。參訪時試走一段「到校交通→系館→圖書館」路線，留意轉乘、坡道與無障礙設施；交通班次與開放安排則以當日公告為準。這份比較清單可幫你把喜歡的科系，連到真正可行的生活。','選校先看課程，再看每天怎麼到校。\n政大有山上、山下校區；臺大地圖分校總、水源、城中等；清華列校本部與南大校區。先查實際教室，再試走交通到系館、圖書館的路線，不用一張校門照片想像四年生活。','照片：Felix Filnkoessl／CC BY-SA 2.0 '+credits+'taiwan-universities','taiwan-universities');c['facebookCopy']='';c['sources']=['https://www.nccu.edu.tw/p/426-1000-63.php?Lang=zh-tw','https://map.ntu.edu.tw/index.html','https://www.nthu.edu.tw/campusmap']
intro='台灣學生國際獎學金雷達\n想找補助，卻不知道自己能不能申請、何時截止？\n\nGlobal Education News｜環球教育新聞提供免費開放、具公益性質的資訊整理，今天收錄370筆獎學金資料。可依國家、學位與申請狀態查找，了解補助、資格、期限及官方來源。全庫總量不代表全部開放。\n專區：https://globalednews.com/scholarships/'
au=['https://globalednews.com/scholarships/items/'+a['slug']+'/' for a in awards]
items=['1. EMLE法律與經濟｜歐洲聯合碩士：獎學金每月最高1,400歐元。台灣申請人可依一般非歐盟類別競爭，需240 ECTS等值學歷等條件；不等於台灣適用所有區域專款。截止2026/12/31 23:59:59 CET（台北2027/1/1 06:59:59），以現行申請系統為準。\n'+au[0],'2. EGEI全球化與歐洲整合經濟｜歐洲碩士：當期公告10個獎學金，每月1,400歐元、最長24個月並免學費。須經濟相關學歷及英語條件，其他背景另核對經濟與量化課程；居留史及既有獎項也會影響資格。獎學金截止2027/2/28，官方未列時分。\n'+au[1],'3. CoDaS通訊與資料科學｜歐洲聯合碩士：EMJM獎學金涵蓋每年8,000歐元學費與每月1,400歐元、最長24個月。台灣相關學士可申請，須符合課程與英語條件；曾領EMJM者排除。申請截止2027/1/5 15:00 GMT+2（台北21:00）；1/12補件日不是延長申請。\n'+au[2]]
nt='最新環球教育新聞\n美國研究生返校延誤：分清10043號公告適用身分、校方提醒與個案經驗，不把同一風險直接套用到所有台灣學生。\n'+url
full=intro+'\n\n2026-12-25 最新獎學金消息\n'+'\n\n'.join(items)+'\n\n'+nt+'\n\n'+cta
s=dict(campaign='scholarship',articleTitle='台灣學生國際獎學金雷達｜2026-12-25 EMLE、EGEI、CoDaS',articleUrl='https://globalednews.com/scholarships/',shortHook=intro.split('\n')[1],facebookCopy=full,instagramCopy=full,linkedinCopy=full,threadsCopy=intro+'\n下方依序接今天新增三項及最新新聞；歡迎追蹤並免費加入會員，每週收新聞與新增獎學金摘要、連結：'+member,threadReplies=['2026-12-25 最新獎學金消息\n'+items[0],items[1],items[2],nt+'\n\n'+cta],nativeTopic='獎學金',expectedTotal=370,totalStatus='PENDING_LIVE_VERIFICATION',sources=[{'slug':a['slug'],'sources':a['sources']} for a in awards])
for x in [n,d,c,s]:
 x.update(socialImage=f'/images/daily/{DATE}/'+x['campaign']+'-card.png',imageAlt=x['articleTitle'],copyVersion=DATE+'-v1',status='PREPARED_PENDING_LIVE',category=x['campaign'],topic=x['campaign'],verifiedAt=datetime.datetime.now().astimezone().isoformat())
 assert len(x['threadsCopy'])<=500,(x['campaign'],len(x['threadsCopy']))
 assert len(x['instagramCopy'])<=2200,(x['campaign'],len(x['instagramCopy']))
 for v in x.get('threadReplies',[]):assert len(v)<=500
 (out/(x['campaign']+'.json')).write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
 print(x['campaign'],len(x['threadsCopy']),len(x['instagramCopy']))
(out/'new-facebook-page.json').write_text(json.dumps({**n,'pageId':'61595164194381','account':'環球國際教育新聞網','assetId':'1355044634361784'},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

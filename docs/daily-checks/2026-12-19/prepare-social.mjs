import fs from 'node:fs';
import sharp from 'sharp';
const date='2026-12-19',base=`docs/daily-checks/${date}`,out=`docs/social-posts/${date}`,images=`public/images/daily/${date}`;
fs.mkdirSync(out,{recursive:true});
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),save=(p,v)=>fs.writeFileSync(p,JSON.stringify(v,null,2)+'\n');
const en=read('src/data/i18n/en-overrides.json');
const pairs={'178 筆':'178 results','355+ 全球獎學金資料庫':'355+ global scholarship records','發布：2026年12月19日':'Published: 19 December 2026','2026年12月19日 05:19':'19 December 2026, 05:19','資格查核日期：2026-12-19':'Eligibility checked: 2026-12-19','資格查核紀錄：2026-12-19':'Eligibility verification: 2026-12-19','國際教育新聞 · 2026/12/19':'International education news · 2026/12/19','國際獎學金雷達｜355+ 全球獎學金資料庫':'International Scholarship Radar | 355+ global scholarship records','355+ 全球獎學金資料庫｜每日查核，最多新增 3 則':'355+ global scholarship records | Reviewed daily, up to 3 new additions'};
Object.assign(en,pairs);
const news=read(base+'/news-content.json'),awards=read(base+'/scholarship-content.json');
for(const a of news)en[a.title[0]+'｜環球教育新聞網 Global Education News']=a.title[1]+' | Global Education News';
save('src/data/i18n/en-overrides.json',en);
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const sections=[...news,...awards].map(a=>`<section id="${a.key}"><h2>${esc(a.key)}</h2><p>${esc(a.imageCredit)}. <a href="${esc(a.imageSource)}">Original photograph</a>. License: ${esc(a.imageLicense)}. Resized; social adaptations crop the photograph and add editorial text. Share-alike adaptations retain the original license. These are location photographs, not photographs of the reported event.</p></section>`);
fs.writeFileSync(images+'/credits.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Photo credits — 19 December 2026</title><h1>Photo credits — 19 December 2026</h1>${sections.join('')}<p><a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> · <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a></p></html>`);
const site='https://globalednews.com',member=site+'/newsletter/';
const newsUrl=site+'/news/'+news[0].slug+'/';
const newsCredit=`照片：Gunnar Klack／CC BY-SA 4.0 ${site}/images/daily/${date}/credits.html#yale`;
const diyCredit=`照片：Anual／CC BY-SA 4.0 ${site}/images/daily/${date}/credits.html#nucphys`;
const newsBody=`耶魯早申錄取率微升，為什麼不代表錄取人數增加？\n準備美國大學申請，先把分子、分母與下一步分開。\n\n耶魯公布2031屆早申結果：6,813人申請、764人錄取，約11.2%。上一年是7,140人申請、779人錄取，約10.9%；今年申請者與錄取者都較少。\n\n台灣家庭更值得確認的是個人的申請狀態。錄取、延後審查與拒絕，需要不同安排；整體錄取率不是你的個人成功機率。本文也整理標準化測驗回歸及數字適用範圍，協助你看懂結果。\n閱讀全文：${newsUrl}\n\n追蹤環球教育新聞，免費會員每週收到國際教育新聞與新增獎學金摘要、連結：${member}\n${newsCredit}`;
const diy=`一座菸草工廠，怎麼成為大學的日常？\n到西班牙選校，校史可以帶你找到更具體的問題。\n\n塞維亞大學的歷史建築Real Fábrica de Tabacos，原本是18世紀的菸草工廠，1954年成為大學主要校址。照片中的門面，也提醒我們：一所大學的知識生活，常與城市歷史交織。\n\n喜歡這座建築之後，請再查你想讀的課程在哪個校區、以什麼語言授課、有哪些必修與實作。歷史校舍是認識學校的起點，不能代替課程與通勤比較。\n留學DIY導航：${site}/study-abroad/\n追蹤環球教育新聞，免費會員每週提供新聞與新增獎學金：${member}\n${diyCredit}`;
const campus=`想在台灣大學累積跨文化交流，先查參加資格。\n語言交換、華語課程與正式學位，是不同的學習安排。\n\n師大國語教學中心的語言交換頁，列出師大在校生與中心學生的申請範圍；清大也區分華語密集班與學分課程。看到「國際交流」四個字，先確認誰能參加、何時報名、是否計入學分，比只看活動照片更實用。\n\n今天以師大校園照片，邀請你打開國內大學資料庫，先找學校與科系，再回官方頁核對活動及課程。12月既有語言交換報名期已過，不把舊活動當成現在開放。\n${site}/taiwan-universities/\n追蹤環球教育新聞，免費會員每週新聞與新增獎學金：${member}\n照片：玄 史生／CC0。`;
const service=`台灣學生國際獎學金雷達\n想找獎學金，卻不確定補助、資格與期限該從哪裡比較？\n\n這是環球教育新聞提供、免費開放且具公益性質的資訊整理。你可以依國家、學位與申請狀態查找，閱讀補助、條件、期限與官方來源。2026/12/19收錄355筆獎學金資料；這是全庫總量，不代表全部仍開放。\n專區：${site}/scholarships/`;
const awardCopy=[
`① MULTIPHASE｜法國等歐洲合作校／永續工程碩士\n獲選者有每月€1,400及學費、保險支持；相關理工學士、成績至少滿分65%，並須符合近年畢業及英文條件。2027/1/31 23:59巴黎截止（台北2/1 06:59）。詳情：${site}/scholarships/items/${awards[0].slug}/`,
`② NucPhys｜西班牙、法國、義大利／核物理碩士\nEMJM獲選者可獲每月€1,400等支持；以物理背景為主，其他相關科系依規則評選，需B2英文證明。2027/1/15 23:59 CET截止（台北1/16 06:59）。2027–29不提供INFN獎學金。詳情：${site}/scholarships/items/${awards[1].slug}/`,
`③ IDOH Next｜歐洲合作校／感染疾病與One Health碩士\n相關生命科學背景可競爭EMJM資助，歐盟架構為每月€1,400，實際依授獎文件；須符合學位、英文及線上測驗規定。2027/1/15截止，官網未明示時區，宜提前完成。招生15–25人不是獎學金數。詳情：${site}/scholarships/items/${awards[2].slug}/`
];
const recent=`最新環球教育新聞\n耶魯早申錄取率升至約11.2%，但錄取人數較去年少；讀懂數字後，再安排自己的申請下一步。\n${newsUrl}`;
const invitation=`追蹤環球教育新聞，免費加入會員：${member}\n每週收到最新國際教育新聞與新增國際獎學金摘要、詳情連結。`;
const radar=[service,'2026/12/19｜今日真正新增3項，台灣學生符合條件可申請',...awardCopy,recent,invitation].join('\n\n');
const jobs=[
 {campaign:'news',articleTitle:news[0].title[0],articleUrl:newsUrl,facebookCopy:newsBody,instagramCopy:newsBody.replace('閱讀全文：','全文（可複製）：'),threadsCopy:`耶魯早申錄取率微升，錄取人數卻少了15人。\n6,813人申請、764人錄取，約11.2%；去年779／7,140，約10.9%。整體比例不是個人錄取機率，先確認自己的結果與下一步。\n${newsUrl}\n免費會員每週新聞與新增獎學金：${member}\n${newsCredit}`,linkedinCopy:newsBody,source:'yale.jpg',lines:['耶魯早申結果','錄取率升，人數卻少'],kicker:'國際教育新聞｜美國',sources:news[0].sources},
 {campaign:'scholarship',articleTitle:'台灣學生國際獎學金雷達｜355筆資料',articleUrl:site+'/scholarships/',facebookCopy:radar,instagramCopy:radar,threadsCopy:service,threadsReplies:[...awardCopy,recent+'\n\n'+invitation],threadsTopic:'獎學金',linkedinCopy:radar,source:null,lines:['台灣學生','國際獎學金雷達'],sources:awards.flatMap(x=>x.sources)},
 {campaign:'study-abroad',articleTitle:'塞維亞大學：從菸草工廠走進大學校史',articleUrl:site+'/study-abroad/',facebookCopy:diy,instagramCopy:diy,threadsCopy:`一座18世紀菸草工廠，1954年成為塞維亞大學主要校址。\n看完漂亮門面，下一步查自己的課程校區、授課語言與必修。校史是選校起點，也能幫你把問題問得更具體。\n${site}/study-abroad/\n免費會員，每週新聞與新增獎學金：${member}\n${diyCredit}`,linkedinCopy:diy,source:'nucphys.jpg',lines:['從菸草工廠','走進大學校史'],kicker:'留學 DIY｜西班牙・塞維亞',country:'Spain',schoolName:'University of Seville',storyAngle:'Industrial heritage and course-location questions',sources:['https://www.us.es/actualidad-de-la-us/comienza-la-restauracion-de-la-portada-principal-de-la-us']},
 {campaign:'taiwan-universities',articleTitle:'想參加國際交流，先確認誰能報名',articleUrl:site+'/taiwan-universities/',facebookCopy:'',instagramCopy:campus,threadsCopy:`想在台灣大學累積跨文化交流，先查誰能參加。\n語言交換、華語課程與正式學位，各有資格、日期與學分規則。師大語言交換頁有身分限制，12月既有報名期已過；別把活動照片當成人人隨時能加入。\n先找學校，再回官方核對：${site}/taiwan-universities/\n免費會員，每週新聞與新增獎學金：${member}\n照片：師大校園，玄 史生／CC0。`,linkedinCopy:campus,source:'../2026-10-16/ntnu-campus.jpg',lines:['想參加國際交流','先查誰能報名'],kicker:'國內大學選校選系資料庫',sources:['https://www.mtc.ntnu.edu.tw/student.htm','https://clc-cc.vm.nthu.edu.tw/rcc/index.php/apply/apply_question']}
];
for(const j of jobs){Object.assign(j,{shortHook:j.threadsCopy.split('\n')[0],socialImage:`/images/daily/${date}/${j.campaign}-card.jpg`,imageAlt:j.articleTitle,CTA:'追蹤並免費加入會員',copyVersion:date+'-v1',status:'prepared-awaiting-live-readback',verifiedAt:new Date().toISOString(),xCopy:''});save(out+'/'+j.campaign+'.json',j);
 if(!j.source)continue;
 const svg=`<svg width="1080" height="1350" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-color="#10283e" stop-opacity=".05"/><stop offset=".48" stop-color="#10283e" stop-opacity=".2"/><stop offset="1" stop-color="#10283e" stop-opacity=".97"/></linearGradient></defs><rect width="1080" height="1350" fill="url(#g)"/><rect x="55" y="65" width="970" height="66" fill="#f2c467"/><text x="80" y="110" font-family="Microsoft JhengHei" font-size="34" font-weight="bold" fill="#10283e">${esc(j.kicker)}</text><text x="60" y="1010" font-family="Microsoft JhengHei" font-size="82" font-weight="bold" fill="white">${esc(j.lines[0])}</text><text x="60" y="1130" font-family="Microsoft JhengHei" font-size="76" font-weight="bold" fill="white">${esc(j.lines[1])}</text><text x="64" y="1250" font-family="Microsoft JhengHei" font-size="36" fill="#f2c467">環球教育新聞 · 2026.12.19</text></svg>`;
 await sharp(images+'/'+j.source).rotate().resize(1080,1350,{fit:'cover'}).composite([{input:Buffer.from(svg)}]).jpeg({quality:92}).toFile('public'+j.socialImage);
 await sharp('public'+j.socialImage).resize(360).toFile(base+'/'+j.campaign+'-preview.jpg');
}
const r=read(`docs/daily-reports/${date}.json`);r.peterReview={status:'no-new-posts',checkedAt:new Date().toISOString(),sourceUrls:['https://www.facebook.com/61585164670358/'],notes:'Latest Bristol housing source already imported Dec18; subsequent Waterloo and US deferral columns already imported Dec16. Celebrity video excluded for evidence/rights, no new eligible import.'};r.peterImports=[];r.sunmoonReview={checkedAt:new Date().toISOString(),url:'https://www.sunmoonnews.com.tw/',finding:'Read native December19 homepage and latest headlines; current entries concern industry, health, property and culture. No new independently verified international education report selected.'};save(`docs/daily-reports/${date}.json`,r);
console.log(jobs.map(x=>({campaign:x.campaign,instagramLength:x.instagramCopy.length,threadsLength:x.threadsCopy.length})));

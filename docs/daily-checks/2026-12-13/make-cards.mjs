import fs from 'node:fs/promises';
import sharp from 'sharp';
const out='public/images/social/2026-12-13'; await fs.mkdir(out,{recursive:true});
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;');
const font='Microsoft JhengHei';
const txt=(s,x,y,size,color='#102e4a',weight=700)=>`<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${color}">${esc(s)}</text>`;
const specs=[['news','lakehead',['加拿大英語中心停辦','2027入學怎麼接？'],['湖首大學年底關閉英語中心','檢定、合作機構與條件式錄取須重查']],['study-abroad','diy',['耶魯新生住哪裡？','先看第一年的安排'],['住宿學院歸屬與實際住處','可能是兩個不同答案']],['taiwan-universities','taiwan',['出國交換別錯過','校內甄選截止日'],['陽明交大第一梯次：2027.01.05 17:00','語言成績與外校時程分開查']]];
for(const [key,photo,lines,sub] of specs){
 let svg='<svg width="1080" height="1350" xmlns="http://www.w3.org/2000/svg"><rect y="720" width="1080" height="630" fill="#f8f5eb"/>';
 svg+=txt('環球教育新聞  GLOBAL EDUCATION NEWS',55,785,29);
 lines.forEach((s,i)=>svg+=txt(s,55,885+i*102,76));
 svg+='<rect x="55" y="1025" width="125" height="7" fill="#be9a4a"/>';
 sub.forEach((s,i)=>svg+=txt(s,55,1100+i*57,38,'#334a5e',500));
 svg+=txt('globalednews.com',55,1270,35)+txt('2026.12.13',825,1270,27)+'</svg>';
 const photoBuf=await sharp(`public/images/daily/2026-12-13/${photo}.jpg`).resize(1080,720,{fit:'cover',position:'centre'}).toBuffer();
 await sharp({create:{width:1080,height:1350,channels:3,background:'#f8f5eb'}}).composite([{input:photoBuf,left:0,top:0},{input:Buffer.from(svg)}]).jpeg({quality:91}).toFile(`${out}/${key}.jpg`);
 await sharp(`${out}/${key}.jpg`).resize(360).jpeg().toFile(`docs/daily-checks/2026-12-13/${key}-360.jpg`);
}
if(process.argv.includes('--radar-live-340')){
 let svg='<svg width="1080" height="1350" xmlns="http://www.w3.org/2000/svg"><rect width="1080" height="1350" fill="#f8f5eb"/><rect x="65" y="70" width="120" height="9" fill="#be9a4a"/>';
 svg+=txt('台灣學生',65,240,126)+txt('國際獎學金',65,400,126)+txt('雷達',65,560,126)+txt('340',60,880,310)+txt('筆獎學金資料',70,980,68)+txt('免費查詢・公益資訊',70,1080,55)+txt('環球教育新聞',70,1165,43)+txt('globalednews.com/scholarships/',70,1220,35)+txt('2026.12.13 台北',70,1290,32)+txt('收錄總量，申請狀態請見網站',440,1290,27)+'</svg>';
 await sharp(Buffer.from(svg)).jpeg({quality:95}).toFile(`${out}/scholarship.jpg`);
 await sharp(`${out}/scholarship.jpg`).resize(360).jpeg().toFile('docs/daily-checks/2026-12-13/scholarship-360.jpg');
}

const fs=require('fs'),dir='deliveries/vlog-promotion-2026-12-10';fs.mkdirSync(dir,{recursive:true});const topics=[{id:'01-historic-campus',hook:'看校園導覽時，你會先看建築，還是生活方式？',summary:'Rice大學2017官方導覽介紹Houston校園與住宿學院社群。先觀察環境、列出自己的學習與生活問題，再查當期課程；歷年排名、人數與師生比不當作目前資料。'},{id:'02-city-question',hook:'城市參訪前，先準備一個你真的想問的問題。',summary:'LTU2027加拿大行前短片鼓勵帶著問題觀察城市，再用自己的話分享。這是商業關聯提案情境與AI配音，非本團實拍或見證；參訪依確認行程，短期旁聽不含高中學分。'}];const posts=topics.map(t=>{let copy={};for(const platform of ['Facebook','Instagram','Threads','YouTube','X']){const url='https://globalednews.com/vlog/?utm_source='+platform.toLowerCase()+'&utm_medium=social&utm_campaign=vlog_20261210&utm_content='+t.id;copy[platform]=t.hook+'\n\n'+t.summary+'\n\n留遊學Vlog幫台灣中學生、大學生與家長先做功課：認識注意事項、聽學習心得，再整理自己的問題。\n看原片與導讀、收藏準備方向：\n'+url+(platform==='Instagram'?'\n網址可複製至瀏覽器。':'')+'\n\n歡迎投稿留學、遊學與交換心得：editor.jsti.ltu@gmail.com，文章錄取酌予稿費。\n也歡迎到環球國際教育新聞查台灣學生國際獎學金雷達與留學DIY導航。\n免費會員：https://globalednews.com/newsletter/';if(platform==='Threads')copy[platform]=t.hook+'\n'+t.summary+'\n留遊學Vlog陪台灣學生與家長做好準備。看影片、收藏問題：\n'+url+'\n投稿：editor.jsti.ltu@gmail.com\n免費會員：https://globalednews.com/newsletter/';if(platform==='X')copy[platform]=t.hook+'\n留遊學Vlog：給台灣學生與家長的準備筆記。看原片與導讀、收藏下次要問的問題：\nhttps://globalednews.com/vlog/\n免費會員：https://globalednews.com/newsletter/';}return{...t,copy,image:dir+'/'+t.id+'.jpg',status:'prepared_not_published'};});fs.writeFileSync(dir+'/posts.json',JSON.stringify(posts,null,2));fs.writeFileSync(dir+'/image-rights.json',JSON.stringify({creator:'Original editorial diagram drawn locally',photosUsed:false,videoDownloaded:false,logo:'Existing user-provided LTU logo',disclosure:'原創概念圖・非校園實拍',files:posts.map(x=>x.image)},null,2));console.log(posts.map(x=>({id:x.id,threads:[...x.copy.Threads].length})));









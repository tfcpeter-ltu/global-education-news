const fs=require('fs');(async()=>{const d='docs/vlog-daily/2026-12-26',s=JSON.parse(fs.readFileSync(d+'/selection.json')),en=JSON.parse(fs.readFileSync('src/data/i18n/en-overrides.json'));let results=[];for(const lang of ['','en/']){const u='https://globalednews.com/'+lang+'vlog/',res=await fetch(u),html=await res.text();let items=s.additions.map(v=>({id:v.id,idFound:html.includes(v.id),summaryFound:html.includes((lang?en[v.description]:v.description).replaceAll('&','&amp;'))}));results.push({url:u,status:res.status,items,homeLink:html.includes(lang?'/en/':'Global Education News')});}let thumbnails=[];for(const v of s.additions){let r=await fetch(v.thumbnail);thumbnails.push({id:v.id,status:r.status,type:r.headers.get('content-type')});}const out={verifiedAt:new Date().toISOString(),pages:results,thumbnails};fs.writeFileSync(d+'/live-readback.json',JSON.stringify(out,null,2));console.log(JSON.stringify(out));if(results.some(x=>x.status!==200||x.items.some(i=>!i.idFound||!i.summaryFound))||thumbnails.some(x=>x.status!==200))process.exitCode=1;})();









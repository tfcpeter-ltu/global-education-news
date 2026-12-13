const fs=require('fs');(async()=>{const d='docs/vlog-daily/2026-12-11',b=JSON.parse(fs.readFileSync(d+'/selection.json')),r=[];for(const route of['/vlog/','/en/vlog/']){const x=await fetch('https://globalednews.com'+route),s=await x.text();r.push({route,status:x.status,catalogCount:(s.match(/data-id=/g)||[]).length,today:(s.match(/data-daily-video=/g)||[]).length,allNewIds:b.additions.every(v=>s.includes(v.id)),allSummaries:route.startsWith('/en/')?b.additions.every(v=>s.includes(JSON.parse(fs.readFileSync('src/data/i18n/en-overrides.json'))[v.description].replace(/&/g,'&amp;'))):b.additions.every(v=>s.includes(v.description.replace(/&/g,'&amp;'))),homeLink:s.includes('href="/en/"')||s.includes('href="/"')||s.includes('href="https://globalednews.com/"')});}for(const v of b.additions){const x=await fetch(v.thumbnail);r.push({id:v.id,thumbnailStatus:x.status});}fs.writeFileSync(d+'/live-http-verification.json',JSON.stringify(r,null,2));console.log(r)})();


















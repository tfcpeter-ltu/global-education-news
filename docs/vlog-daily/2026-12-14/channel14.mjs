import fs from 'node:fs';let html=await(await fetch('https://www.youtube.com/channel/UCpQEfgKcfpTvhO768DopAuA/shorts')).text();let m=html.match(/var ytInitialData = (.*?);<\/script>/);let known=new Set(JSON.parse(fs.readFileSync('src/data/vlog-videos.json')).map(x=>x.id));let found=[];function walk(o){if(!o||typeof o!=='object')return;if(o.shortsLockupViewModel){let s=JSON.stringify(o.shortsLockupViewModel);let id=s.match(/"videoId":"([^"]+)"/);if(id&&!known.has(id[1]))found.push(o.shortsLockupViewModel);}for(let v of Object.values(o))if(typeof v==='object')walk(v)}walk(JSON.parse(m[1]));fs.writeFileSync('docs/vlog-daily/2026-12-14/ltu-candidates.json',JSON.stringify(found,null,2));console.log(JSON.stringify(found).slice(0,14000));







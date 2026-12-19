import fs from 'node:fs';const dir='docs/vlog-daily/2026-12-19';const known=new Set(JSON.parse(fs.readFileSync('src/data/vlog-videos.json')).map(x=>x.id));const qs=['University of Auckland Waipapa Taumata Rau welcome'];let rows=[];for(const q of qs){let s=await(await fetch('https://www.youtube.com/results?search_query='+encodeURIComponent(q))).text(),m=s.match(/var ytInitialData = (.*?);<\/script>/);if(!m)continue;let vs=[];function walk(o){if(!o||typeof o!=='object')return;if(o.videoRenderer){let v=o.videoRenderer;if(!known.has(v.videoId))vs.push({id:v.videoId,title:v.title?.runs?.map(x=>x.text).join(''),channel:v.ownerText?.runs?.[0]?.text,views:v.viewCountText,published:v.publishedTimeText});}for(let v of Object.values(o))if(typeof v==='object')walk(v)}walk(JSON.parse(m[1]));rows.push({q,rows:vs.slice(0,25)});}fs.writeFileSync(dir+'/candidates-extra.json',JSON.stringify(rows,null,2));console.log(JSON.stringify(rows));







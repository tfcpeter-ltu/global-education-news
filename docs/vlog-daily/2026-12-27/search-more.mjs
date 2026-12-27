import fs from 'node:fs';
const d='docs/vlog-daily/2026-12-27',known=new Set(JSON.parse(fs.readFileSync('src/data/vlog-videos.json')).map(x=>x.id));
const queries=['NUS Business school commencement speech 2026','NUS valedictorian speech 2025'];let rows=[];
for(const q of queries){const h=await(await fetch('https://www.youtube.com/results?search_query='+encodeURIComponent(q))).text(),m=h.match(/var ytInitialData = (.*?);<\/script>/);if(!m)continue;let vs=[];function w(x){if(!x||typeof x!=='object')return;if(x.videoRenderer){let v=x.videoRenderer;if(!known.has(v.videoId))vs.push({id:v.videoId,title:v.title?.runs?.map(t=>t.text).join(''),channel:v.ownerText?.runs?.[0]?.text,views:v.viewCountText,published:v.publishedTimeText});}for(const y of Object.values(x))if(typeof y==='object')w(y);}w(JSON.parse(m[1]));rows.push({q,rows:vs.slice(0,6)});}fs.writeFileSync(d+'/more-candidates.json',JSON.stringify(rows,null,2));console.log(JSON.stringify(rows));


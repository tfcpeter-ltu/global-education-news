const fs=require('fs'),d='docs/vlog-daily/2026-12-26',ids=['yoEezZD71sc','ZFCd4SCzJ_0','_Hsfp1GQa-U','tugtRd0pz48','8Fzrcja2Abg','12OpP9ryRUA','Bst4I-KpRDs','qUt1aCNzY4g'];(async()=>{let rows=[];for(const id of ids){const h=await(await fetch('https://www.youtube.com/watch?v='+id)).text(),m=h.match(/var ytInitialPlayerResponse = (.*?);<\/script>/);if(!m)throw Error(id);const p=JSON.parse(m[1]),v=p.videoDetails,f=p.microformat.playerMicroformatRenderer,thumb=await fetch('https://i.ytimg.com/vi/'+id+'/hqdefault.jpg');const x={id,title:v.title,channel:v.author,channelId:v.channelId,description:v.shortDescription,views:v.viewCount,publishedAt:f.publishDate,seconds:v.lengthSeconds,playability:p.playabilityStatus,embed:f.embed,thumbnailStatus:thumb.status,captions:(p.captions?.playerCaptionsTracklistRenderer?.captionTracks||[]).map(c=>({language:c.languageCode,kind:c.kind})),verifiedAt:new Date().toISOString()};rows.push(x);console.log(JSON.stringify(x));}fs.writeFileSync(d+'/source-review.json',JSON.stringify(rows,null,2));})();









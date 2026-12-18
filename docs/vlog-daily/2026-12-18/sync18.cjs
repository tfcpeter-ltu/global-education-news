const fs=require('fs'),cp=require('child_process'),d='docs/vlog-daily/2026-12-18',pr='deliveries/vlog-promotion-2026-12-18',s=JSON.parse(fs.readFileSync(d+'/selection.json'));const root='C:/Users/User/OneDrive/文件/ChatGPT/環球教育新聞網站/work/daily-20261014';let target=JSON.parse(fs.readFileSync(root+'/src/data/vlog-videos.json'));for(const x of s.additions){let old=target.find(y=>y.id===x.id);if(old&&JSON.stringify(old)!==JSON.stringify(x))throw Error('Conflict '+x.id);if(!old)target.push(x);}fs.writeFileSync(root+'/src/data/vlog-videos.json',JSON.stringify(target,null,2)+'\n');const local=JSON.parse(fs.readFileSync('src/data/i18n/en-overrides.json')),base=JSON.parse(cp.execFileSync('git',['show',s.baseline+':src/data/i18n/en-overrides.json'],{encoding:'utf8',maxBuffer:20e6})),to=JSON.parse(fs.readFileSync(root+'/src/data/i18n/en-overrides.json'));for(const k of Object.keys(local))if(local[k]!==base[k]){if(to[k]&&to[k]!==base[k]&&to[k]!==local[k])throw Error('English conflict '+k);to[k]=local[k];}fs.writeFileSync(root+'/src/data/i18n/en-overrides.json',JSON.stringify(to,null,2)+'\n');fs.cpSync(d,root+'/'+d,{recursive:true});fs.cpSync(pr,root+'/'+pr,{recursive:true});fs.cpSync(pr,'C:/Users/User/OneDrive/文件/ChatGPT/環球教育新聞網站/'+pr,{recursive:true});console.log('Saved current task source, records and assets to local OneDrive; cloud sync unverified.');


















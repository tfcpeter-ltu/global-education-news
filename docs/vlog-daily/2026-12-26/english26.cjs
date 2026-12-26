const fs=require('fs'),s=JSON.parse(fs.readFileSync('docs/vlog-daily/2026-12-26/selection.json')),en=fs.readFileSync('dist/en/vlog/index.html','utf8');for(const v of s.additions){if(!en.includes(v.id))throw Error(v.id);const e=JSON.parse(fs.readFileSync('src/data/i18n/en-overrides.json'));if(!en.includes(e[v.description]))throw Error('English '+v.id);}console.log('All six IDs and full English summaries present');







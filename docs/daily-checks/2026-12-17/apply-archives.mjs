import fs from 'node:fs';
import crypto from 'node:crypto';
const base='docs/daily-checks/2026-12-17', now=new Date().toISOString();
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const save=(p,x)=>fs.writeFileSync(p,JSON.stringify(x,null,2)+'\n');
const entries=read(base+'/archive-content.json'), en=read('src/data/i18n/en-overrides.json'), reviews=read('docs/editorial/news-reviews.json');
const records=[];
for(const a of entries){
 const file='src/pages/news/'+a.slug+'.md', old=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
 let fm=old.split(/^---\s*$/m)[1];
 const date=fm.match(/^date:\s*(.+)$/m)[1];
 fm=fm.replace(/^title:.*$/m,'title: '+JSON.stringify(a.title[0])).replace(/^description:.*$/m,'description: '+JSON.stringify(a.description[0]));
 fm=fm.replace(/^sources:[\s\S]*$/m,'sources: '+JSON.stringify(a.sources)+'\n');
 fm=fm.replace(/^updated:.*\n/m,''); fm+='updated: '+JSON.stringify(now)+'\n';
 const pairs=[a.title,a.description,...a.pairs];
 for(const [zh,eng] of pairs)en[zh.replace(/^## /,'')]=eng.replace(/^## /,'');
 const body='\n\n'+a.pairs.map(p=>p[0]).join('\n\n')+'\n';
 fs.writeFileSync(file,'---'+fm+'---'+body);
 const actualBody=fs.readFileSync(file,'utf8').split(/^---\s*$/m)[2];
 reviews[a.slug]={...a.review,primarySource:a.sources[0].url,independentSource:a.sources[1].url,reviewedAt:now,bodySha256:crypto.createHash('sha256').update(actualBody).digest('hex')};
 records.push({slug:a.slug,url:'https://globalednews.com/news/'+a.slug+'/',englishUrl:'https://globalednews.com/en/news/'+a.slug+'/',originalPublishedAt:JSON.parse(date),updatedAt:now,status:'prepared'});
}
save('src/data/i18n/en-overrides.json',en);save('docs/editorial/news-reviews.json',reviews);
const r=read('docs/daily-reports/2026-12-17.json');r.archiveRemediation={status:'prepared',articles:records,remainingBefore:98,notes:'Queue remains unchanged until deployed readback. CBC safety-blocked candidates retained; no workaround attempted.'};save('docs/daily-reports/2026-12-17.json',r);
console.log(records.map(x=>x.slug));

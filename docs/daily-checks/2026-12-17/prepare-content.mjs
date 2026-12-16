import fs from 'node:fs';
import crypto from 'node:crypto';
const date='2026-12-17', base=`docs/daily-checks/${date}`;
const now=new Date().toISOString();
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const save=(p,v)=>fs.writeFileSync(p,JSON.stringify(v,null,2)+'\n');
const translations=read('src/data/i18n/en-overrides.json');
const reviews=read('docs/editorial/news-reviews.json');
const report=read(`docs/daily-reports/${date}.json`);
const pair=p=>{ translations[p[0].replace(/^## /,'')]=p[1].replace(/^## /,''); return p[0]; };
const md=(front,paragraphs)=>'---\n'+Object.entries(front).map(([k,v])=>k+': '+JSON.stringify(v)).join('\n')+'\n---\n\n'+paragraphs.map(pair).join('\n\n')+'\n';
const news=read(`${base}/news-content.json`);
for(const a of news){
 const front={layout:'../../layouts/ArticleLayout.astro',title:pair(a.title),description:pair(a.description),date:now,author:'LTU Global Education News 編輯部',category:'國際教育新聞',topic:a.topic,tags:[a.topic,'education'],image:a.image,imageCredit:a.imageCredit,imageLicense:a.imageLicense,imageSource:a.imageSource,imageAlt:pair(a.imageAlt),sources:a.sources};
 const content=md(front,a.paragraphs), file=`src/pages/news/${a.slug}.md`;
 fs.writeFileSync(file,content);
 const body=content.split(/^---\s*$/m)[2];
 reviews[a.slug]={...a.review,primarySource:a.sources[0].url,independentSource:a.sources[1].url,reviewedAt:now,bodySha256:crypto.createHash('sha256').update(body).digest('hex')};
}
const ec='https://erasmus-plus.ec.europa.eu/programme-guide/part-b/key-action-2/erasmus-mundus';
const countries='https://erasmus-plus.ec.europa.eu/programme-guide/part-a/eligible-countries';
const scholarships=read(`${base}/scholarship-content.json`);
report.scholarshipAdditions=[];
for(const a of scholarships){
 if(report.scholarshipBaselineSlugs.includes(a.slug))throw Error('Existing slug '+a.slug);
 const sources=[{label:'Programme: current application',url:a.officialUrl},{label:'European Commission: independent EMJM funding rules',url:ec},...a.extraSources.map(url=>({label:new URL(url).hostname+': programme evidence',url})),{label:'European Commission: country eligibility',url:countries}];
 const front={layout:'../../../layouts/ScholarshipLayout.astro',title:pair(a.title),description:pair(a.description),date:now,author:'LTU Global Education News 編輯部',category:'國際獎學金',topic:'europe',tags:['europe','scholarship'],image:`/images/daily/${date}/${a.image}.jpg`,imageCredit:a.imageCredit,imageLicense:a.imageLicense,imageSource:a.imageSource,imageAlt:pair(a.imageAlt),sources,status:'開放中',eligibilityTW:'可申請（須符合下列條件）',verificationDate:date,featuredDate:date,featuredUntil:'2026-12-18T00:00:00+08:00',reviewExpiresAt:'2026-12-18T00:00:00+08:00',officialUrl:a.officialUrl,secondSourceUrl:ec,sourceName:'Programme call cross-checked with European Commission rules',sourceType:'官方獎學金',taiwanNote:a.description[0],country:'歐洲跨國',level:'碩士',funding:pair(a.funding),deadline:pair(a.deadline),searchAliases:a.image.toUpperCase()};
 if(a.applicationClosesAt) front.applicationClosesAt=a.applicationClosesAt;
 const file=`src/pages/scholarships/items/${a.slug}.md`;
 fs.writeFileSync(file,md(front,a.paragraphs));
 report.scholarshipAdditions.push({slug:a.slug,url:`https://globalednews.com/scholarships/items/${a.slug}/`,publishedPath:file,sources:sources.map(s=>s.url),eligibleTaiwan:true,open:true,verifiedAt:now,isNew:true,baselineAbsent:true,updateSummary:'New current-cycle programme; eligibility, language, mobility and funding cross-checked. No published readback yet.'});
}
translations['2026年12月17日 · Curated & Verified']='17 December 2026 · Curated & Verified';
save('src/data/i18n/en-overrides.json',translations);save('docs/editorial/news-reviews.json',reviews);
report.newsPrepared=news.map(a=>({slug:a.slug,url:`https://globalednews.com/news/${a.slug}/`,sources:a.sources,verifiedAt:now,status:'prepared'}));
report.currentPhase='PREPARE';report.lastUpdatedAt=now;
report.researchNotes={excluded:[{programme:'EMLE',reason:'Unresolved CET/CEST discrepancy on deadline page; not used as a new award.'}],resolved:[{programme:'EU4M',reason:'Current 2027-2029 homepage and deadlines page both show January 15; exact time not stated.'},{programme:'DENSYS',reason:'Current platform and homepage both show January 27 at 18:00 Europe/Paris, superseding provisional January 26 table; dedicated funding section and agreement confirm full scholarship terms.'},{topic:'UK BCA',reason:'Official guidance paragraph 2.88 and parliamentary answer resolve media 95% completion error: 85% now, 90% June 2027.'}]};
save(`docs/daily-reports/${date}.json`,report);
console.log('Prepared 3 news and 3 new scholarships; baseline '+report.scholarshipBaselineSlugs.length+'; live verification still pending.');

import fs from 'node:fs';
import crypto from 'node:crypto';
const date='2026-12-19', base=`docs/daily-checks/${date}`;
const reportPath=`docs/daily-reports/${date}.json`;
const report=JSON.parse(fs.readFileSync(reportPath,'utf8'));
const translations=JSON.parse(fs.readFileSync('src/data/i18n/en-overrides.json','utf8'));
const reviews=JSON.parse(fs.readFileSync('docs/editorial/news-reviews.json','utf8'));
const stamp=new Date().toISOString();
const dateStamp=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(new Date()).replace(' ','T')+'+08:00';
const marker='. This is an example for that course, not a university-wide deadline.';
const repairs=[];
for(const [key,value] of Object.entries(translations)) {
  if(!key){delete translations[key];repairs.push({key,action:'removed empty translation key'});continue;}
  if(value.split(marker).length>10){translations[key]=value.split(marker).join('');repairs.push({key,action:'removed repeated insertion; retained original English characters',corrected:translations[key]});}
}
const norm=s=>s.replace(/\s+/g,' ').trim();
function pair(v){if(Array.isArray(v)&&v.length===2){if(!v[0])throw Error('Empty translation key');translations[norm(v[0])]=v[1];return v[0];}return v;}
const ec=[
 {label:'European Commission — EMJM scholarship and global eligibility framework',url:'https://erasmus-plus.ec.europa.eu/programme-guide/part-b/key-action-2/erasmus-mundus'},
 {label:'European Commission — eligible countries, including Taiwan',url:'https://erasmus-plus.ec.europa.eu/programme-guide/part-a/eligible-countries'}
];
const manifest=[];
for(const kind of ['news','scholarship']) {
 const items=JSON.parse(fs.readFileSync(`${base}/${kind}-content.json`,'utf8'));
 for(const item of items) {
  const sources=kind==='scholarship'?[...item.sources,...ec]:item.sources;
  const fm={layout:kind==='news'?'../../layouts/ArticleLayout.astro':'../../../layouts/ScholarshipLayout.astro',title:pair(item.title),description:pair(item.description),date:dateStamp,author:'LTU Global Education News 編輯部',category:kind==='news'?'國際教育新聞':'國際獎學金',topic:item.topic,tags:[item.topic,kind==='news'?'Education':'scholarship'],image:`/images/daily/${date}/${item.key}.${item.extension||'jpg'}`,imageAlt:pair(item.imageAlt),imageCredit:item.imageCredit,imageSource:item.imageSource,imageLicense:item.imageLicense,sources};
  if(kind==='scholarship')Object.assign(fm,{status:'開放中',eligibilityTW:'可申請（須符合當期學歷、語言及獎學金條件）',verificationDate:date,featuredDate:date,featuredUntil:'2026-12-20T00:00:00+08:00',reviewExpiresAt:'2026-12-20T00:00:00+08:00',officialUrl:sources[0].url,secondSourceUrl:ec[0].url,sourceName:'Programme call cross-checked with European Commission rules',sourceType:'官方獎學金',taiwanNote:pair(item.description),country:pair(item.country),level:'碩士',funding:pair(item.funding),deadline:pair(item.deadline)});
  const paras=item.paragraphs.map(pair);
  const body='\n\n'+paras.join('\n\n')+`\n\n[Photo credits](/images/daily/${date}/credits.html#${item.key})\n`;
  const file=`src/pages/${kind==='news'?'news':'scholarships/items'}/${item.slug}.md`;
  if(fs.existsSync(file))throw Error('Refuse overwrite '+file);
  fs.writeFileSync(file,'---\n'+Object.entries(fm).map(([k,v])=>`${k}: ${JSON.stringify(v)}`).join('\n')+'\n---'+body);
  const url=`https://globalednews.com/${kind==='news'?'news':'scholarships/items'}/${item.slug}/`;
  manifest.push({key:item.key,slug:item.slug,kind,path:file,url,sources});
  translations[fm.title+(kind==='news'?'｜環球教育新聞':'｜國際獎學金雷達')]=item.title[1]+(kind==='news'?' | Global Education News':' | Scholarship Radar');
  if(kind==='news') {
   const n=(body.match(/[\u3400-\u9fff]/g)||[]).length;
   if(n<900||paras.length<8)throw Error('Insufficient article depth '+file+' '+n);
   reviews[item.slug]={reviewedAt:stamp,bodySha256:crypto.createHash('sha256').update(body).digest('hex'),primarySource:sources[0].url,independentSource:sources[1].url,
    newsValue:item.description[1]+' Current development distinct from previous site articles.',
    background:item.paragraphs[1][1],development:item.paragraphs[2][1],perspectives:item.paragraphs[3][1],taiwanImpact:item.paragraphs[6][1],uncertainty:item.paragraphs[7][1],
    independence:item.key==='yale'?'The independent Yale Daily News obtained admissions-officer emails resolving the QuestBridge discrepancy and timing; it is not merely a repost of the official release.':item.key==='korea'?'Korea Herald reporter Lee Seung-ku attended the protest and interviewed students and a university official; the official fee table independently establishes exact programme amounts.':'The September South Asian Herald interview is original direct reporting by Pooja Bhardwaj, separate from the December university release. The December brief is identified as partly release-derived and not counted independently.'};
  } else {
   if(report.scholarshipBaselineSlugs.includes(item.slug))throw Error('Not new '+item.slug);
   const rec={slug:item.slug,url,publishedPath:file,sources,eligibleTaiwan:true,open:true,verifiedAt:stamp,isNew:true,baselineAbsent:true,updateSummary:item.description[0]};
   report.scholarshipAdditions.push(rec);report.scholarshipChecks.push({...rec});
  }
 }
}
report.status='in_progress';report.currentPhase='PREPARE';report.preparedContent=manifest;report.lastCheckpointAt=stamp;
report.gaps=['Content prepared; full build, deployment, native publication, acceptance and historical rewrites pending'];
report.translationRepair={count:repairs.length,evidence:`${base}/translation-repairs.json`};
fs.writeFileSync(`${base}/translation-repairs.json`,JSON.stringify(repairs,null,2)+'\n');
fs.writeFileSync(`${base}/content-manifest.json`,JSON.stringify(manifest,null,2)+'\n');
fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');
fs.writeFileSync('src/data/i18n/en-overrides.json',JSON.stringify(translations,null,2)+'\n');
fs.writeFileSync('docs/editorial/news-reviews.json',JSON.stringify(reviews,null,2)+'\n');
console.log(JSON.stringify({prepared:manifest.length,scholarships:report.scholarshipAdditions.length,translationRepairs:repairs.length,stamp:dateStamp}));

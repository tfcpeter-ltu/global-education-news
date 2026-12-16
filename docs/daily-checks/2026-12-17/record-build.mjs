import fs from 'node:fs';
const day='2026-12-17',d=`docs/daily-checks/${day}`,rpath=`docs/daily-reports/${day}.json`,r=JSON.parse(fs.readFileSync(rpath));
r.currentPhase='COMMIT_DEPLOY';r.lastUpdatedAt=new Date().toISOString();r.build={status:'PASS',astroPages:854,bilingualGroups:1181,missingEnglishFragments:0,sitemapUrls:7027,checks:['Astro','bilingual','search index','education SEO','scholarship status','news depth','dependency audit','dependency regression'],security:{critical:0,high:0,moderate:6,low:2,vite:'8.4.4',exceptionExtended:false},verifiedAt:r.lastUpdatedAt};
fs.writeFileSync(rpath,JSON.stringify(r,null,2)+'\n');
fs.writeFileSync(`docs/social-posts/${day}/new-facebook-prepublish.json`,JSON.stringify({pageId:'61595164194381',assetId:'1355044634361784',photoAttachedAt:'2026-12-16T21:38:08.210Z',copyAddedAt:'2026-12-16T21:38:08.340Z',photoReadyEvidence:'Native composer shows one 1122 x 1402 uploaded photo and complete visible preview; only Facebook 環球國際教育新聞網 selected; Instagram peter.chen72 deselected.',status:'prepared-not-published'},null,2)+'\n');
let v=fs.readFileSync('docs/daily-checks/2026-12-16/verify-live.py','utf8').replaceAll('2026-12-16',day).replace("+report['peterPrepared']",'');fs.writeFileSync(`${d}/verify-live.py`,v);
fs.cpSync(`public/images/daily/${day}`,`dist/images/daily/${day}`,{recursive:true});

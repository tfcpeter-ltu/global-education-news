import fs from 'node:fs';
const file='src/data/i18n/en-overrides.json', en=JSON.parse(fs.readFileSync(file,'utf8')), missing=JSON.parse(fs.readFileSync('.bilingual/strings.json','utf8'));
Object.assign(en,{
 '175 筆':'175 results',
 '349+ 全球獎學金資料庫':'349+ Global Scholarship Database',
 '發布：2026年12月17日':'Published: 17 December 2026',
 '2026年12月17日 05:20':'17 December 2026 05:20',
 '2026年12月17日 05:29':'17 December 2026 05:29',
 '資格查核日期：2026-12-17':'Eligibility checked: 2026-12-17',
 '資格查核紀錄：2026-12-17':'Eligibility verification record: 2026-12-17',
 '國際教育新聞 · 2026/12/17':'International education news · 2026/12/17',
 '國際獎學金雷達｜349+ 全球獎學金資料庫':'International Scholarship Radar | 349+ Global Scholarship Database',
 '349+ 全球獎學金資料庫｜每日查核，最多新增 3 則':'349+ Global Scholarship Database | Checked daily, with up to 3 new additions',
 '這是教育倡議組織提出的風險判斷，尚不是已量測的入學人數變化。':"These are an education advocacy organisation's assessment of risks, not measured enrolment effects.",
 '其關切提醒大學，除了協助文件，也需要向學生解釋已知規則與仍待釐清的部分，避免資訊空白變成恐慌。':'The concerns underline the value of universities explaining what is known and what remains unresolved, alongside helping students assemble documents.',
 '報導也訪問Presidents’ Alliance代表Miriam Feldblum，她關注廣泛審查對言論、學術交流與國際學生選擇的影響。':"The report also includes concerns from Miriam Feldblum of the Presidents' Alliance about speech, academic exchange and international students' choices."
});
for(const s of missing){
 if(en[s])continue;
 const key=Object.keys(en).find(k=>k.replace(/[’‘]/g,"'")===s.replace(/[’‘]/g,"'"));
 if(key)en[s]=en[key];
 else if(s.endsWith('｜國際獎學金雷達')&&en[s.split('｜')[0]])en[s]=en[s.split('｜')[0]]+' | International Scholarship Radar';
 else if(s.endsWith('｜環球教育新聞網 Global Education News')&&en[s.split('｜')[0]])en[s]=en[s.split('｜')[0]]+' | Global Education News';
 else if(/^2026年12月17日 \d\d:\d\d$/.test(s))en[s]='17 December 2026 '+s.slice(-5);
 else throw Error('Untranslated: '+s);
}
fs.writeFileSync(file,JSON.stringify(en,null,2)+'\n');console.log('Filled',missing.length,'fragments');

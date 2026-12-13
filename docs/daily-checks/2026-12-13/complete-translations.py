import json,pathlib
R=pathlib.Path(__file__).resolve().parents[3]
p=R/'src/data/i18n/en-overrides.json';d=json.loads(p.read_text(encoding='utf-8'))
extra={'保存':'Save','大学':'Universities','情報':'Information','検索':'Search','登録':'Register','追加':'Add','閲覧':'Browse','志望校':'Preferred universities','無料版':'Free version','出願状況':'Application status','171 筆':'171 records','$1校が見つかりました。':'$1 universities found.','340+ 全球獎學金資料庫':'340+ Global Scholarship Database','發布：2026年12月13日':'Published: December 13, 2026','2026年12月13日 05:19':'December 13, 2026, 05:19','2026年12月13日 05:24':'December 13, 2026, 05:24','資格查核紀錄：2026-12-13':'Eligibility review: 2026-12-13','國際教育新聞 · 2026/12/13':'International Education News · 2026/12/13','無料版では$1校の情報を閲覧できます。':'The free version lets you browse information on $1 universities.','國際獎學金雷達｜340+ 全球獎學金資料庫':'International Scholarship Radar | 340+ Global Scholarship Database','340+ 全球獎學金資料庫｜每日查核，最多新增 3 則':'340+ Global Scholarship Database | Reviewed daily, up to 3 new additions','気になる大学を保存し、志望校リストから出願状況を確認できます。':'Save universities of interest and check application status from your shortlist.','登録するとさらに$1校が追加され、全$2校の検索とプランのクラウド保存ができます。':'Register to add $1 more universities, search all $2 universities and save your plan in the cloud.','$1校が見つかりました。気になる大学を保存し、志望校リストから出願状況を確認できます。':'$1 universities found. Save universities of interest and check application status from your shortlist.'}
d.update(extra)
missing=json.loads((R/'.bilingual/strings.json').read_text(encoding='utf-8'))
for s in missing:
 if s in d:continue
 for suffix,en in [('｜國際獎學金雷達',' | International Scholarship Radar'),('｜環球教育新聞網 Global Education News',' | Global Education News')]:
  if s.endswith(suffix) and s[:-len(suffix)] in d:d[s]=d[s[:-len(suffix)]]+en
print('Unresolved:',[s for s in missing if s not in d]);p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

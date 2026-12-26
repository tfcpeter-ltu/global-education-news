from pathlib import Path
from lxml import html
import re,json
root=Path('dist');old=re.compile(r'環球教育新聞(?:網)?|環球國際教育新聞(?!網)');fail=[];count=0
for p in root.rglob('*.html'):
 try:d=html.fromstring(p.read_bytes())
 except Exception:continue
 count+=1
 for x in d.xpath('//text()[not(ancestor::script) and not(ancestor::style)] | //meta/@content | //script[@type="application/ld+json"]/text() | //@aria-label | //@title'):
  if old.search(str(x)):fail.append({'path':p.as_posix(),'text':str(x)[:180]})
r={'pagesScanned':count,'oldVisibleBrandOccurrences':len(fail),'findings':fail[:30]}
Path('docs/brand-update-2026-12-26/brand-scan.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(json.dumps(r,ensure_ascii=True))

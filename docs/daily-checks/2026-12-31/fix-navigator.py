from pathlib import Path
import re,json
p=Path('public/study-abroad/university-data-expanded.js');s=p.read_text(encoding='utf8');m=re.search(r'd.push\(\n(\{"country": "new-zealand".*?\}),x\)',s);assert m
row=m.group(1);s=s[:m.start()]+'d.push(x)'+s[m.end():];s=s.replace('const rows=[','const rows=[\n'+row+',',1);p.write_text(s,encoding='utf8')
p=Path('docs/daily-checks/2026-12-31/prepare-extra.py');s=p.read_text(encoding='utf8');s=s.replace("if 'd.push(' in s:s=s.replace('d.push(','d.push(\\n'+json.dumps(row,ensure_ascii=False)+',',1)","if 'const rows=[' in s:s=s.replace('const rows=[','const rows=[\\n'+json.dumps(row,ensure_ascii=False)+',',1)");p.write_text(s,encoding='utf8')

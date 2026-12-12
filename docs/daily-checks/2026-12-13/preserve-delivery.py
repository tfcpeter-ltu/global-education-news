import pathlib,json,hashlib,subprocess,shutil
R=pathlib.Path(__file__).resolve().parents[3]
formal=pathlib.Path('C:/Users/User/OneDrive/文件/ChatGPT/環球教育新聞網站/work/daily-20261014')
out=formal/'deliverables/2026-12-13-publication'
paths=set(subprocess.check_output(['git','diff','--name-only'],cwd=R,text=True).splitlines())
report=json.loads((R/'docs/daily-reports/2026-12-13.json').read_text(encoding='utf-8-sig'))
paths.update(subprocess.check_output(['git','diff','--name-only',report['baselineCommit'],'HEAD'],cwd=R,text=True).splitlines())
paths.discard('src/data/i18n/en.json')
for folder in ['docs/daily-checks/2026-12-13','docs/social-posts/2026-12-13','public/images/daily/2026-12-13','public/images/social/2026-12-13']:
 paths.update(str(p.relative_to(R)).replace('\\','/') for p in (R/folder).rglob('*') if p.is_file())
paths.add('docs/daily-reports/2026-12-13.json')
for pat in ['src/pages/news/*2027-pathways.md','src/pages/news/tsukuba-2027-tuition-residence-waiver-december.md','src/pages/news/germany-study-visa-2025-missions-taiwan-context.md','src/pages/scholarships/items/2026-12-*masters-2027.md']:
 for p in R.glob(pat):
  if any(s in p.name for s in ['m3ep','globe','imesc','lakehead','tsukuba','germany']):paths.add(str(p.relative_to(R)).replace('\\','/'))
manifest=[]
for rel in sorted(paths):
 src=R/rel;dst=out/rel;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(src,dst)
 digest=hashlib.sha256(src.read_bytes()).hexdigest();assert hashlib.sha256(dst.read_bytes()).hexdigest()==digest
 manifest.append(dict(path=rel,sha256=digest,bytes=src.stat().st_size))
for rel in ['docs/daily-reports/2026-12-13.json','docs/social-posts/2026-12-13/publication-log.json']:
 dst=formal/rel;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(R/rel,dst)
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(f'Preserved and hash-verified {len(manifest)} files ({sum(x["bytes"] for x in manifest)} bytes); cloud sync unverified.')

import pathlib,json,hashlib,shutil,datetime,subprocess
root=pathlib.Path(__file__).resolve().parents[3]
formal=pathlib.Path('C:/Users/User/OneDrive/文件/ChatGPT/環球教育新聞網站/work/daily-20261014')
date='2026-12-03';target=formal/'deliverables'/date/'final-publication'
names=subprocess.check_output(['git','diff','--name-only','dff4ce012db34ed8d9f198e74458e4ae168c35b3','HEAD'],cwd=root,text=True,encoding='utf8').splitlines()
paths={pathlib.Path(x) for x in names if (root/x).is_file()}
for d in [pathlib.Path('docs/daily-checks')/date,pathlib.Path('docs/social-posts')/date]:
 paths.update(x.relative_to(root) for x in (root/d).iterdir() if x.is_file())
paths.update(map(pathlib.Path,['docs/daily-reports/'+date+'.json','docs/editorial/archive-remediation-queue.json','docs/social-posts/study-abroad-history.json','docs/social-posts/taiwan-universities-history.json']))
manifest=[]
for p in sorted(paths):
 src=root/p;dst=target/p;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(src,dst)
 digest=hashlib.sha256(src.read_bytes()).hexdigest();assert hashlib.sha256(dst.read_bytes()).hexdigest()==digest
 manifest.append({'path':p.as_posix(),'bytes':src.stat().st_size,'sha256':digest})
for rel in [pathlib.Path('docs/daily-reports')/(date+'.json'),pathlib.Path('docs/social-posts')/date/'publication-log.json']:
 dst=formal/rel;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(root/rel,dst)
for src in (root/'docs/daily-checks'/date).iterdir():
 if src.is_file():
  dst=formal/'docs/daily-checks'/date/src.name;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(src,dst)
data={'savedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'contentCommit':'f0d8fd689c5cacb3c97eb567446282c775426678','receiptCommit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip(),'cloudSyncVerified':False,'formalDirtyFiles':'Only today report, ledger and check artifacts refreshed. Source, shared queue and history preserved in this separate delivery folder; existing formal dirty source left intact.','files':manifest}
(target/'manifest.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print('Preserved and SHA256 verified',len(paths),'files at',target,'; cloud sync unverified')

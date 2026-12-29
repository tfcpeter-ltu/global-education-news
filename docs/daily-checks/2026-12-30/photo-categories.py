import pathlib,urllib.request,urllib.parse,json,sys
sys.stdout.reconfigure(encoding='utf8');D=pathlib.Path('docs/daily-checks/2026-12-30')
q={'us':'Category:Killian Court','kr':'Category:Seoul National University','emildai':'Category:Albert College (Dublin)','radmep':'Category:University of Jyväskylä','hygieia':'Category:Universidade Lusófona','study-abroad':'Category:Hovedbygningen (Århus Universitet)','taiwan-universities':'Category:National Chung Hsing University'}
out={}
for k,title in q.items():
 u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','format':'json','list':'categorymembers','cmtitle':title,'cmtype':'file','cmlimit':15})
 try:
  with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'GlobalEducationNews/1.0'}),timeout=30) as r:out[k]=json.load(r)
  print(k,[p['title'] for p in out[k].get('query',{}).get('categorymembers',[])])
 except Exception as e:print(k,str(e))
(D/'photo-category-candidates.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')

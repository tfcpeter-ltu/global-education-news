import pathlib,json,re
from urllib.parse import urlsplit,unquote
from lxml import html,etree
root=pathlib.Path(__file__).resolve().parents[1];dist=root/'dist';failures=[];count=0
for english in (dist/'en').rglob('*.html'):
 original=dist/english.relative_to(dist/'en');en=html.parse(str(english));zh=html.parse(str(original));count+=1
 if en.getroot().get('lang')!='en':failures.append(str(english)+' lang')
 if en.xpath('//div[contains(concat(" ",normalize-space(@class)," ")," language-bar ")]//a[@data-language="zh"]/text()')!=['Traditional Chinese']:failures.append(str(english)+' English switch label')
 if '\u2047' in ''.join(en.getroot().itertext()):failures.append(str(english)+' broken translation glyph')
 # Scripts can contain Chinese source data for client-side filtering. Visible
 # static English copy must not contain Chinese outside explicitly untranslated
 # third-party or private regions.
 for node in en.xpath('//text()[not(ancestor::script) and not(ancestor::style) and not(ancestor::code) and not(ancestor::pre) and not(ancestor::textarea) and not(ancestor::svg) and not(ancestor::*[@translate="no"]) and not(ancestor::*[contains(concat(" ",normalize-space(@class)," ")," notranslate ")])]'):
  if re.search(r'[\u3400-\u9fff]',str(node)):failures.append(str(english)+' visible Chinese '+str(node).strip()[:80])
 for locale,lang in [('zh','zh-Hant'),('zh-hans','zh-Hans'),('ko','ko'),('en','en'),('ja','ja'),('vi','vi'),('th','th'),('hi','hi'),('ar','ar')]:
  rel=original.relative_to(dist)
  local=zh if locale=='zh' else en if locale=='en' else html.parse(str(dist/locale/rel))
  assert local.xpath('//nav/a[@lang="my" and contains(@href,"tl=my")]'),rel
  if locale=='ar':assert local.getroot().get('dir')=='rtl',rel
  switches=local.xpath('//div[@class="language-bar"]//nav/a[@data-language]')
  assert [a.get('data-language') for a in switches]==['zh','zh-hans','en','ko','ja','vi','th','hi','ar'], rel
  assert [a.get('data-language') for a in switches if a.get('aria-current')=='page']==[locale],rel
  for switch in switches:
   code=switch.get('data-language')
   target=dist/unquote(urlsplit(switch.get('href')).path).lstrip('/')
   if target.is_dir():target=target/'index.html'
   assert target==(dist if code=='zh' else dist/code)/rel,(target,rel)
  if locale in ('zh-hans','ko','ja','vi'):
   assert local.getroot().get('lang')==lang,rel
   assert [a.get('value') for a in local.xpath('//option')]==[a.get('value',a.text_content()) for a in zh.xpath('//option')],rel
   assert len(local.xpath('//link[@hreflang]'))==10,rel
   assert not local.xpath('//a[starts-with(@href,"/news/") and not(@data-language="zh")]'),rel
   if locale in ('ja','vi'):
    assert '▁' not in local.getroot().text_content(),rel
    for credit in local.xpath('//a[contains(@href,"/image-credits/#")]'):
     assert credit.get('href').startswith('/'+locale+'/image-credits/#'),rel
    if rel.as_posix()=='taiwan-universities/index.html':
     assert local.xpath('//iframe[contains(@src,"lang='+locale+'")]'),rel
   if rel.as_posix()=='index.html':
    assert {'ko':'국제 교육 뉴스','zh-hans':'国际教育新闻','ja':'国際教育ニュース','vi':'Tin giáo dục quốc tế'}[locale] in local.getroot().text_content(),rel
 for doc in [en,zh]:
  if len(doc.xpath('//a[@data-language="en"]'))!=1:failures.append(str(english)+' switch')
  if len(doc.xpath('//link[@hreflang="en"]'))!=1:failures.append(str(english)+' hreflang')
 if len(en.xpath('//option'))!=len(zh.xpath('//option')):failures.append(str(english)+' option count')
 for a,b in zip(zh.xpath('//option'),en.xpath('//option')):
  if a.get('value',a.text_content())!=b.get('value'):failures.append(str(english)+' changed option value')
 for a in en.xpath('//a[starts-with(@href,"/en/")]'):
  href=unquote(urlsplit(a.get('href')).path);p=dist/href.lstrip('/')
  if href.endswith('/'):p=p/'index.html'
  if not p.exists():failures.append(str(english)+' broken '+href)
 for a in en.xpath('//a[starts-with(@href,"/news/")]'):
  if not a.get('data-language'):failures.append(str(english)+' article link lost English locale')
 for s in en.xpath('//script[@type="application/ld+json"]'):
  try:json.loads(s.text or '{}')
  except ValueError:failures.append(str(english)+' invalid schema')
for name in ['sitemap.xml','english-sitemap.xml']:
 etree.parse(str(dist/name))
assert count>400, count
assert not failures,'\n'.join(failures[:40])
print(f'PASS: {count} nine-language page groups, language links, internal English URLs, unchanged option values, JSON-LD and XML sitemaps')

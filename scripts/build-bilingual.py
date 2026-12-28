"""Build self-hosted reading editions from Chinese originals; cached offline translations.
Never translate program identifiers, form values, URLs, stored member data or source files.
"""
import os, re, json, hashlib, pathlib, urllib.request, zipfile, time, sys
from lxml import html, etree
from copy import deepcopy
import reader
from reading_languages import dictionaries
ROOT=pathlib.Path(__file__).resolve().parents[1]
DIST=ROOT/'dist'; CACHE=ROOT/'src/data/i18n/en.json'; OVERRIDES=ROOT/'src/data/i18n/en-overrides.json'; AD_OVERRIDES=ROOT/'src/data/i18n/advertise-overrides.json'
CJK=re.compile(r'[\u3400-\u9fff]'); SKIP={'script','style','code','pre','textarea','svg'}
ATTRS=['title','alt','aria-label','placeholder']; SITE='https://globalednews.com'
def norm(s):return re.sub(r'\s+',' ',s or '').strip()
def parts(s):return [x for x in re.split(r'(?<=[。！？；])|\n+',s) if x.strip()]
def load(p):return json.loads(p.read_text(encoding='utf-8')) if p.exists() else {}
cache=load(CACHE); overrides=load(OVERRIDES); overrides.update(load(AD_OVERRIDES)); overrides.update(load(ROOT/'src/data/i18n/ielts-overrides.json')); cache.update(overrides); wanted=set()
def collect(s):
 s=norm(s)
 if s and CJK.search(s):
  wanted.add(s)
  # A reviewed full-string translation is used verbatim by tr(); its sentence
  # fragments are not rendered separately unless collected from another node.
  for p in ([] if s in cache else parts(s)):
   if CJK.search(p):wanted.add(norm(p))
def ignored(el):return any(isinstance(a.tag,str) and (a.tag in SKIP or a.get('translate')=='no' or 'notranslate' in a.get('class','').split()) for a in [el,*el.iterancestors()])
def texts(doc):
 for el in doc.iter():
  if not isinstance(el.tag,str):continue
  if not ignored(el) and el.text:yield el,'text',el.text
  if el.tail and el.getparent() is not None and not ignored(el.getparent()):yield el,'tail',el.tail
  if not ignored(el):
   for a in ATTRS:
    if el.get(a):yield el,a,el.get(a)
  if el.tag=='meta' and el.get('content') and el.get('name',el.get('property','')) in ['description','article:section','og:title','og:description','og:site_name','og:image:alt','twitter:title','twitter:description','twitter:image:alt']:yield el,'content',el.get('content')
def schema_strings(v):
 if isinstance(v,str):collect(v)
 elif isinstance(v,list):
  for x in v:schema_strings(x)
 elif isinstance(v,dict):
  for x in v.values():schema_strings(x)
files=sorted(p for p in DIST.rglob('*.html') if p.relative_to(DIST).parts[0] not in ('en','ko','zh-hans','ja','vi','th','hi','ar'))
docs=[]
for p in files:
 doc=html.document_fromstring(p.read_bytes())
 if doc.find('head') is None:continue  # Verification tokens are not website pages.
 docs.append((p,doc))
 for el,a,s in texts(doc):collect(s)
 for el in doc.xpath('//script[@type="application/ld+json"]'):
  try:schema_strings(json.loads(el.text or '{}'))
  except ValueError:pass
 for el in doc.xpath('//script[not(@src) and not(@type="application/ld+json")]'):
  # Visible fragments in inline templates. Script code itself remains untouched.
  for s in re.findall(r'[\u3400-\u9fff][^<>`"\n]{0,180}',el.text or ''):
   collect(s.split('${')[0])
dynamic=load(ROOT/'.bilingual/js-strings.json')
for s in dynamic:
 # Drop template markup and attributes; collect display text and Chinese phrases.
 for v in re.split(r'<[^>]*>|\$\{[^}]*\}',s):
  if CJK.search(v):collect(v)
 for v in re.findall(r'[\u3400-\u9fff]{2,}',s):collect(v)
cache['交換生活']='Exchange student life'
for s in wanted:
 if re.fullmatch(r'\d{4}年\d+月\d+日 · Curated & Verified',s):
  cache[s]=re.sub(r'(\d+)年(\d+)月(\d+)日',r'\1-\2-\3',s)
missing=sorted(wanted-cache.keys(),key=lambda s:(len(s),s))
print(f'{len(files)} pages; {len(wanted)} distinct strings; {len(missing)} new translations',flush=True)
if '--extract' in sys.argv:
 (ROOT/'.bilingual/strings.json').write_text(json.dumps(missing,ensure_ascii=False),encoding='utf-8');sys.exit()
if missing:
 import ctranslate2, sentencepiece
 from opencc import OpenCC
 model_input=OpenCC('t2s')  # Normalize only model input, never the published Chinese.
 model=pathlib.Path(os.environ.get('BILINGUAL_MODEL',ROOT/'.bilingual/model/translate-zh_en-1_9'))
 if not (model/'model/model.bin').exists():
  model.parent.mkdir(parents=True,exist_ok=True); archive=model.parent/'model.zip'
  sources=['https://data.argosopentech.com/argospm/v1/translate-zh_en-1_9.argosmodel','https://argos-net.com/v1/translate-zh_en-1_9.argosmodel']
  errors=[]
  for source in sources:
   try:
    request=urllib.request.Request(source,headers={'User-Agent':'GlobalEducationNews-BilingualBuild/1.0'})
    with urllib.request.urlopen(request,timeout=60) as response:archive.write_bytes(response.read())
    if hashlib.sha256(archive.read_bytes()).hexdigest()!='62e7af5a3a48b530e47b7b3e5c78c2de79073ecd815750d2bf3ab35b4a67da2d':raise ValueError('Translation model checksum mismatch')
    break
   except Exception as error:errors.append(str(error))
  else:raise RuntimeError('Official translation model download failed: '+'; '.join(errors))
  with zipfile.ZipFile(archive) as z:z.extractall(model.parent)
 sp=sentencepiece.SentencePieceProcessor(model_proto=(model/'sentencepiece.model').read_bytes())
 translator=ctranslate2.Translator(os.path.relpath(model/'model'),compute_type='int8',inter_threads=2,intra_threads=4)
 # Translate complete sentences independently so later sentences cannot be dropped.
 sentences=sorted({norm(p) for s in missing for p in parts(s) if CJK.search(p) and norm(p) not in cache},key=len)
 started=time.time(); CACHE.parent.mkdir(parents=True,exist_ok=True)
 for i in range(0,len(sentences),32):
  batch=sentences[i:i+32]
  results=translator.translate_batch([sp.encode(model_input.convert(s),out_type=str) for s in batch],beam_size=4,max_decoding_length=512,max_batch_size=32)
  for s,r in zip(batch,results):cache[s]=sp.decode(r.hypotheses[0]).replace('▁',' ').strip()
  if i%320==0 or i+32>=len(sentences):
   CACHE.write_text(json.dumps(cache,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
   print(f'Translated {min(i+32,len(sentences))}/{len(sentences)} sentences ({round(time.time()-started)}s)',flush=True)
 for s in missing:cache[s]=' '.join(cache.get(norm(p),norm(p)) for p in parts(s))
 cache.update(overrides);CACHE.write_text(json.dumps(cache,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
if '--translate-only' in sys.argv:sys.exit()
from audit_news import audit
articles={}
for path,document in docs:
 if path.relative_to(DIST).parts[0]!='news':continue
 bodies=document.xpath('//*[contains(concat(" ",normalize-space(@class)," ")," article-body ")]')
 if bodies:
  articles[path.parent.name]=[norm(value) for body in bodies for el,attr,value in texts(body)
                              if attr in ('text','tail') and CJK.search(value)]
editions=dict(en=cache, **dictionaries(cache,wanted,set().union(*articles.values())))
audit(articles,editions)
asset_version=hashlib.sha256((json.dumps(editions,ensure_ascii=False,sort_keys=True)+(ROOT/'public/bilingual.js').read_text(encoding='utf-8')+(ROOT/'public/bilingual.css').read_text(encoding='utf-8')).encode()).hexdigest()[:12]
def tr(s,locale):
 key=norm(s)
 if not CJK.search(key):return s
 translated=editions[locale].get(key)
 if not translated and locale in ('ko','ja','vi','th','hi','ar'):translated=cache.get(key)
 if not translated:raise ValueError('Untranslated static string: '+key[:150])
 # Older machine-generated cache entries used U+2047 as a placeholder for
 # punctuation and symbols. Never expose that broken glyph in English pages.
 translated=translated.replace('\u2047','·')
 return (' ' if s[:1].isspace() else '')+translated+(' ' if s[-1:].isspace() else '')
def page_url(p):
 rel=p.relative_to(DIST).as_posix()
 return '/'+(rel[:-10] if rel.endswith('index.html') else rel)
routes={page_url(p) for p,_ in docs}; routes.update('/'+p.relative_to(DIST).as_posix() for p,_ in docs)
routes.update(r.rstrip('/') for r in list(routes) if r!='/')
def local_link(value,original,locale):
 from urllib.parse import urljoin,urlsplit,urlunsplit
 if not value or value.startswith(('mailto:','tel:','javascript:','data:')):return value
 if value.startswith('#'):return '/'+locale+original+value
 u=urlsplit(urljoin(SITE+original,value))
 if u.netloc in ('studyabmag.globalednews.com','taiwan-university-review.cfb5f6a8-a379-4cbf-98d4-1752fdaecae0.chatgpt.site'):
  return urlunsplit(('https',u.netloc,u.path or '/', (u.query+'&' if u.query and u.query!='lang=zh' else '')+'lang='+locale,u.fragment))
 if u.netloc!='globalednews.com':return value
 if u.path in routes:return urlunsplit(('','','/'+locale+u.path,u.query,u.fragment))
 return urlunsplit(('','',u.path,u.query,u.fragment))
LANG={'zh':'zh-Hant','zh-hans':'zh-Hans','en':'en','ko':'ko','ja':'ja','vi':'vi','th':'th','hi':'hi','ar':'ar'}
OG={'en':'en_US','zh-hans':'zh_CN','ko':'ko_KR','ja':'ja_JP','vi':'vi_VN','th':'th_TH','hi':'hi_IN','ar':'ar_AR'}
def schema_translate(v,original,locale):
 if isinstance(v,str):
  if v in ('zh-Hant-TW','zh-TW','zh-Hant'):return LANG[locale]
  if v.startswith(SITE):
   link=local_link(v,original,locale);return SITE+link if link.startswith('/') else link
  return tr(v,locale) if CJK.search(v) else v
 if isinstance(v,list):return [schema_translate(x,original,locale) for x in v]
 if isinstance(v,dict):return {k:schema_translate(x,original,locale) for k,x in v.items()}
 return v
def decorate(doc,original,locale):
 head=doc.find('head');body=doc.find('body')
 if locale=='ar':doc.set('dir','rtl')
 labels={'zh':'Traditional Chinese' if locale=='en' else '繁體中文','zh-hans':'简体中文','en':'English','ko':'한국어','ja':'日本語','vi':'Tiếng Việt','th':'ไทย','hi':'हिन्दी','ar':'العربية'}
 bar=html.fragment_fromstring('<div class="language-bar" translate="no"><div class="language-inner"><nav aria-label="Language"></nav></div></div>')
 nav=bar.find('.//nav')
 nav.set('aria-label',{'zh':'閱讀語言','zh-hans':'阅读语言','en':'Language','ko':'언어 선택','ja':'言語を選択','vi':'Chọn ngôn ngữ','th':'เลือกภาษา','hi':'भाषा चुनें','ar':'اختر اللغة'}[locale])
 for code,lang in LANG.items():
  route=('' if code=='zh' else '/'+code)+original
  etree.SubElement(head,'link',rel='alternate',hreflang=lang,href=SITE+route)
  link=etree.SubElement(nav,'a',href=route,lang=lang,**{'data-language':code})
  link.text=labels[code]
  if code==locale:link.set('aria-current','page')
 from urllib.parse import urlencode
 url='https://translate.google.com/translate?'+urlencode({'sl':'zh-TW','tl':'my','u':SITE+original})
 etree.SubElement(nav,'a',href=url,lang='my',title='Google Translate',rel='noreferrer',**{'data-external-language':'my'}).text='မြန်မာ ↗'
 etree.SubElement(head,'link',rel='alternate',hreflang='x-default',href=SITE+original)
 etree.SubElement(head,'link',rel='stylesheet',href='/bilingual.css?v='+asset_version)
 etree.SubElement(head,'script',src='/bilingual.js?v='+asset_version,defer='defer')
 body.insert(0,bar)
 if locale in ('ko','ja','vi','th','hi','ar'):
  info,label={
   'ko':('자동 번역된 페이지입니다. 지원 자격과 마감일은 공식 자료를 확인하세요.','원문 보기'),
   'ja':('このページは自動翻訳です。応募資格や締切は公式情報をご確認ください。','繁体字の原文を読む'),
   'ar':('ترجمة آلية. تحقّق من الشروط والمواعيد في المصدر الرسمي.','النص الأصلي'),
   'th':('แปลอัตโนมัติ โปรดตรวจสอบเงื่อนไขและกำหนดเวลากับแหล่งข้อมูลทางการ','อ่านต้นฉบับ'),
   'hi':('यह मशीन अनुवाद है। पात्रता और अंतिम तिथि आधिकारिक स्रोत से जाँचें।','मूल लेख पढ़ें'),
   'vi':('Trang này được dịch tự động. Vui lòng kiểm tra điều kiện và hạn nộp trên trang chính thức.','Đọc bản gốc tiếng Trung phồn thể')
  }[locale]
  notice=etree.Element('aside',{'class':'translation-note','translate':'no'})
  notice.text=info+' '
  etree.SubElement(notice,'a',{'data-language':'zh','href':original}).text=label
  main=doc.find('.//main');(main if main is not None else body).insert(0 if main is not None else 1,notice)
 if locale=='en':
  notice=html.fragment_fromstring('<aside class="translation-note" translate="no">English translation · This edition uses automated translation. For exact eligibility, deadlines and policy wording, consult the linked official sources. <a data-language="zh" href="'+original+'">Read the Chinese original</a>.</aside>')
  if original in ['/ielts-ai-test/','/ielts-ai-test/index.html']:
   notice.text='English edition · Homepage copy and teaching examples have been edited in English. See linked official sources for test information. '
  main=doc.find('.//main');(main if main is not None else body).insert(0 if main is not None else 1,notice)
  # Embedded partner sites remain separate services, and are clearly identified.
  for iframe in doc.xpath('//iframe'):
   if 'newsletter-embed' in iframe.get('class','').split():
    link=etree.Element('a',href=iframe.get('src'),target='_blank',rel='noopener noreferrer',style='display:block;padding:28px')
    link.text='Subscribe to Global Education Weekly (opens the external Chinese-language signup form)'
    iframe.getparent().replace(iframe,link)
    continue
   note=html.fragment_fromstring('<p class="translation-note" translate="no">Embedded external service: its language is controlled by the provider.</p>');iframe.addprevious(note)
def render_page(p,doc,original,locale):
 for option in doc.xpath('//option[not(@value)]'):option.set('value',option.text_content())
 for el,a,s in list(texts(doc)):
  value=tr(s,locale)
  # Chinese inline emphasis needs no word separators; English does.
  if locale not in ('zh-hans','ja') and a in ['text','tail'] and CJK.search(s):value=' '+value.strip()+' '
  if a in ['text','tail']:setattr(el,a,value)
  else:el.set(a,value)
 for el in doc.xpath('//script[@type="application/ld+json"]'):
  try:el.text=json.dumps(schema_translate(json.loads(el.text or '{}'),original,locale),ensure_ascii=False).replace('</','<\\/')
  except ValueError:pass
 for el in doc.iter():
  if not isinstance(el.tag,str):continue
  for attr in ['href','src','action','poster']:
   val=el.get(attr)
   if not val:continue
   # Only navigation URLs change locale; assets keep original paths.
   if (el.tag in ['a','form'] and attr in ['href','action']) or (el.tag=='iframe' and attr=='src' and val.startswith('https://taiwan-university-review.')):el.set(attr,local_link(val,original,locale))
   elif not val.startswith(('http:','https:','//','#','data:','mailto:')):
    from urllib.parse import urljoin
    el.set(attr,urljoin(original,val))
  if el.get('data-search'):el.set('data-search',el.get('data-search')+' '+norm(' '.join(el.itertext())).lower())
 doc.set('lang',LANG[locale])
 # Existing application fetches continue resolving against their original assets.
 base=etree.Element('base',href=original);doc.find('head').insert(0,base)
 if not doc.xpath('//link[@rel="canonical"]'):etree.SubElement(doc.find('head'),'link',rel='canonical',href=SITE+'/'+locale+original)
 for el in doc.xpath('//link[@rel="canonical"]'):el.set('href',SITE+'/'+locale+original)
 for el in doc.xpath('//meta[@property="og:url"]'):el.set('content',SITE+'/'+locale+original)
 for el in doc.xpath('//meta[@property="og:locale"]'):el.set('content',OG[locale])
 decorate(doc,original,locale)
 reader.prepare(DIST,doc,original,locale)
 dest=DIST/locale/p.relative_to(DIST);dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(etree.tostring(doc,encoding='utf-8',method='html',doctype='<!DOCTYPE html>'))
for p,doc in docs:
 original=page_url(p)
 for external in doc.xpath('//iframe[starts-with(@src,"https://taiwan-university-review.")] | //a[starts-with(@href,"https://studyabmag.globalednews.com/")]'):
  attr='src' if external.tag=='iframe' else 'href'
  if '?' not in external.get(attr):external.set(attr,external.get(attr)+'?lang=zh')
 for locale in editions:
  render_page(p,deepcopy(doc),original,locale)
 decorate(doc,original,'zh')
 reader.prepare(DIST,doc,original,'zh')
 p.write_bytes(etree.tostring(doc,encoding='utf-8',method='html',doctype='<!DOCTYPE html>'))
for locale,dictionary in editions.items():
 filename='bilingual-dictionary.json' if locale=='en' else locale+'-dictionary.json'
 (DIST/filename).write_text(json.dumps(dictionary,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
(DIST/'bilingual-routes.json').write_text(json.dumps(sorted(routes)),encoding='utf-8')
namespace='http://www.sitemaps.org/schemas/sitemap/0.9';urlset=etree.Element('urlset',nsmap={None:namespace})
for p,doc in docs:
 if doc.xpath('//meta[@name="robots" and contains(@content,"noindex")]'):continue
 node=etree.SubElement(urlset,'url');etree.SubElement(node,'loc').text=SITE+'/en'+page_url(p)
(DIST/'english-sitemap.xml').write_bytes(etree.tostring(urlset,encoding='utf-8',xml_declaration=True))
for name in ['sitemap-index.xml','sitemap.xml']:
 index=DIST/name
 if index.exists():
  tree=etree.parse(str(index));node=etree.SubElement(tree.getroot(),'{'+namespace+'}sitemap');etree.SubElement(node,'{'+namespace+'}loc').text=SITE+'/english-sitemap.xml';tree.write(str(index),encoding='utf-8',xml_declaration=True)
report={'pages':len(docs),'translationStrings':len(cache),'newStrings':len(missing),'engine':'Argos/OpenNMT zh-en 1.9 / CTranslate2','englishPrefix':'/en/','languages':list(LANG),'translatedAt':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime())}
(ROOT/'.bilingual/build-report.json').write_text(json.dumps(report,indent=2),encoding='utf-8');print(json.dumps(report),flush=True)

reader.finish(DIST)

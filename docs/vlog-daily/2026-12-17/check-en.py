import pathlib,re
from lxml import html
p=pathlib.Path('dist/en/vlog/index.html');d=html.parse(str(p))
t=' '.join(d.xpath('//text()[not(ancestor::script) and not(ancestor::style) and not(ancestor::*[@translate="no"]) and not(ancestor::*[contains(concat(" ",normalize-space(@class)," ")," notranslate ")])]'))
assert not re.search('[\u3400-\u9fff]',t)
print('Vlog English visible copy passed')

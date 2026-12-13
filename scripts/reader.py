"""Prepare localized search and deferred list fragments after translation."""
import json
from collections import defaultdict
from lxml import etree

indexes = defaultdict(list)


def dump(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')


def extract(nodes):
    markup = ''.join(etree.tostring(node, encoding='unicode', method='html') for node in nodes)
    for node in nodes:
        node.getparent().remove(node)
    return markup


def prepare(root, doc, route, locale):
    prefix = '' if locale == 'zh' else '/' + locale
    folder = root / prefix.lstrip('/')
    if route in ('/news/', '/vlog/'):
        (folder / route.strip('/')).mkdir(parents=True, exist_ok=True)
    if route == '/news/':
        cards = doc.xpath('//article[contains(@class,"story-card")]')[18:]
        button = doc.get_element_by_id('more-news')
        if cards:
            button.attrib.pop('hidden', None)
            button.set('data-next', prefix + '/news/list-1.json')
        for i in range(0, len(cards), 18):
            number = i // 18 + 1
            following = f'{prefix}/news/list-{number+1}.json' if i+18 < len(cards) else ''
            dump(folder / 'news' / f'list-{number}.json',
                 dict(markup=extract(cards[i:i+18]), next=following))
    if route == '/vlog/':
        for column in doc.xpath('//*[@data-group]'):
            group = column.get('data-group')
            cards = column.xpath('.//article[@class="video-card"]')
            if not cards:
                continue
            keep = set(column.xpath('.//*[@data-initial]/@data-initial') +
                       doc.xpath('//*[@data-daily-video]/@data-daily-video'))
            rest = [c for c in cards[12:] if c.get('data-id') not in keep]
            if rest:
                button = column.xpath('.//*[@data-more-videos]')[0]
                button.attrib.pop('hidden', None)
                button.set('data-src', f'{prefix}/vlog/{group}.json')
                dump(folder / 'vlog' / (group + '.json'), extract(rest))
    if route == '/search/':
        assert doc.xpath('//script[@src="/reader-search.js"]') and (root / 'reader-search.js').is_file()
        return
    if doc.xpath('//meta[@name="robots" and contains(@content,"noindex")]'):
        return
    title = ' '.join(doc.xpath('//main//h1[1]//text()') or doc.xpath('//title/text()'))
    description = ''.join(doc.xpath('//meta[@name="description"]/@content'))
    if title.strip():
        indexes[locale].append([prefix + route, ' '.join(title.split())[:180], description[:200]])


def finish(root):
    for locale, rows in indexes.items():
        folder = root if locale == 'zh' else root / locale
        dump(folder / 'reader-index.json', rows)
